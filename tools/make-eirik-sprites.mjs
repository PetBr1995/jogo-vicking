// Builds the game frames of the viking from the high-resolution rows
// (docs/arte/eirik/alta/<anim>-1.png = frames 1-6, <anim>-2.png = frames 7-12).
//
//   node tools/make-eirik-sprites.mjs [preview.png]
//
// The rows come with a FAKE checkerboard baked in (no real transparency), so the
// tool first removes it: neutral gray pixels connected to the border are the
// background; the soft edge of the black outline and the see-through glow of the
// lightning are un-mixed from the checker so they keep a clean alpha.
// Then the frames are cut at the gaps between them, pieces of a neighbor are
// dropped, and each frame is scaled (Lanczos) into a 288x288 cell with the feet on
// the anchor (x=144, y=250).
//
// Animations: idle, walk, run, jump, attack (12 frames each).
// Output: public/sprites/eirik/<anim>_<n>.png

import fs from 'fs';
import { decode, encode } from './png.mjs';

const ROOT = new URL('../', import.meta.url).pathname;
const C = 288, AX = 144, AY = 250, NC = 6, PER = 12;
const SCALE = 0.62;            // source px -> cell px (the viking is ~255 px tall in the rows)
const ANIMS = ['idle', 'walk', 'run', 'jump', 'attack'];
const OWN_FEET = new Set(['jump']); // the game lifts him in z: each jump frame stands on its own boots

const med = (v) => v.slice().sort((a, b) => a - b)[Math.floor(v.length / 2)];

// ---- Lanczos3 resampling of a premultiplied Float32 RGBA crop (works for down- and up-scaling)
const lz = (x) => { x = Math.abs(x); return x < 1e-6 ? 1 : x >= 3 ? 0 : (3 * Math.sin(Math.PI * x) * Math.sin(Math.PI * x / 3)) / (Math.PI * Math.PI * x * x); };
function taps(c, ratio, n) { // taps for one output sample centred at source coordinate c
  const sup = 3 * Math.max(1, ratio), i0 = Math.ceil(c - sup), i1 = Math.floor(c + sup), idx = [], ws = []; let sum = 0;
  for (let i = i0; i <= i1; i++) { const wt = lz((i - c) / Math.max(1, ratio)); idx.push(Math.min(n - 1, Math.max(0, i))); ws.push(wt); sum += wt; }
  return { idx, ws: ws.map((x) => x / sum) };
}
function resize(src, sw, sh, dw, dh) {
  const rx = sw / dw, ry = sh / dh, tmp = new Float32Array(dw * sh * 4), dst = new Float32Array(dw * dh * 4);
  for (let x = 0; x < dw; x++) {
    const { idx, ws } = taps((x + 0.5) * rx - 0.5, rx, sw);
    for (let y = 0; y < sh; y++) for (let k = 0; k < 4; k++) { let v = 0; for (let j = 0; j < idx.length; j++) v += src[(y * sw + idx[j]) * 4 + k] * ws[j]; tmp[(y * dw + x) * 4 + k] = v; }
  }
  for (let y = 0; y < dh; y++) {
    const { idx, ws } = taps((y + 0.5) * ry - 0.5, ry, sh);
    for (let x = 0; x < dw; x++) for (let k = 0; k < 4; k++) { let v = 0; for (let j = 0; j < idx.length; j++) v += tmp[(idx[j] * dw + x) * 4 + k] * ws[j]; dst[(y * dw + x) * 4 + k] = v; }
  }
  return dst;
}

