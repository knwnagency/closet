// Clean up a background-removal mask in place. Pure, tested by match.test.mjs.
// The model leaves a see-through haze on flat tables and keeps rulers, tags, bags and specks.
//  1. haze goes (alpha below `cut`)
//  2. only the `pieces` biggest blobs survive, and only if at least `keep` × the biggest (a pair of shoes = 2, a tee = 1)
//  3. small enclosed holes (a light logo the model read as table) are filled, unless they're the table's own color. Not on open pieces like chains.
//     `lenses` (glasses, v6.21): every hole inside the frame is filled, any size or color: a lens is part of the glasses, clear or dark
//  4. thin strips glued to the piece (a ruler touching a sneaker) are trimmed by a round opening;
//     skipped when it would eat a lot of the piece, because then the piece itself is thin (a chain) or lacy.
//  5. edges get a 1px inward feather so they don't stair-step
// Returns the fraction of pixels kept.
export function cleanAlpha(d, w, h, { cut = 128, keep = 0.25, trim = 0.025, pieces = Infinity, fill = true, lenses = false } = {}) {
  const n = w * h, m = new Uint8Array(n);
  for (let p = 0; p < n; p++) m[p] = d[p * 4 + 3] >= cut;
  let mask = bigBlobs(m, w, h, keep, pieces);
  // first: an unsure model leaves lace (a cap brim) that the trim would chew up
  if (fill) fillHoles(mask, w, h, 0.05, d, bgColor(d, m));
  if (lenses) fillHoles(mask, w, h, Infinity, d, null);
  const r = Math.round(trim * Math.max(w, h));
  if (r > 0) {
    const core = bigBlobs(dist(mask, w, h, true).map(v => v > r), w, h, keep, pieces);
    const opened = dist(core, w, h, false).map((v, p) => v <= r && mask[p]);
    if (sum(opened) >= 0.8 * sum(mask)) mask = opened; // a ruler strip is a sliver; losing >20% means the piece itself was hit
  }
  // v5.94: the model is unsure on dark fabric (a black work jacket), so its 128 line wobbles and the edge came out furry. A majority
  // vote over a small square smooths the outline. Only on real photos (200px+) and solid pieces; a chain thinner than the square would vanish.
  if (fill && Math.max(w, h) >= 200) { const sm = majority(mask, w, h, Math.round(0.004 * Math.max(w, h))), a = sum(mask), b = sum(sm);
    if (b >= 0.97 * a && b <= 1.03 * a) mask = sm; }
  for (let p = 0; p < n; p++) {
    if (!mask[p]) { d[p * 4 + 3] = 0; continue; }
    const x = p % w, y = (p - x) / w; let on = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const xx = x + dx, yy = y + dy;
      on += xx >= 0 && yy >= 0 && xx < w && yy < h && mask[yy * w + xx];
    }
    d[p * 4 + 3] = Math.round(255 * Math.min(1, on / 8)); // interior (8+ neighbours on) stays solid
  }
  return sum(mask) / n;
}

const sum = a => a.reduce((t, v) => t + v, 0);

// Each pixel takes the vote of the (2r+1)² square around it (a summed-area table, so any r costs the same).
function majority(m, w, h, r) {
  if (r < 1) return m;
  const W = w + 1, S = new Uint32Array(W * (h + 1)), out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0, row = 0; x < w; x++) { row += m[y * w + x]; S[(y + 1) * W + x + 1] = S[y * W + x + 1] + row; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const x0 = Math.max(0, x - r), y0 = Math.max(0, y - r), x1 = Math.min(w, x + r + 1), y1 = Math.min(h, y + r + 1);
    const on = S[y1 * W + x1] - S[y0 * W + x1] - S[y1 * W + x0] + S[y0 * W + x0];
    out[y * w + x] = 2 * on > (x1 - x0) * (y1 - y0);
  }
  return out;
}

