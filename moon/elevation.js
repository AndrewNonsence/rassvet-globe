/* Pixel-centred, positive-east LOLA elevation, loaded around the camera. */
(() => {
  'use strict';
  const levels = [
    {ppd: 64, cols: 16, rows: 8, side: 1440, offset: 32, capacity: 20, maxRange: 480},
    {ppd: 16, cols: 8, rows: 4, side: 720, offset: 0, capacity: 16, maxRange: 2200},
  ];
  const blocks = 6;
  const headerBytes = 8 + blocks * blocks * 4;
  const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
  const mod = (v, period) => (v % period + period) % period;
  const keyFor = (level, row, col) => level.offset + row * level.cols + col;

  async function openImage(blob) {
    if (typeof createImageBitmap === 'function') return createImageBitmap(blob);
    const url = URL.createObjectURL(blob);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      return img;
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  async function decode(buffer, side) {
    if (buffer.byteLength < headerBytes + 2) throw new Error('Incomplete LOLA tile');
    const view = new DataView(buffer);
    if (view.getUint32(0) !== 0x4c484531 || view.getUint16(4, true) !== side ||
        view.getUint16(6, true) !== blocks || view.getUint16(headerBytes) !== 0xffd8) {
      throw new Error('Unknown LOLA tile format');
    }
    const low = new Int16Array(blocks * blocks);
    const scale = new Float32Array(low.length);
    for (let i = 0; i < low.length; i++) {
      low[i] = view.getInt16(8 + i * 4, true);
      const high = view.getInt16(10 + i * 4, true);
      if (high < low[i]) throw new Error('Invalid LOLA height range');
      scale[i] = (high - low[i]) / 255;
    }
    const bitmap = await openImage(new Blob([new Uint8Array(buffer, headerBytes)], {type: 'image/jpeg'}));
    try {
      if (bitmap.width !== side || bitmap.height !== side) throw new Error('Invalid LOLA tile dimensions');
      const canvas = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(side, side) : document.createElement('canvas');
      canvas.width = canvas.height = side;
      const context = canvas.getContext('2d', {willReadFrequently: true});
      context.drawImage(bitmap, 0, 0);
      const rgba = context.getImageData(0, 0, side, side).data;
      const pixels = new Uint8Array(side * side);
      for (let i = 0; i < pixels.length; ++i) pixels[i] = rgba[i * 4];
      canvas.width = canvas.height = 1;
      return {pixels, low, scale};
    } finally {
      bitmap.close?.();
    }
  }

  function metre(tile, side, x, y) {
    const cell = side / blocks;
    const block = Math.floor(y / cell) * blocks + Math.floor(x / cell);
    return tile.low[block] + tile.pixels[y * side + x] * tile.scale[block];
  }

  // Read across neighbouring tiles (including the antimeridian) so interpolation
  // does not flatten or introduce a step at tile borders. Clamp latitude at poles.
  function interpolate(cache, level, u, v) {
    const {ppd, side, cols, rows} = level;
    const x = u * ppd - 0.5, y = clamp(v * ppd - 0.5, 0, rows * side - 1);
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    const x0 = ix < 0 ? ix + cols * side : ix;
    const x1 = x0 + 1 === cols * side ? 0 : x0 + 1;
    const y1 = Math.min(iy + 1, rows * side - 1);
    const c0 = Math.floor(x0 / side), r0 = Math.floor(iy / side);
    const c1 = Math.floor(x1 / side), r1 = Math.floor(y1 / side);
    const a = cache.get(keyFor(level, r0, c0));
    if (!a) return null;
    const b = c1 === c0 ? a : cache.get(keyFor(level, r0, c1));
    const c = r1 === r0 ? a : cache.get(keyFor(level, r1, c0));
    const d = r1 === r0 ? b : c1 === c0 ? c : cache.get(keyFor(level, r1, c1));
    if (!b || !c || !d) return null;
    const left = x0 - c0 * side, right = x1 - c1 * side, top = iy - r0 * side, bottom = y1 - r1 * side;
    const n = metre(a, side, left, top) * (1 - fx) + metre(b, side, right, top) * fx;
    const s = metre(c, side, left, bottom) * (1 - fx) + metre(d, side, right, bottom) * fx;
    return (n * (1 - fy) + s * fy) / 1000;
  }

  function neighbours(level, lat, lon, radius) {
    const degrees = 360 / level.cols, result = [];
    const cos = Math.max(0.01, Math.cos(lat * Math.PI / 180));
    for (let row = 0; row < level.rows; row++) {
      const dy = Math.abs(90 - (row + 0.5) * degrees - lat);
      if (dy > radius + degrees * 0.5) continue;
      for (let col = 0; col < level.cols; col++) {
        const dx = Math.abs(mod((col + 0.5) * degrees - lon, 360) - 180);
        if ((dx - degrees * 0.5) * cos > radius) continue;
        result.push({level, row, col, key: keyFor(level, row, col), distance: Math.hypot(dx * cos, dy)});
      }
    }
    return result.sort((a, b) => a.distance - b.distance).slice(0, level.capacity);
  }

  function create(base, signal, onUpdate) {
    const prefix = base.replace(/\/?$/, '/');
    const cache = new Map(), inFlight = new Map(), retryAfter = new Map();
    let wanted = new Map(), signature = '', revision = 0, destroyed = false;

    function evict(level) {
      const end = level.offset + level.rows * level.cols;
      const keys = Array.from(cache.keys()).filter(key => key >= level.offset && key < end);
      let excess = keys.length - level.capacity;
      for (const key of keys) {
        if (excess <= 0) break;
        if (!wanted.has(key)) {
          cache.delete(key);
          excess--;
        }
      }
    }

    async function load({level, row, col, key}, controller) {
      try {
        const response = await fetch(prefix + `dem-${level.ppd}-${row}-${col}.bin`, {signal: controller.signal});
        if (!response.ok) throw new Error('LOLA tile unavailable');
        const tile = await decode(await response.arrayBuffer(), level.side);
        if (controller.signal.aborted || destroyed) return;
        cache.set(key, tile);
        evict(level);
        retryAfter.delete(key);
        revision++;
        onUpdate?.({level: level.ppd, row, col});
      } catch {
        if (!controller.signal.aborted) retryAfter.set(key, Date.now() + 30000);
      } finally {
        inFlight.delete(key);
        pump();
      }
    }

    function pump() {
      if (destroyed || inFlight.size >= 2) return;
      const now = Date.now();
      for (const [key, entry] of wanted) {
        if (inFlight.size >= 2) break;
        if (cache.has(key) || inFlight.has(key) || retryAfter.get(key) > now) continue;
        const controller = new AbortController();
        inFlight.set(key, controller);
        void load(entry, controller);
      }
    }

    function prepare(lat, lon, rangeKm) {
      if (destroyed || ![lat, lon, rangeKm].every(Number.isFinite)) return;
      // Quarter-scale zoom buckets and small spatial bins avoid replanning every frame.
      lat = clamp(Math.round(lat * 2) / 2, -90, 90);
      lon = mod(Math.round(lon * 2) / 2 + 180, 360) - 180;
      const tier = rangeKm > levels[1].maxRange ? 0 : rangeKm > levels[0].maxRange ? 1 : 2;
      const radius = Math.max(2, 2 ** Math.ceil(Math.log2(Math.max(1, rangeKm * 0.035))));
      const next = tier ? `${lat}/${lon}/${radius}/${tier}` : 'far';
      if (next !== signature) {
        signature = next;
        const coarse = tier > 0 ? neighbours(levels[1], lat, lon, radius) : [];
        const fine = tier > 1 ? neighbours(levels[0], lat, lon, radius) : [];
        const queue = [...fine.slice(0, 1), ...coarse.slice(0, 1), ...fine.slice(1), ...coarse.slice(1)];
        wanted = new Map(queue.map(entry => [entry.key, entry]));
        for (const [key, controller] of inFlight) if (!wanted.has(key)) controller.abort();
      }
      pump();
    }

    function read(lat, lon, quality) {
      if (Number.isFinite(lat) && Number.isFinite(lon)) {
        const u = mod(lon + 180, 360), v = 90 - clamp(lat, -90, 90);
        for (const level of levels) {
          const km = interpolate(cache, level, u, v);
          if (km !== null) return quality ? level.ppd : km;
        }
      }
      return quality ? 0 : null;
    }

    function destroy() {
      destroyed = true;
      signal?.removeEventListener('abort', destroy);
      for (const controller of inFlight.values()) controller.abort();
      wanted.clear();
      cache.clear();
      retryAfter.clear();
    }
    if (signal?.aborted) destroy();
    else signal?.addEventListener('abort', destroy, {once: true});
    return {prepare, sample: (lat, lon) => read(lat, lon, false), quality: (lat, lon) => read(lat, lon, true),
      get revision() { return revision; }, destroy};
  }
  window.RassvetMoonElevation = Object.freeze({create});
})();