// ---- one row image -> 6 cleaned frames { a, col, x0, x1, bodyBottom, bodyCx } (full-size arrays)
function readRow(path) {
  const g = decode(path), { w, h, data: d } = g;
  const lum = (i) => (d[i] + d[i + 1] + d[i + 2]) / 3;
  const spread = (i) => Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]);
  const isBg = (k) => { const i = k * 4, l = lum(i); return spread(i) <= 14 && l >= 72 && l <= 230; };
  // background = neutral gray connected to the border
  const R = new Uint8Array(w * h), st = [];
  for (let x = 0; x < w; x++) st.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) st.push(y * w, y * w + w - 1);
  while (st.length) {
    const k = st.pop(); if (R[k] || !isBg(k)) continue; R[k] = 1;
    const x = k % w, y = (k / w) | 0;
    if (x > 0) st.push(k - 1); if (x < w - 1) st.push(k + 1); if (y > 0) st.push(k - w); if (y < h - 1) st.push(k + w);
  }
  // local background colour: average of nearby background pixels
  const sat = [0, 1, 2, 3].map(() => new Float64Array((w + 1) * (h + 1)));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = y * w + x, i = k * 4, wv = R[k], vals = [d[i] * wv, d[i + 1] * wv, d[i + 2] * wv, wv];
    for (let c = 0; c < 4; c++) sat[c][(y + 1) * (w + 1) + x + 1] = vals[c] + sat[c][y * (w + 1) + x + 1] + sat[c][(y + 1) * (w + 1) + x] - sat[c][y * (w + 1) + x];
  }
  const bgAt = (x, y) => {
    const r = 14, x0 = Math.max(0, x - r), x1 = Math.min(w, x + r + 1), y0 = Math.max(0, y - r), y1 = Math.min(h, y + r + 1);
    const q = (c) => sat[c][y1 * (w + 1) + x1] - sat[c][y0 * (w + 1) + x1] - sat[c][y1 * (w + 1) + x0] + sat[c][y0 * (w + 1) + x0];
    const n = q(3); return n > 0 ? [q(0) / n, q(1) / n, q(2) / n] : [150, 150, 150];
  };
  // distance (px) from the background, up to 12
  const nearD = new Uint8Array(w * h); let near = R.slice();
  for (let it = 1; it <= 12; it++) {
    const nx = near.slice();
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const k = y * w + x; if (!near[k] && (near[k - 1] || near[k + 1] || near[k - w] || near[k + w])) { nx[k] = 1; nearD[k] = it; } }
    near = nx;
  }
  const A = new Float32Array(w * h), col = new Float32Array(w * h * 3), body = new Uint8Array(w * h);
  for (let k = 0; k < w * h; k++) {
    const i = k * 4; let a = 1, c = [d[i], d[i + 1], d[i + 2]];
    if (R[k]) a = 0;
    else if (nearD[k] > 0) {
      const bg = bgAt(k % w, (k / w) | 0), bgL = (bg[0] + bg[1] + bg[2]) / 3, l = lum(i), cy = c[2] - c[0], sp = spread(i);
      if (cy > 18 || (l > bgL + 18 && sp > 6)) { // glow of the lightning over the checker: see-through
        a = Math.min(1, Math.max(cy / 150, (l - bgL) / (255 - bgL)));
        // colour: a cyan that turns white where the glow is strongest (un-mixing the checker would
        // leave its squares visible inside the arcs)
        const wh = Math.max(0, Math.min(1, (c[0] - 120) / 110));
        c = [70 + 170 * wh, 215 + 37 * wh, 245 + 10 * wh];
      } else if (nearD[k] <= 3 && l < bgL - 4 && sp < 30) { // soft edge of the dark outline
        a = Math.min(1, Math.max(0, (bgL - l) / (bgL - 28)));
        if (a > 0.02) c = c.map((v, j) => Math.max(0, Math.min(255, (v - bg[j] * (1 - a)) / a)));
      }
    }
    A[k] = a; col[k * 3] = c[0]; col[k * 3 + 1] = c[1]; col[k * 3 + 2] = c[2];
    if (a > 0.9 && c[2] - c[0] < 25) body[k] = 1; // the body (not the lightning)
  }
  // 6 columns: cut at the emptiest vertical lines
  const colOcc = new Float32Array(w);
  for (let x = 0; x < w; x++) { let c = 0; for (let y = 0; y < h; y++) c += A[y * w + x]; colOcc[x] = c; }
  const cuts = [0];
  for (let k = 1; k < NC; k++) {
    const e = (k * w) / NC; let best = Math.round(e), bv = 1e9;
    for (let x = Math.round(e - 60); x <= Math.round(e + 60); x++) { let v = 0; for (let q = -2; q <= 2; q++) v += colOcc[x + q]; v += Math.abs(x - e) * 0.5; if (v < bv) { bv = v; best = x; } }
    cuts.push(best);
  }
  cuts.push(w);
  const frames = [];
  for (let f = 0; f < NC; f++) {
    const x0 = cuts[f], x1 = cuts[f + 1], keepA = new Float32Array(w * h);
    const lab = new Int32Array(w * h), comps = [];
    for (let s0 = 0; s0 < w * h; s0++) {
      const sx0 = s0 % w; if (sx0 < x0 || sx0 >= x1 || A[s0] < 0.04 || lab[s0]) continue;
      const id = comps.length + 1, stk = [s0]; lab[s0] = id;
      let area = 0, solid = 0, touches = false, nearCut = false;
      while (stk.length) {
        const k = stk.pop(); area++; if (A[k] > 0.9) solid++;
        const x = k % w, y = (k / w) | 0;
        if ((x === x0 && f > 0) || (x === x1 - 1 && f < NC - 1)) touches = true;
        if ((f > 0 && x - x0 < 30) || (f < NC - 1 && x1 - 1 - x < 30)) nearCut = true;
        for (const q of [x > x0 ? k - 1 : -1, x < x1 - 1 ? k + 1 : -1, y > 0 ? k - w : -1, y < h - 1 ? k + w : -1]) if (q >= 0 && A[q] >= 0.04 && !lab[q]) { lab[q] = id; stk.push(q); }
      }
      comps.push({ id, area, solid, drop: touches || (nearCut && area < 500) });
    }
    const big = comps.reduce((m, c) => (c.solid > (m?.solid || 0) ? c : m), null);
    const keep = new Set(comps.filter((c) => c === big || !c.drop).map((c) => c.id));
    let bottom = 0, sx = 0, sn = 0;
    for (let y = 0; y < h; y++) for (let x = x0; x < x1; x++) {
      const k = y * w + x; if (!lab[k] || !keep.has(lab[k])) continue;
      let fade = 1;
      if (f > 0) fade = Math.min(fade, (x - x0) / 8);
      if (f < NC - 1) fade = Math.min(fade, (x1 - 1 - x) / 8);
      keepA[k] = A[k] * Math.max(0, Math.min(1, fade));
      if (body[k]) { if (y > bottom) bottom = y; sx += x; sn++; }
    }
    frames.push({ w, h, A: keepA, col, bottom, cx: sn ? sx / sn : (x0 + x1) / 2, ref: (f + 0.5) * (w / NC) });
  }
  return frames;
}