// Connected blobs (4-neighbour): labels + areas.
function blobs(m, w, h, want = 1) {
  const n = w * h, lab = new Int32Array(n), areas = [0], stack = [];
  for (let p = 0; p < n; p++) {
    if (lab[p] || m[p] !== want) continue;
    const id = areas.length; let c = 0;
    lab[p] = id; stack.push(p);
    while (stack.length) {
      const q = stack.pop(), x = q % w; c++;
      for (const s of [x > 0 ? q - 1 : -1, x < w - 1 ? q + 1 : -1, q - w, q + w])
        if (s >= 0 && s < n && !lab[s] && m[s] === want) { lab[s] = id; stack.push(s); }
    }
    areas.push(c);
  }
  return { lab, areas };
}

// Keep the `pieces` biggest blobs that are at least `keep` × the biggest one.
function bigBlobs(m, w, h, keep, pieces) {
  const { lab, areas } = blobs(Uint8Array.from(m), w, h), max = Math.max(0, ...areas);
  const ok = new Set(areas.map((a, i) => [a, i]).filter(([a, i]) => i && a >= max * keep).sort((a, b) => b[0] - a[0]).slice(0, pieces).map(([, i]) => i));
  return Uint8Array.from(lab, l => ok.has(l));
}

// Mean color of what the model cut away (the table or sheet), or null when there's too little to tell.
function bgColor(d, m) {
  const s = [0, 0, 0]; let n = 0;
  for (let p = 0; p < m.length; p++) if (!m[p]) { s[0] += d[p * 4]; s[1] += d[p * 4 + 1]; s[2] += d[p * 4 + 2]; n++; }
  return n < 20 ? null : s.map(v => v / n);
}

// Background pockets that don't touch the frame and are smaller than `max` × the piece become piece.
// Not when the pocket is the table color (the gap between an arm and the body): that one is real background and stays clear.
function fillHoles(mask, w, h, max, d, bg) {
  const { lab, areas } = blobs(mask, w, h, 0), edge = new Set(), area = sum(mask), cols = new Map();
  for (let x = 0; x < w; x++) edge.add(lab[x]).add(lab[(h - 1) * w + x]);
  for (let y = 0; y < h; y++) edge.add(lab[y * w]).add(lab[y * w + w - 1]);
  for (let p = 0; p < w * h; p++) { const l = lab[p]; if (!l || edge.has(l)) continue; const c = cols.get(l) ?? [0, 0, 0, 0]; c[0] += d[p * 4]; c[1] += d[p * 4 + 1]; c[2] += d[p * 4 + 2]; c[3] += d[p * 4 + 3]; cols.set(l, c); }
  // A white logo on a white sheet is table-colored too, but the model is unsure there (some alpha left); a real gap it clears to ~0.
  const tableColored = l => { const c = cols.get(l), a = areas[l]; return bg && c[3] / a < 12 && c.slice(0, 3).reduce((t, v, i) => t + Math.abs(v / a - bg[i]), 0) < 60; };
  const fill = new Set([...cols.keys()].filter(l => areas[l] < area * max && !tableColored(l)));
  for (let p = 0; p < w * h; p++) if (fill.has(lab[p])) mask[p] = 1;
}

// Chamfer (3-4) distance, in pixels, to the nearest pixel that is `toOff` ? off : on. Near-round, unlike a square window.
// Off-frame counts as off, so a piece cut by the frame edge erodes from there too.
function dist(m, w, h, toOff) {
  const INF = 1e9, D = new Float64Array(w * h), at = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? (toOff ? 0 : INF) : D[y * w + x];
  for (let p = 0; p < w * h; p++) D[p] = (toOff ? m[p] : !m[p]) ? INF : 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const p = y * w + x; if (!D[p]) continue;
    D[p] = Math.min(D[p], at(x - 1, y) + 3, at(x, y - 1) + 3, at(x - 1, y - 1) + 4, at(x + 1, y - 1) + 4);
  }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) {
    const p = y * w + x; if (!D[p]) continue;
    D[p] = Math.min(D[p], at(x + 1, y) + 3, at(x, y + 1) + 3, at(x + 1, y + 1) + 4, at(x - 1, y + 1) + 4);
  }
  return D.map(v => v / 3);
}

