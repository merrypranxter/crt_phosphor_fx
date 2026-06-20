// crt_phosphor_fx — color-maps.js
// Phosphor palettes as 256px DataTexture ramps, for any pass that wants to re-light a scalar
// (notably the amber-mono phosphor curve). Sampled by a 0..1 scalar along S.

export const PALETTES = {
  // P3 amber mono: glass black → amber → hot tip.
  amber:    ['#1a0f00', '#ff9500', '#ffcf6b'],
  // P1 / P31 green phosphor, the other classic terminal.
  green:    ['#001200', '#00ff66', '#b6ffcf'],
  // Natural RGB phosphor glow (Trinitron-ish), warm in the lifts.
  trinitron:['#000000', '#1a0f0a', '#c8c8d0', '#ffffff'],
  // Slot mask: warmer, more saturated.
  slot_mask:['#000000', '#2a0a00', '#ff6a2a', '#fff0c0'],
};

function hexToRGB(hex) {
  const h = hex.replace('#', '');
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ];
}

// Build a 256x1 RGBA DataTexture by linearly interpolating across the hex stops.
export function buildRamp(gl, hexArray) {
  const N = 256;
  const data = new Uint8Array(N * 4);
  const stops = hexArray.map(hexToRGB);
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1);
    const seg = t * (stops.length - 1);
    const lo = Math.floor(seg);
    const hi = Math.min(lo + 1, stops.length - 1);
    const f = seg - lo;
    for (let c = 0; c < 3; c++) {
      data[i * 4 + c] = Math.round(stops[lo][c] * (1 - f) + stops[hi][c] * f);
    }
    data[i * 4 + 3] = 255;
  }

  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, N, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return tex;
}