const out = {};
const notes = [];
for (const anim of ANIMS) {
  const frames = [...readRow(`${ROOT}docs/arte/eirik/alta/${anim}-1.png`), ...readRow(`${ROOT}docs/arte/eirik/alta/${anim}-2.png`)];
  const baseAll = med(frames.map((f) => f.bottom)), offAll = med(frames.map((f) => f.cx - f.ref));
  out[anim] = frames.map((fr) => {
    const by = OWN_FEET.has(anim) ? fr.bottom : baseAll, cx = fr.ref + offAll;
    // crop the source window that maps onto the 288x288 cell, premultiplied
    const sw = Math.round(C / SCALE), x0 = Math.round(cx - AX / SCALE), y0 = Math.round(by - AY / SCALE);
    const src = new Float32Array(sw * sw * 4);
    for (let y = 0; y < sw; y++) for (let x = 0; x < sw; x++) {
      const X = x0 + x, Y = y0 + y; if (X < 0 || Y < 0 || X >= fr.w || Y >= fr.h) continue;
      const k = Y * fr.w + X, a = fr.A[k]; if (a <= 0) continue;
      const o = (y * sw + x) * 4; src[o] = fr.col[k * 3] * a; src[o + 1] = fr.col[k * 3 + 1] * a; src[o + 2] = fr.col[k * 3 + 2] * a; src[o + 3] = a * 255;
    }
    const big = resize(src, sw, sw, C, C), px = new Uint8ClampedArray(C * C * 4);
    let edge = 0;
    for (let k = 0; k < C * C; k++) {
      const a = Math.max(0, Math.min(255, big[k * 4 + 3])); if (a < 1) continue;
      for (let c = 0; c < 3; c++) px[k * 4 + c] = Math.max(0, Math.min(255, (big[k * 4 + c] / a) * 255));
      px[k * 4 + 3] = a;
      const x = k % C, y = (k / C) | 0; if (a > 12 && (x === 0 || y === 0 || x === C - 1 || y === C - 1)) edge++;
    }
    if (edge) notes.push(`ATENÇÃO: ${anim} quadro ${out[anim]?.length ?? 0} encosta na borda (${edge} px)`);
    return px;
  });
}

const dir = `${ROOT}public/sprites/eirik`;
fs.mkdirSync(dir, { recursive: true });
let n = 0;
for (const anim of ANIMS) out[anim].forEach((px, f) => { encode(`${dir}/${anim}_${f}.png`, C, C, px); n++; });
console.log(`ok: ${n} quadros ${C}x${C} em public/sprites/eirik/`); notes.forEach((l) => console.log(l));

const prev = process.argv[2];
if (prev) { // 12 x 5 contact sheet at half size on a dark checker, feet line in yellow
  const H2 = C / 2, PW = H2 * PER, PH = H2 * ANIMS.length, pv = new Uint8ClampedArray(PW * PH * 4);
  for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
    const o = (y * PW + x) * 4, chk = (((x >> 4) + (y >> 4)) & 1) ? [40, 46, 64] : [30, 36, 54];
    const fr = (x / H2) | 0, rw = (y / H2) | 0, px = out[ANIMS[rw]][fr], s = ((((y % H2) * 2) * C) + (x % H2) * 2) * 4, a = px[s + 3] / 255;
    for (let k = 0; k < 3; k++) pv[o + k] = px[s + k] * a + chk[k] * (1 - a); pv[o + 3] = 255;
    if (y % H2 === AY / 2) { pv[o] = 255; pv[o + 1] = 255; pv[o + 2] = 0; }
    if (x % H2 === 0) { pv[o] = 120; pv[o + 1] = 120; pv[o + 2] = 0; }
  }
  encode(prev, PW, PH, pv);
}