// Erase background by color: flood out from `seeds` through pixels that change smoothly (step) and stay near the seed color (far).
// For when the model keeps the whole photo (a white tee on a grey mat), and for Touch up's tap-to-erase. Sets alpha to 0 on what it reaches.
export function floodOut(d, w, h, seeds, { step = 18, far = 90 } = {}) {
  const n = w * h, seen = new Uint8Array(n), q = [];
  const diff = (a, b) => Math.abs(d[a * 4] - d[b * 4]) + Math.abs(d[a * 4 + 1] - d[b * 4 + 1]) + Math.abs(d[a * 4 + 2] - d[b * 4 + 2]);
  for (const s of seeds) {
    if (seen[s] || !d[s * 4 + 3]) continue;
    seen[s] = 1; q.push(s);
    while (q.length) {
      const p = q.pop(), x = p % w; d[p * 4 + 3] = 0;
      for (const m of [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w])
        if (m >= 0 && m < n && !seen[m] && d[m * 4 + 3] && diff(m, p) < step && diff(m, s) < far) { seen[m] = 1; q.push(m); }
    }
  }
}
// Every pixel on the frame edge, as flood seeds.
export const edge = (w, h) => { const s = []; for (let x = 0; x < w; x++) s.push(x, (h - 1) * w + x); for (let y = 1; y < h - 1; y++) s.push(y * w, y * w + w - 1); return s; };
// Key the background out from the frame edges in. If that only peels off a thin frame (white padding from an earlier cutout),
// go again from just inside it. Only then: in a normal photo the first pass already took the background, and a second would eat the piece.
export function keyOut(d, w, h) {
  const n = w * h, gone = () => { let c = 0; for (let p = 0; p < n; p++) c += !d[p * 4 + 3]; return c / n; };
  floodOut(d, w, h, edge(w, h));
  if (gone() > 0.15) return;
  const rim = [];
  for (let p = 0; p < n; p++) { if (!d[p * 4 + 3]) continue; const x = p % w;
    if ((x > 0 && !d[(p - 1) * 4 + 3]) || (x < w - 1 && !d[(p + 1) * 4 + 3]) || (p >= w && !d[(p - w) * 4 + 3]) || (p < n - w && !d[(p + w) * 4 + 3])) rim.push(p); }
  floodOut(d, w, h, rim);
}

// v6.34: a product shot on a plain light backdrop (belts, chains, bags from a store page or a screenshot of one). Judged on a frame around
// the piece (`box`, from pieceBox), not the photo's edge, so a screenshot's app bar doesn't count. The backdrop color when 92%+ of that
// frame sits within 24 of it and it's light, else null. There the color key is exact, where the model drops thin metal on white.
export const pieceBox = (d, w, h, pad = 0.04) => { let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let p = 0; p < w * h; p++) if (d[p * 4 + 3] >= 128) { const x = p % w, y = (p - x) / w; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const r = Math.round(pad * Math.max(w, h)); return x1 < 0 ? null : [Math.max(0, x0 - r), Math.max(0, y0 - r), Math.min(w - 1, x1 + r), Math.min(h - 1, y1 + r)]; };
const boxRing = ([x0, y0, x1, y1], w) => { const s = []; for (let x = x0; x <= x1; x++) s.push(y0 * w + x, y1 * w + x); for (let y = y0 + 1; y < y1; y++) s.push(y * w + x0, y * w + x1); return s; };
export function plainBackdrop(d, w, h, box = [0, 0, w - 1, h - 1]) {
  // the middle value, not the mean: a screenshot's grey status strip along one edge pulled a black backdrop's mean to grey (v6.49)
  const s = boxRing(box, w), bg = [0, 1, 2].map(c => s.map(p => d[p * 4 + c]).sort((a, b) => a - b)[s.length >> 1]);
  const near = s.filter(p => Math.abs(d[p * 4] - bg[0]) + Math.abs(d[p * 4 + 1] - bg[1]) + Math.abs(d[p * 4 + 2] - bg[2]) < 24).length / s.length;
  // v6.49: black too (a silver chain on a black store backdrop), where the model cut away the dark side of every link
  // a black frame gets more slack: a phone screenshot of one has a "Find similar" button on it
  const light = bg.every(v => v > 200), dark = bg.every(v => v < 40);
  return (light && near >= 0.92) || (dark && near >= 0.85) ? bg : null;
}
// The photo's edge first (a piece filling the frame runs into a box drawn around it), then a frame around the piece. { bg, box } or null.
export const backdropOf = (d, w, h) => { const i = Math.round(0.015 * Math.max(w, h)), full = [i, i, w - 1 - i, h - 1 - i], box = pieceBox(d, w, h);
  for (const b of [full, box]) { const bg = b && plainBackdrop(d, w, h, b); if (bg) return { bg, box: b }; } return null; };
// With that backdrop: inside the box, add back what isn't backdrop (flood in from the box's frame; the buckle bar and the ring the model
// dropped), then clear backdrop-colored pockets that show through (inside a belt's loop, between chain links). Pockets under 0.05% of
// the photo stay (a shine on metal). `d` holds the photo's colors and the model's alpha. Returns the share of the photo added back.
export function keyBackdrop(d, w, h, bg, box = [0, 0, w - 1, h - 1]) {
  const n = w * h, [x0, y0, x1, y1] = box, key = new Uint8ClampedArray(d);
  for (let p = 0; p < n; p++) { const x = p % w, y = (p - x) / w; key[p * 4 + 3] = x >= x0 && x <= x1 && y >= y0 && y <= y1 ? 255 : 0; }
  floodOut(key, w, h, boxRing(box, w));
  // v6.49: only what touches the piece comes back, not a button or a caption the model rightly dropped
  const k = new Uint8Array(n); for (let p = 0; p < n; p++) k[p] = key[p * 4 + 3] > 0;
  const { lab: kl } = blobs(k, w, h, 1), touch = new Set(); for (let p = 0; p < n; p++) if (kl[p] && d[p * 4 + 3] >= 128) touch.add(kl[p]);
  let added = 0; for (let p = 0; p < n; p++) if (key[p * 4 + 3] && d[p * 4 + 3] < 128 && touch.has(kl[p])) { d[p * 4 + 3] = 255; added++; }
  const m = new Uint8Array(n); for (let p = 0; p < n; p++) m[p] = d[p * 4 + 3] >= 128 && Math.abs(d[p * 4] - bg[0]) + Math.abs(d[p * 4 + 1] - bg[1]) + Math.abs(d[p * 4 + 2] - bg[2]) < 30;
  const { lab, areas } = blobs(m, w, h, 1), shine = shineBlobs(d, w, h, lab, areas, bg);
  for (let p = 0; p < n; p++) if (lab[p] && areas[lab[p]] >= 0.0005 * n && !shine.has(lab[p])) d[p * 4 + 3] = 0;
  return added / n;
}

// v6.51: a bright shine on polished metal is as white as the backdrop, and was cleared like a gap between links. The edge tells them apart:
// metal fades into its shine, while a real gap stops dead at the link's rim. So look 3px outside each white patch: still pale all the way
// round = shine. Only patches fully inside the piece, and never big ones (a belt's loop). Returns the labels to keep.
function shineBlobs(d, w, h, lab, areas, bg) {
  const n = w * h, sum = new Map(), out = new Set(), R = 3;
  for (let p = 0; p < n; p++) { const l = lab[p]; if (!l || out.has(l)) continue; const x = p % w, y = (p - x) / w;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = x + dx, b = y + dy; if (a >= 0 && b >= 0 && a < w && b < h && lab[b * w + a] === l) continue;
      const X = x + dx * R, Y = y + dy * R, q = Y * w + X, c = sum.get(l) ?? [0, 0, 0]; c[1]++;
      // open to the outside: not a shine
      if (X < 0 || Y < 0 || X >= w || Y >= h || !d[q * 4 + 3]) c[2]++; else c[0] += Math.abs(d[q * 4] - bg[0]) + Math.abs(d[q * 4 + 1] - bg[1]) + Math.abs(d[q * 4 + 2] - bg[2]);
      sum.set(l, c); } }
  for (const [l, [t, k, open]] of sum) if (areas[l] < 0.01 * n && open < k * 0.05 && t / k < 110) out.add(l);
  return out;
}
// v6.51: the dark side of a silver link on a black backdrop. The model drops it, but it's still a little lighter than pure black, so grow
// out from the kept metal through anything that isn't backdrop, a short way only. The black between links stays clear.
export function growOnBlack(d, w, h, bg, { reach = 0.012, off = 30 } = {}) {
  const n = w * h, not = p => Math.abs(d[p * 4] - bg[0]) + Math.abs(d[p * 4 + 1] - bg[1]) + Math.abs(d[p * 4 + 2] - bg[2]) >= off;
  let front = [], added = 0; for (let p = 0; p < n; p++) if (d[p * 4 + 3] >= 128) front.push(p);
  for (let k = Math.max(1, Math.round(reach * Math.max(w, h))); k && front.length; k--) { const next = [];
    for (const p of front) { const x = p % w; for (const q of [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w])
      if (q >= 0 && q < n && d[q * 4 + 3] < 128 && not(q)) { d[q * 4 + 3] = 255; next.push(q); added++; } }
    front = next; }
  return added / n;
}
// v6.51: the model sometimes keeps the whole black inside of a necklace. On a black backdrop, a kept patch in the backdrop's own color and
// over 3% of the photo goes. A black stone or the dark between links is far smaller.
export function clearBlack(d, w, h, bg, min = 0.03) {
  const n = w * h, m = new Uint8Array(n); for (let p = 0; p < n; p++) m[p] = d[p * 4 + 3] >= 128 && Math.abs(d[p * 4] - bg[0]) + Math.abs(d[p * 4 + 1] - bg[1]) + Math.abs(d[p * 4 + 2] - bg[2]) < 30;
  const { lab, areas } = blobs(m, w, h, 1); let gone = 0; for (let p = 0; p < n; p++) if (lab[p] && areas[lab[p]] >= min * n) { d[p * 4 + 3] = 0; gone++; }
  return gone / n;
}
// v6.51: a necklace cropped at the top of the photo ended in a hard flat line. When the piece runs off the top edge, its first bit fades in.
export function fadeTop(d, w, h, len = 0.07) {
  let y0 = h, y1 = -1; for (let p = 0; p < w * h; p++) if (d[p * 4 + 3] >= 128) { const y = Math.floor(p / w); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (y1 < 0 || y0 > Math.max(2, 0.012 * h)) return false;
  const L = Math.max(4, Math.round(len * (y1 - y0 + 1)));
  for (let y = y0; y < y0 + L && y < h; y++) { const t = (y - y0 + 0.5) / L, f = t * t * (3 - 2 * t); for (let x = 0; x < w; x++) d[(y * w + x) * 4 + 3] *= f; }
  return true;
}
// v6.51: the picture inside a phone screenshot (status bar and tabs above, name, price and buttons below). The app's page is plain, so it meets
// the picture in a dead straight line across the whole width: one plain row, and nearly every pixel changes in the next. Of the bands between
// such lines, the one with the most going on is the picture. Only phone-shaped images. Returns { top, bottom } in rows, or null.
export function pictureBand(d, w, h) {
  if (h < 1.6 * w) return null;
  const busy = [], cuts = [0];
  for (let y = 0; y < h; y++) { const col = [0, 1, 2].map(k => { const v = []; for (let x = 0; x < w; x += 4) v.push(d[(y * w + x) * 4 + k]); return v.sort((a, b) => a - b)[v.length >> 1]; });
    let off = 0, n = 0; for (let x = 0; x < w; x += 4) { const p = (y * w + x) * 4; n++; off += Math.abs(d[p] - col[0]) + Math.abs(d[p + 1] - col[1]) + Math.abs(d[p + 2] - col[2]) > 24; } busy.push(off / n); }
  for (let y = 0; y < h - 1; y++) { if (Math.min(busy[y], busy[y + 1]) > 0.05) continue;
    let k = 0, n = 0; for (let x = 0; x < w; x += 4) { const a = (y * w + x) * 4, b = a + w * 4; n++; k += Math.abs(d[a] - d[b]) + Math.abs(d[a + 1] - d[b + 1]) + Math.abs(d[a + 2] - d[b + 2]) > 24; } if (k / n >= 0.92) cuts.push(y + 1); }
  cuts.push(h); let best = null, most = 0;
  for (let i = 1; i < cuts.length; i++) { const a = cuts[i - 1], b = cuts[i], s = busy.slice(a, b).filter(v => v > 0.02).length; if (s > most) { most = s; best = [a, b]; } }
  // 2 rows in from each line: a shrunk photo blends the two there
  if (!best || best[1] - best[0] < 0.2 * h || best[1] - best[0] === h) return null;
  return { top: best[0] ? best[0] + 2 : 0, bottom: best[1] < h ? best[1] - 2 : h };
}
// v6.51: is a photo worth adding? 'small' = under 320px on its long side; 'blurry' = no crisp edge anywhere. `g`: greys of the photo at up to
// 640px. Sharp = the strongest edges cross most of their contrast in one step. A plain tee is fine: only the sharpest 0.5% of steps count.
export function edgeSharp(g, w, h) {
  const r = []; for (let y = 1; y < h - 1; y += 1) for (let x = 3; x < w - 4; x += 1) { const p = y * w + x, one = Math.abs(g[p + 1] - g[p]), wide = Math.abs(g[p + 4] - g[p - 3]); if (wide > 30) r.push(one / wide); }
  if (r.length < 50) return 1; r.sort((a, b) => a - b); return r[Math.floor(r.length * 0.95)];
}

// Which way is up, from the cutout's shape (alpha). Returns quarter turns clockwise to stand it upright: 0, 1, 2 or 3. 0 when unsure.
// Only sideways (0, 1 or 3): a tee lies wider than tall with the shoulders the heavy end; pants are tall with a solid waist end and a gap
// between the legs at the other. ponytail: shape heuristics with safe margins; anything borderline stays as shot. Upside down: not detected.
export function orient(d, w, h, cat) {
  let x0 = w, x1 = -1, y0 = h, y1 = -1;
  const on = (x, y) => d[(y * w + x) * 4 + 3] > 128;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on(x, y)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (x1 < 0) return 0;
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
  const col = x => { let c = 0, a = -1, b = -1; for (let y = y0; y <= y1; y++) if (on(x, y)) { c++; if (a < 0) a = y; b = y; } return [c, a < 0 ? 0 : b - a + 1]; };
  const row = y => { let c = 0, a = -1, b = -1; for (let x = x0; x <= x1; x++) if (on(x, y)) { c++; if (a < 0) a = x; b = x; } return [c, a < 0 ? 0 : b - a + 1]; };
  const band = (f, from, to) => { let m = 0, fill = 0, n = 0; for (let i = from; i <= to; i++) { const [c, span] = f(i); m += c; if (span) { fill += c / span; n++; } } return { m, fill: n ? fill / n : 0 }; };
  const q = 0.25, ends = (f, a, b) => { const k = Math.max(1, Math.round((b - a + 1) * q)); return [band(f, a, a + k - 1), band(f, b - k + 1, b)]; };
  if (cat === 'Tops' || cat === 'Layers') {
    if (bh > bw * 1.25) { const [l, r] = ends(col, x0, x1); return l.m > r.m * 1.35 ? 1 : r.m > l.m * 1.35 ? 3 : 0; } // shoulders left → turn clockwise
    return 0; // upside down isn't readable from shape: a hood or a vest's narrow top fools it (tested on a real closet)
  }
  if (cat === 'Bottoms') {
    if (bw > bh * 1.2) { const [l, r] = ends(col, x0, x1); return l.fill > r.fill + 0.15 ? 1 : r.fill > l.fill + 0.15 ? 3 : 0; } // waist left → turn clockwise
    return 0;
  }
  return 0;
}

// Soften a ragged edge (after a color-keyed cut): average the alpha over 3×3, edge pixels only, `passes` times.
// Interior and empty pixels stay exactly as they are, so the piece never goes see-through.
export function smoothEdges(d, w, h, passes = 2) {
  for (let k = 0; k < passes; k++) {
    const a = new Uint8ClampedArray(w * h); for (let p = 0; p < w * h; p++) a[p] = d[p * 4 + 3];
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const p = y * w + x; let s = 0, lo = 255, hi = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const v = a[p + dy * w + dx]; s += v; lo = Math.min(lo, v); hi = Math.max(hi, v); }
      if (hi - lo > 64) d[p * 4 + 3] = Math.round(s / 9);
    }
  }
}

// v6.49: jewelry came out jagged with a light rim. The cleanup above keeps or drops each pixel whole, so a 3px chain turned to stair steps.
// On open pieces (chains, belts, bags) the outline gets back the model's own soft edge (`model`: its alpha before cleanup) and, on a plain
// backdrop `bg`, the color key's. Edge colors then lose the backdrop mixed into them. Only the 1px band each side of the outline changes.
export function softEdge(d, w, h, model, bg = null) {
  const n = w * h, on = new Uint8Array(n); for (let p = 0; p < n; p++) on[p] = d[p * 4 + 3] >= 128;
  const out = new Uint8ClampedArray(n * 4); out.set(d);
  // v6.51: on a dark backdrop an edge pixel is the metal mixed with black: a thin dark line round the chain on a light page. So there it's
  // as see-through as it is darker than the brightest metal next to it.
  const dark = !!bg && bg.every(v => v < 80), off = i => Math.abs(d[i] - bg[0]) + Math.abs(d[i + 1] - bg[1]) + Math.abs(d[i + 2] - bg[2]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const p = y * w + x; let k = 0, all = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue; all++; k += on[yy * w + xx]; }
    if (!k || k === all) continue;
    const i = p * 4;
    if (dark) { let top = 60; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < w && yy < h) top = Math.max(top, off((yy * w + xx) * 4)); }
      const f = Math.min(1, off(i) / top); out[i + 3] = on[p] ? Math.max(40, 255 * f) : Math.min(160, 255 * f);
      const g = Math.max(f, 0.35); for (let c = 0; c < 3; c++) out[i + c] = (d[i + c] - (1 - g) * bg[c]) / g; continue; }
    const key = bg ? Math.min(255, Math.max(0, (Math.abs(d[i] - bg[0]) + Math.abs(d[i + 1] - bg[1]) + Math.abs(d[i + 2] - bg[2]) - 12) * 4)) : 0;
    // a kept pixel never drops below a quarter; a dropped one only comes back as the edge's fade, never solid
    const v = on[p] ? Math.max(64, model[p], key) : Math.min(160, Math.max(model[p], key));
    out[i + 3] = v;
    if (bg && v < 250) { const f = Math.max(v / 255, 0.35); for (let c = 0; c < 3; c++) out[i + c] = (d[i + c] - (1 - f) * bg[c]) / f; }
  }
  d.set(out);
}

// v6.49: light metal on a dark cloth (a silver chain on a black velvet bust). The model keeps the chain's shadow on the cloth as part of it,
// a dark blob along one side. Nothing as dark as the cloth is silver, so when the piece is clearly lighter, those pixels go.
// Returns the cloth color (for softEdge), or null when it doesn't apply: a light backdrop, or a dark piece (black leather, onyx).
export function dropShadow(d, w, h) {
  const n = w * h, lum = i => d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11, bg = [0, 0, 0]; let nb = 0, pl = 0, np = 0;
  for (let p = 0; p < n; p += 3) { const i = p * 4; if (d[i + 3] === 0) { bg[0] += d[i]; bg[1] += d[i + 1]; bg[2] += d[i + 2]; nb++; } else if (d[i + 3] >= 128) { pl += lum(i); np++; } }
  if (nb < 100 || np < 50) return null;
  const b = bg.map(v => v / nb), bl = b[0] * 0.3 + b[1] * 0.59 + b[2] * 0.11;
  if (bl > 70 || pl / np < bl + 60) return null;
  // v6.51: only the dark that touches the outside goes. A black stone or enamel with metal all round it stays
  const q = []; for (let p = 0; p < n; p++) if (!d[p * 4 + 3]) q.push(p);
  while (q.length) { const p = q.pop(), x = p % w; for (const m of [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w])
    if (m >= 0 && m < n && d[m * 4 + 3] && lum(m * 4) < bl + 18) { d[m * 4 + 3] = 0; q.push(m); } }
  return b;
}

// v6.50: how different two pictures are, from 64×64 pixels (0 = transparent): the change between them over how much each strays from
// its own middle tone, so a mostly black product shot isn't "the same" just for being black. v6.51: `ch` = 3 compares color too (blue and
// orange Dunks shot the same way are the same in grey). A photo re-saved smaller and blurrier: under 0.08. Two chains on black: 0.33 and up.
export const SAME_PIC = 0.12;
export function picDiff(a, b, ch = 1) {
  let num = 0, den = 0;
  for (let c = 0; c < ch; c++) { const med = g => { const v = []; for (let i = c; i < g.length; i += ch) v.push(g[i]); return v.sort((x, y) => x - y)[v.length >> 1]; }, ma = med(a), mb = med(b);
    for (let i = c; i < a.length; i += ch) { num += Math.abs(a[i] - b[i]); den += Math.abs(a[i] - ma) + Math.abs(b[i] - mb); } }
  return num / Math.max(1, den);
}

// v6.51: the same picture? Close overall, and no patch (an 8th of the photo) with its own color: white sneakers with a gum sole are the
// all-white pair everywhere but the sole. A re-saved photo blurs inside a patch, so its patch averages hold. a, b: 64×64 RGB.
export function samePic(a, b) {
  if (picDiff(a, b, 3) >= SAME_PIC) return false;
  const cell = new Float32Array(192); for (let i = 0; i < 4096; i++) { const k = ((i >> 9) * 8 + ((i & 63) >> 3)) * 3; for (let c = 0; c < 3; c++) cell[k + c] += (a[i * 3 + c] - b[i * 3 + c]) / 64; }
  return cell.every(v => Math.abs(v) < 40);
}

// One photo of a pile laid out flat (a bed of tees, a row of shoes) → a box per piece, in the mask's pixels, reading order.
// Blobs under `min` of the frame are specks. Blobs closer than `gap` × the long side merge: a pair of shoes is one piece.
// ponytail: pieces that touch come out as one box; the add sheet asks for a hand's width between them.
export function pileBoxes(alpha, w, h, { cut = 128, min = 0.012, gap = 0.025 } = {}) {
  const m = new Uint8Array(w * h); for (let p = 0; p < w * h; p++) m[p] = alpha[p] >= cut;
  const { lab, areas } = blobs(m, w, h), box = areas.map(() => [w, h, -1, -1]);
  for (let p = 0; p < w * h; p++) { const l = lab[p]; if (!l) continue; const x = p % w, y = (p - x) / w, b = box[l];
    if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y; }
  let out = box.filter((b, i) => i && areas[i] >= min * w * h).map(([x0, y0, x1, y1]) => ({ x0, y0, x1, y1 }));
  const g = gap * Math.max(w, h), near = (a, b) => a.x0 - g <= b.x1 && b.x0 - g <= a.x1 && a.y0 - g <= b.y1 && b.y0 - g <= a.y1;
  for (let merged = true; merged;) { merged = false;
    for (let i = 0; i < out.length && !merged; i++) for (let j = i + 1; j < out.length; j++) if (near(out[i], out[j])) {
      const a = out[i], b = out[j]; out[i] = { x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) }; out.splice(j, 1); merged = true; break; } }
  const row = Math.max(1, h / 6); // top row first, left to right, like you'd read the pile
  return out.sort((a, b) => Math.floor(a.y0 / row) - Math.floor(b.y0 / row) || a.x0 - b.x0).map(b => ({ x: b.x0, y: b.y0, w: b.x1 - b.x0 + 1, h: b.y1 - b.y0 + 1 }));
}

// The piece's box in a cutout: rows and columns with real alpha in them. A few stray haze pixels (a speck in a corner) don't count,
// so one speck can't leave the piece small in its tile. null = nothing there.
export function tightBox(d, w, h, cut = 40) {
  const min = Math.max(2, Math.round(0.003 * Math.max(w, h))), rows = new Uint32Array(h), cols = new Uint32Array(w);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > cut) { rows[y]++; cols[x]++; }
  const first = a => a.findIndex(v => v >= min), last = a => a.length - 1 - [...a].reverse().findIndex(v => v >= min);
  const y0 = first(rows), x0 = first(cols); if (y0 < 0 || x0 < 0) return null;
  return { x0, y0, x1: last(cols), y1: last(rows) };
}
// The same border around every piece: 3% of its longest side (at least 6px), so tiles show pieces equally big.
export const padFor = (bw, bh) => Math.max(6, Math.round(0.03 * Math.max(bw, bh)));
