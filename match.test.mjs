// node closet/match.test.mjs
import assert from 'node:assert/strict';
import { streaks, prevDay, badges } from './progress.js';
import { isNeutral, colorName, hueDist, scoreOutfit, generate, proportion, harmony, hslToHex, gaps, tryPiece, isHat, rankSwaps, bestMode, extractPalette, flatLayout, closestOwned, packTrip, echoes, accentsOf } from './match.js';
import { cleanAlpha, tightBox, padFor } from './cutout.js';

assert.equal(isNeutral('#000000'), true);
assert.equal(isNeutral('#1c2541'), true, 'navy is neutral');
assert.equal(isNeutral('#c8b18b'), true, 'khaki is neutral');
assert.equal(isNeutral('#d62828'), false, 'red is a color');
assert.equal(colorName('#d62828'), 'red');
assert.equal(colorName('#1c2541'), 'navy');
assert.equal(hueDist(350, 10), 20);

const it = (id, cat, color, x = {}) => ({ id, cat, color, name: id, ...x });
const white = it('tee', 'Tops', '#f4f4f4');
const black = it('jeans', 'Bottoms', '#151515');
const orange = it('jacket', 'Layers', '#e8731c');
const blue = it('kicks', 'Shoes', '#1c6fe8', { kind: 'sneakers' });
const red = it('cap', 'Accessories', '#d62828');

// 2 neutrals + orange + its complement (blue)
assert.ok(scoreOutfit([white, black, orange, blue], 'formula').score > 0);
assert.equal(scoreOutfit([white, black, orange, red], 'formula'), null, 'orange+red are not complements');
assert.equal(scoreOutfit([white, black, orange, blue], 'classic'), null, 'classic allows one accent max');
assert.ok(scoreOutfit([white, black, blue], 'street') != null);

// proportions
const wide = it('wide', 'Bottoms', '#151515', { fit: 2 }), skinny = it('skinny', 'Bottoms', '#151515', { fit: 0 });
const chunky = it('chunky', 'Shoes', '#eeeeee', { fit: 2, kind: 'sneakers' }), sleek = it('sleek', 'Shoes', '#111111', { fit: 0, kind: 'loafers' });
const boxy = it('boxy', 'Tops', '#f4f4f4', { fit: 2 }), slimJacket = it('sj', 'Layers', '#222222', { fit: 0 });
assert.ok(scoreOutfit([white, wide, sleek], 'classic') && scoreOutfit([white, wide, sleek], 'classic').score < scoreOutfit([white, wide, chunky], 'classic').score, 'wide pants + sleek shoes is allowed but scores below chunky (rule softened 2026-11-18: loafers with wide trousers)');
assert.ok(scoreOutfit([white, wide, chunky], 'classic').score > scoreOutfit([white, skinny, chunky], 'classic').score, 'chunky shoes belong with wide pants');
assert.ok(scoreOutfit([boxy, skinny, sleek, slimJacket], 'classic'), 'a fitted jacket over a baggy tee is allowed (rule removed at your request)');
assert.match(proportion([boxy, skinny, sleek]).note, /Volume up top|Slim line/);

// color wheel
assert.equal(hslToHex(0, 1, 0.5), '#ff0000');
assert.deepEqual(harmony(30, 1, 0.5, 'complementary').map(c => c.h), [30, 210]);
assert.ok(generate([white, black, orange, blue], 'palette', { palette: [30, 210] }).length, 'palette mode finds orange + blue');

assert.ok(generate([white, wide, sleek], 'classic').length && !generate([white, wide, sleek], 'classic').blocked, 'sleek shoes with wide pants is a nudge now, not a deal-breaker (2026-11-18)');

assert.equal(generate([white, wide, sleek], 'formula').blocked, undefined, 'color failure is not blamed on proportions');

const closet = [white, black, orange, blue, red];
assert.deepEqual(generate([white, black], 'classic'), [], 'no shoes, no outfits');
const ideas = generate(closet, 'formula', { anchor: orange });
assert.ok(ideas.length && ideas.every(o => o.items.includes(orange)));
// wardrobe gaps
assert.equal(gaps([white, black])[0].ghost.cat, 'Shoes', 'no shoes → shoes are the #1 gap');
const g = gaps(closet);
assert.ok(g.length && g.every(x => x.examples.every(o => o.items.includes(x.ghost))), 'examples include the ghost');
assert.ok(!g.some(x => x.ghost.cat === 'Tops' && x.ghost.fit === 1 && /white/.test(x.ghost.name)), 'never suggests what you own');
assert.ok(tryPiece([white, black], { id: 'w', cat: 'Shoes', color: '#eeeeee', name: 'White sneakers' }).count > 0, 'wishlist piece gets a fit count');
assert.ok(!gaps([white, wide, chunky]).some(x => x.ghost.cat === 'Bottoms' && x.ghost.fit !== 2), 'only wide pants owned → only wide pants suggested');
assert.ok(gaps(closet).every(x => !/cyan|lime|magenta|yellow|pink/.test(x.ghost.name)), 'no neon suggestions');
assert.equal(colorName('#6d2232'), 'burgundy'); assert.equal(colorName('#5a3a33'), 'brown'); assert.equal(colorName('#9a4a2a'), 'rust'); assert.equal(colorName('#b08a5a'), 'camel');

// hats + accessories make it into fits
const hat = it('cap', 'Accessories', '#151515', { kind: 'baseball cap' }), chain = it('chain', 'Accessories', '#c0c0c0', { kind: 'chain necklace' });
assert.ok(isHat(hat) && !isHat(chain));
const withAcc = generate([white, black, chunky, hat, chain], 'street', { n: 99 });
assert.ok(withAcc.some(o => o.items.includes(hat) && o.items.includes(chain)), 'a fit can carry a hat AND a chain');
assert.ok(withAcc[0].items.some(p => p.cat === 'Accessories'), 'the top-ranked fit is accessorized');

// builder: swapping shoes ranks what works first, rule-breakers last
const swaps = rankSwaps([white, wide, chunky, sleek], [white, wide, chunky], 'Shoes');
assert.equal(swaps[0].item, chunky); assert.ok(swaps.at(-1).item === sleek && swaps.at(-1).score < swaps[0].score, 'sleek shoes under wide pants rank below chunky (a nudge since 2026-11-18)');
assert.ok(bestMode([white, wide, sleek]).score < bestMode([white, wide, chunky]).score);

// inspo: palette from pixels, then fits in those colors (all-neutral inspo works too)
const pal = extractPalette([...Array(60).fill([200, 30, 30]), ...Array(40).fill([20, 20, 20])]);
assert.deepEqual(pal.map(c => c.hex), ['#c81e1e', '#141414']); assert.equal(pal[0].share, 0.6);
const greyFit = generate([white, black, chunky, orange], 'inspo', { inspo: ['#151515', '#f2f2f2', '#e9e9e9'], n: 99 });
assert.ok(greyFit.length && greyFit.every(o => !o.items.includes(orange)), 'black/white inspo → no orange jacket');

// variety: ideas spread across your pieces instead of one star item in every fit
const many = [...['#151515', '#f4f4f4', '#8c8c8c'].map((c, i) => it('t' + i, 'Tops', c)), ...['#151515', '#2b2b2b', '#5b5f3a', '#d8c3a0'].map((c, i) => it('b' + i, 'Bottoms', c)), chunky, it('s2', 'Shoes', '#151515', { kind: 'sneakers' })];
assert.ok(new Set(generate(many, 'classic', { n: 6 }).map(o => o.items.find(p => p.cat === 'Bottoms').id)).size >= 3, 'top 6 ideas use at least 3 different pants');

// accessories rotate: with one cap and one chain, neither shows up in more than 3 of 12 ideas
{ const ts = ['#151515', '#f4f4f4', '#8c8c8c', '#2b2b2b'].map((c, i) => it('t' + i, 'Tops', c)), bs = ['#151515', '#2b2b2b', '#d8c3a0', '#5b5f3a'].map((c, i) => it('b' + i, 'Bottoms', c));
  const fits = generate([...ts, ...bs, chunky, it('s2', 'Shoes', '#151515', { kind: 'sneakers' }), hat, chain], 'classic', { n: 12, tries: 3000 });
  assert.ok(fits.filter(o => o.items.includes(hat)).length <= 3 && fits.filter(o => o.items.includes(chain)).length <= 3, 'accessories capped per feed'); }

// flat-lay: every combination of slots fits the card and nothing overlaps
for (let mask = 0; mask < 8; mask++) {
  const slots = ['Tops', 'Bottoms', 'Shoes', ...['Layers', 'Hat', 'Accessory'].filter((_, i) => mask >> i & 1)], L = flatLayout(slots), bx = Object.values(L);
  assert.deepEqual(Object.keys(L).sort(), slots.sort());
  assert.ok(bx.every(([x, y, w, h]) => x >= 0 && y >= 0 && x + w <= 100 && y + h <= 100), 'inside the card');
  for (const a of bx) for (const b of bx) if (a !== b) assert.ok(a[0] + a[2] <= b[0] || b[0] + b[2] <= a[0] || a[1] + a[3] <= b[1] || b[1] + b[3] <= a[1], `overlap in ${slots}`);
  assert.ok(L.Hat ? L.Hat[2] < L.Tops[2] * 0.7 : true, 'a cap is smaller than a tee');
}

// shop the look: nearest color in the same slot, nothing when too far
{ const navy = it('n', 'Bottoms', '#1c2541', { fit: 2 }), khaki = it('k', 'Bottoms', '#c8b18b', { fit: 1 });
  assert.equal(closestOwned([navy, khaki, white], { cat: 'Bottoms', color: '#202a48', fit: 2 }), navy);
  assert.equal(closestOwned([navy, khaki], { cat: 'Bottoms', color: '#d62828' }), null, 'red pants: you have nothing close');
  assert.equal(closestOwned([hat, chain], { cat: 'Accessories', kind: 'baseball cap', color: '#101010' }), hat, 'a cap only matches caps'); }

// packing: 5 days from a small closet uses few pieces, tops rotate, every day has a complete fit
{ const ts = ['#151515', '#f4f4f4', '#8c8c8c', '#2b2b2b', '#d8c3a0'].map((c, i) => it('pt' + i, 'Tops', c)), bs = ['#151515', '#5b5f3a', '#1c2541'].map((c, i) => it('pb' + i, 'Bottoms', c));
  const all = [...ts, ...bs, chunky, it('ps', 'Shoes', '#151515', { kind: 'sneakers' })];
  const { fits, pieces } = packTrip(all, 5, { rand: (() => { let s = 7; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32; })() });
  assert.equal(fits.length, 5); assert.ok(fits.every(o => ['Tops', 'Bottoms', 'Shoes'].every(c => o.items.some(p => p.cat === c))));
  assert.ok(pieces.length <= 9, `packed ${pieces.length} pieces`); assert.ok(new Set(fits.map(o => o.items.find(p => p.cat === 'Tops').id)).size >= 3, 'tops rotate');
  assert.equal(packTrip([white, black, blue], 4).fits.length, 4, 'one possible fit still covers 4 days'); }

// print colors: a red cap picks up the red in a black graphic tee — boosts the fit, names it, and doesn't count as an extra loud color
{ const tee = it('gt', 'Tops', '#151515', { patterned: true, accents: ['#c8202a', '#f2f2f2'] }), redCap = it('rc', 'Accessories', '#c4232c', { kind: 'baseball cap' }), greenCap = it('gc', 'Accessories', '#2e8b3a', { kind: 'baseball cap' });
  assert.equal(echoes([tee, black, chunky, redCap]).length, 1); assert.equal(echoes([tee, black, chunky, greenCap]).length, 0);
  assert.equal(echoes([it('wt', 'Tops', '#121111', { accents: ['#3f3736'] }), black, chunky, it('dk', 'Accessories', '#3a3a33', { kind: 'baseball cap' })]).length, 0, 'grey wash on a black tee is not a print color');
  assert.equal(echoes([it('hd', 'Tops', '#0e0b0c', { accents: ['#42302b', '#c59c7b'] }), black, chunky, it('as', 'Accessories', '#294c36', { kind: 'baseball cap' })]).length, 0, 'dark brown print ≠ forest green cap');
  const r = scoreOutfit([tee, black, chunky, redCap], 'street'), g = scoreOutfit([tee, black, chunky, greenCap], 'street');
  assert.ok(r.score > g.score && /picks up the red/.test(r.note), r.note);
  const blueTee = it('bt', 'Tops', '#1c6fe8', { accents: ['#e8731c'] }), orangeCap = it('oc', 'Accessories', '#e2701f', { kind: 'baseball cap' });
  assert.ok(scoreOutfit([blueTee, black, chunky, orangeCap], 'classic'), 'classic allows it: the cap belongs to the tee\'s palette');
  assert.deepEqual(accentsOf([{ hex: '#151515', share: 0.8 }, { hex: '#1e1e1e', share: 0.1 }, { hex: '#c8202a', share: 0.06 }, { hex: '#c42530', share: 0.03 }], '#151515'), ['#c8202a'], 'shading and near-duplicates dropped'); }

const t0 = performance.now(); gaps([...closet, ...closet.map(i => ({ ...i, id: i.id + 2 })), ...closet.map(i => ({ ...i, id: i.id + 3 }))]);
console.log(`gaps on 15 items: ${Math.round(performance.now() - t0)}ms`);
// streaks + badges
const L = days => days.map((day, i) => ({ day, key: 'o' + i, ids: [], mode: 'classic' }));
assert.equal(prevDay('2026-03-01'), '2026-02-28');
assert.deepEqual([streaks(L(['2026-11-06', '2026-11-07', '2026-11-08']), '2026-11-08').cur, streaks(L(['2026-11-06', '2026-11-07']), '2026-11-08').cur], [3, 2], 'streak alive until today ends');
assert.equal(streaks(L(['2026-11-05', '2026-11-06']), '2026-11-08').cur, 0, 'missed a day breaks it');
assert.equal(streaks(L(['2026-10-01', '2026-10-02', '2026-10-03', '2026-11-08']), '2026-11-08').best, 3);
const bs = badges({ items: closet, log: L(['2026-11-06', '2026-11-07', '2026-11-08']), saved: [] }, '2026-11-08');
assert.deepEqual(bs.filter(b => b.done).map(b => b.id), ['first', 'streak3'], 'first fit + 3-day streak');

// cutout: 20x10 canvas — tee (8x8 solid), shoe pair (two 3x3), haze (alpha 60), ruler strip (1x10)
{
  const w = 20, h = 10, d = new Uint8ClampedArray(w * h * 4), set = (x, y, a) => { d[(y * w + x) * 4 + 3] = a; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) set(x, y, 60);          // haze everywhere
  for (let y = 1; y < 9; y++) for (let x = 1; x < 9; x++) set(x, y, 200);         // the piece (semi-solid)
  for (let y = 0; y < h; y++) set(19, y, 255);                                    // ruler: 10px blob, 1/6 of the piece
  const kept = cleanAlpha(d, w, h), a = (x, y) => d[(y * w + x) * 4 + 3];
  assert.equal(a(4, 4), 255); assert.equal(a(0, 0), 0); assert.equal(a(19, 5), 0); // piece solid, haze + ruler gone
  assert.equal(kept, 60 / 200, 'round trim takes the 4 corner pixels, not a square chunk');
  assert.ok(a(1, 4) > 0 && a(1, 4) < 255, 'edges are feathered');
  const shoes = () => { const e = new Uint8ClampedArray(w * h * 4); for (let y = 2; y < 5; y++) for (let x = 2; x < 5; x++) { e[(y * w + x) * 4 + 3] = 255; e[(y * w + x + 10) * 4 + 3] = 255; } return e; };
  assert.equal(cleanAlpha(shoes(), w, h), 18 / 200, 'both shoes of a pair survive');
  assert.equal(cleanAlpha(shoes(), w, h, { pieces: 1 }), 9 / 200, 'a tee photo keeps one piece, not the bag beside it');
}
{ // v5.94: a furry outline (the model unsure on a black jacket) comes out smooth; the piece keeps its size
  const w = 300, h = 300, d = new Uint8ClampedArray(w * h * 4); let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let y = 50; y < 250; y++) for (let x = 50; x < 250; x++) d[(y * w + x) * 4 + 3] = 255;
  for (let k = 0; k < 400; k++) { const t = 50 + Math.floor(rnd() * 200), bump = rnd() < 0.5, o = 1 + Math.floor(rnd() * 2); for (let j = 0; j < o; j++) { const x = bump ? 49 - j : 50 + j; d[(t * w + x) * 4 + 3] = bump ? 255 : 0; } }
  const edgeN = () => { let e = 0; for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const p = y * w + x; if (d[p * 4 + 3] >= 128 && [p - 1, p + 1, p - w, p + w].some(q => d[q * 4 + 3] < 128)) e++; } return e; };
  const before = edgeN(), kept = cleanAlpha(d, w, h, { pieces: 1, trim: 0 }), after = edgeN();
  assert.ok(after < before * 0.9, `furry edge smoothed (${before} → ${after} edge pixels)`); assert.ok(Math.abs(kept - 40000 / 90000) < 0.01, 'piece keeps its size');
}
{ // v5.87 trim: the piece's box ignores a stray haze speck; the border is 3% of the piece, so tiles show pieces equally big
  const w = 100, h = 100, d = new Uint8ClampedArray(w * h * 4); for (let y = 30; y < 70; y++) for (let x = 20; x < 60; x++) d[(y * w + x) * 4 + 3] = 255; d[(2 * w + 97) * 4 + 3] = 255;
  assert.deepEqual(tightBox(d, w, h), { x0: 20, y0: 30, x1: 59, y1: 69 }, 'speck ignored'); assert.equal(padFor(400, 200), 12); assert.equal(padFor(100, 50), 6);
}
{ // hole fill: a light logo the model read as table gets filled; a chain's open links don't
  const w = 40, h = 40, mk = () => { const d = new Uint8ClampedArray(w * h * 4); for (let y = 5; y < 35; y++) for (let x = 5; x < 35; x++) if (!(x >= 18 && x < 22 && y >= 18 && y < 22)) d[(y * w + x) * 4 + 3] = 255; return d; };
  const logo = () => { const d = mk(); for (let y = 18; y < 22; y++) for (let x = 18; x < 22; x++) d.fill(230, (y * w + x) * 4, (y * w + x) * 4 + 3); return d; };
  const d = logo(); cleanAlpha(d, w, h, { trim: 0 }); assert.equal(d[(20 * w + 20) * 4 + 3], 255, 'hole filled');
  const gap = mk(); cleanAlpha(gap, w, h, { trim: 0 }); assert.equal(gap[(20 * w + 20) * 4 + 3], 0, 'a hole the table color (gap under an arm) stays clear');
  const c = mk(); cleanAlpha(c, w, h, { trim: 0, fill: false }); assert.equal(c[(20 * w + 20) * 4 + 3], 0, 'fill off for chains');
}
{ // 30x20 (trim radius 1): a ruler glued to the piece gets trimmed; a thin chain is left alone
  const w = 30, h = 20, mk = () => new Uint8ClampedArray(w * h * 4), on = (d, x, y) => { d[(y * w + x) * 4 + 3] = 255; };
  const d = mk();
  for (let y = 2; y < 14; y++) for (let x = 2; x < 14; x++) on(d, x, y);         // 12x12 piece
  for (let y = 0; y < h; y++) { on(d, 14, y); on(d, 15, y); }                     // 2px ruler touching its right edge
  cleanAlpha(d, w, h); const a = (x, y) => d[(y * w + x) * 4 + 3];
  assert.equal(a(7, 7) + a(7, 2) + a(13, 7), 510 + a(7, 2), 'piece intact');
  assert.ok(a(7, 2) > 0 && a(2, 2) < 255, 'edge kept, corner softened');
  assert.equal(a(14, 0) + a(15, 19) + a(14, 17), 0, 'ruler sticking out past the piece is trimmed');
  const c = mk();
  for (let x = 2; x < 28; x++) { on(c, x, 5); on(c, x, 6); }                      // chain: 2px thick everywhere
  assert.equal(cleanAlpha(c, w, h), 52 / 600, 'thin piece not eaten by the trim');
}
console.log('match.js ok');

// swatches name themselves; teal-ish green jacket reads green; multi-vibe counts
{
  const m = await import('./match.js');
  for (const [n, h] of Object.entries(m.SWATCHES)) assert.equal(m.colorName(h), n, `swatch ${n}`);
  assert.equal(m.colorName('#3e7a6c'), 'green');
  assert.equal(m.FITS.Tops[2], 'Oversized');
}
console.log('colors ok');
{
  const m = await import('./match.js');
  assert.equal(m.colorName('#2a2929'), 'black', 'washed black tee');
  assert.equal(m.colorName('#2d2d2c'), 'black');
  assert.equal(m.colorName('#7d7b78'), 'grey');
  const cap = { id: 'c', cat: 'Accessories', name: 'Vuja De cap', kind: 'baseball cap', color: '#5b3e2a' };
  assert.equal(m.closestOwned([cap], { cat: 'Accessories', kind: 'beanie', name: 'Grey beanie', color: '#808080' }), null, 'brown cap is not a grey beanie');
}
console.log('qa2 ok');
{
  const m = await import('./match.js');
  // green jacket with a brown collar: the collar is an accent, the dark-green shadow is not
  assert.deepEqual(m.accentsOf([{ hex: '#0f3d2e', share: 0.2 }, { hex: '#4a3a30', share: 0.06 }], '#3e7a6c'), ['#4a3a30']);
  const it = (id, cat, color, x = {}) => ({ id, cat, color, name: id, ...x });
  const crop = m.proportion([it('t', 'Tops', '#f4f4f4', { fit: 3 }), it('b', 'Bottoms', '#222', { fit: 2 }), it('s', 'Shoes', '#eee', { fit: 2 })]);
  assert.ok(crop.score > 0 && !crop.veto, 'cropped top + wide pants works');
  assert.equal(m.FITS.Tops[3], 'Cropped');
}
console.log('fit+accents ok');
{
  const m = await import('./match.js');
  const cap = { id: 'c', cat: 'Accessories', name: 'Vuja De cap', kind: 'baseball cap', color: '#51342a' };
  assert.equal(m.closestOwned([cap], { cat: 'Accessories', kind: 'beanie', color: '#402d2d' }), null, 'brown cap is not a black beanie');
}
console.log('shop ok');
{
  const m = await import('./match.js'), S = await import('./style.js');
  const it = (id, cat, color, x = {}) => ({ id, cat, color, name: id, ...x });
  // every combo word maps to real app color names
  const real = new Set(Object.keys(m.SWATCHES).concat('lime', 'magenta'));
  for (const c of S.COMBOS) for (const w of c.split(':')[0].split('+')) for (const n of (S.ALIAS[w.trim()] ?? w.trim()).split('|')) assert.ok(real.has(n), `combo word "${w}" in "${c}"`);
  for (const t of [S.JEANS, S.TROUSERS]) for (const [k, [, ws]] of Object.entries(t)) { assert.ok(real.has(k), k); for (const w of ws.split('+')) assert.ok(S.ALIAS[w.trim()], `pairing word ${w}`); }
  const forest = it('f', 'Tops', m.SWATCHES.forest), cream = it('c', 'Bottoms', m.SWATCHES.cream, { kind: 'trousers' }), wshoe = it('s', 'Shoes', m.SWATCHES.white, { kind: 'sneakers' });
  assert.match(m.combo([forest, cream, wshoe]).label, /grounded/);
  const r = m.scoreOutfit([forest, cream, wshoe], 'combos');
  assert.ok(r && /Forest \+ cream/.test(r.note), 'combos mode + vibe note');
  assert.equal(m.scoreOutfit([forest, it('p', 'Bottoms', m.SWATCHES.pink), wshoe], 'combos'), null, 'forest + pink is not in the book');
  // all black = monochrome combo, shoes ignored
  assert.match(m.combo([it('t', 'Tops', '#151515'), it('b', 'Bottoms', '#1b1a19'), wshoe]).label, /confident/);
  // dark wash jeans + burgundy tee is a listed pairing
  const dark = it('j', 'Bottoms', '#2c3d5a', { kind: 'jeans' }); // real dark wash, reads navy
  assert.ok(m.style([it('t', 'Tops', m.SWATCHES.burgundy), dark, wshoe]).some(([, n]) => /Dark wash jeans with burgundy/.test(n)));
  // double denim: one wash apart is marked down, far apart is fine
  const mid = it('mj', 'Layers', m.SWATCHES.denim, { kind: 'denim jacket' }), light = it('lj', 'Layers', '#a9c4dd', { kind: 'denim jacket' });
  const tee = it('t', 'Tops', m.SWATCHES.white);
  assert.ok(m.style([tee, mid, dark, wshoe]).some(([s]) => s < 0), 'mid jacket + dark jeans = near miss');
  assert.ok(m.style([tee, light, dark, wshoe]).some(([s, n]) => s > 0 && /far apart/.test(n)), 'light jacket + dark jeans works');
  // builder hints
  assert.equal(m.fixTip([it('t', 'Tops', '#7d7b78'), it('b', 'Bottoms', m.SWATCHES.navy), it('s', 'Shoes', '#f6f5f1'), it('c', 'Accessories', '#151515')]), null, 'finished fit, no tip');
  assert.match(m.fixTip([it('t', 'Tops', '#7d7b78'), it('b', 'Bottoms', m.SWATCHES.navy), it('s', 'Shoes', '#f6f5f1')]), /Plain/);
  assert.match(m.combo([it('t', 'Tops', '#151515'), it('b', 'Bottoms', '#7d7b78'), it('s', 'Shoes', '#151515')]).label, /stoic/, 'grey reads as grey, not taupe');
  assert.equal(m.combo([it('t', 'Tops', m.SWATCHES.orange), it('b', 'Bottoms', '#7d7b78'), it('s', 'Shoes', m.SWATCHES.forest)]), null, 'combo must explain the orange top');
  assert.match(m.fixTip([it('t', 'Tops', m.SWATCHES.red), it('b', 'Bottoms', m.SWATCHES.yellow), it('s', 'Shoes', m.SWATCHES.blue)]), /Busy|let one lead/);
}
console.log('style notes ok');
{
  const m = await import('./match.js'), c = await import('./cutout.js');
  const it = (id, cat, color, x = {}) => ({ id, cat, color, name: id, ...x });
  const tee = it('tee', 'Tops', '#f6f5f1', { kind: 't-shirt' }), hood = it('hood', 'Tops', '#151515', { kind: 'hoodie' });
  const zip = it('zip', 'Layers', '#7d7b78', { kind: 'hoodie' }), jkt = it('jkt', 'Layers', '#151515', { kind: 'jacket' });
  const pants = it('pants', 'Bottoms', '#151515', { kind: 'cargo pants' }), kicks = it('kicks', 'Shoes', '#f6f5f1', { kind: 'sneakers' });
  // layering ladder: no hoodie over a hoodie, no tee-weight layer over a jacket-weight top
  assert.ok(m.proportion([hood, zip, pants, kicks]).veto, 'two hoodies stacked');
  assert.ok(!m.proportion([tee, zip, pants, kicks]).veto, 'zip hoodie over a tee is fine');
  assert.ok(!m.proportion([hood, jkt, pants, kicks]).veto, 'jacket over a hoodie is fine');
  assert.ok(m.proportion([it('dj', 'Tops', '#4d6a8c', { kind: 'denim jacket' }), zip, pants, kicks]).veto, 'hoodie over a jacket');
  // dressy + sporty is allowed now (button-up with track pants)
  assert.ok(m.bestMode([it('b', 'Tops', '#f6f5f1', { vibe: 'formal' }), it('t', 'Bottoms', '#151515', { vibe: 'athletic' }), kicks]).score != null);
  // half-built outfits rank: baggy pants alone put chunky shoes above sleek ones
  const baggy = it('baggy', 'Bottoms', '#151515', { fit: 2 }), chunky = it('chunky', 'Shoes', '#f6f5f1', { fit: 2, kind: 'sneakers' }), sleek = it('sleek', 'Shoes', '#151515', { fit: 0, kind: 'loafers' });
  const r = m.rankSwaps([baggy, chunky, sleek], [baggy], 'Shoes');
  assert.equal(r[0].item.id, 'chunky'); assert.ok(r[0].score != null, 'chunky shoes score with baggy pants'); assert.ok(r.find(x => x.item.id === 'sleek').score < r[0].score, 'sleek shoes with baggy pants rank below chunky');
  // see what you can make: every look has the piece, varied
  const closet = [tee, hood, it('t2', 'Tops', '#7d7b78', { kind: 't-shirt' }), pants, it('p2', 'Bottoms', '#1e2a45', { kind: 'jeans' }), kicks, it('k2', 'Shoes', '#151515', { kind: 'boots' })];
  const made = m.madeWith(closet, pants);
  assert.ok(made.length >= 2 && made.every(o => o.items.includes(pants)), 'madeWith keeps the anchor');
  // v6.15: around one piece, the first looks are new mixes of kinds and more than one style
  const wide = [...closet, it('t3', 'Tops', '#6b8e23', { kind: 'polo shirt' }), it('t4', 'Tops', '#f6f5f1', { kind: 'button-up shirt' }), it('p3', 'Bottoms', '#c8b48a', { kind: 'chinos' }), it('p4', 'Bottoms', '#556b2f', { kind: 'cargo pants' }), it('k3', 'Shoes', '#7a4a2a', { kind: 'loafers' })];
  const mw = m.madeWith(wide, pants, 6), sig = o => o.items.filter(p => p !== pants && p.cat !== 'Accessories').map(p => `${p.cat}:${p.kind}`).sort().join();
  assert.ok(mw.length >= 4 && mw.every(o => o.items.includes(pants)), 'madeWith finds several looks around the piece');
  assert.equal(new Set(mw.slice(0, 4).map(sig)).size, Math.min(4, mw.length), 'the first looks are all different kind mixes');
  assert.ok(new Set(mw.map(o => o.mode)).size >= 2, 'more than one style shows up');
  // weather: hot drops hoodies, cold drops shorts
  assert.ok(!m.forWeather(closet, 30).includes(hood)); assert.ok(m.forWeather([...closet, it('sh', 'Bottoms', '#151515', { kind: 'shorts' })], 5).every(p => p.kind !== 'shorts'));
  assert.ok(m.today(closet, { n: 5 }).length >= 2, 'today makes picks');
  { const keys = r => m.today(closet, { n: 5, rand: m.seeded(r) }).map(o => o.key).join(';'); // v5.70: same seed, same picks (Today holds still till Shuffle)
    assert.equal(keys(42), keys(42), 'seeded picks repeat'); const ids = closet.filter(p => p.cat === 'Bottoms').map(p => p.id);
    const fresh = new Set(ids.slice(-1)), hits = f => m.today(closet, { n: 5, rand: m.seeded(7), fresh: f }).filter(o => o.items.some(p => fresh.has(p.id))).length;
    assert.ok(hits(fresh) >= hits(null), 'pieces you haven\'t worn in weeks get a nudge'); }
  // background by color: grey mat with a white tee in the middle → mat gone, tee kept
  const w = 40, h = 40, d = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, inTee = x > 10 && x < 30 && y > 10 && y < 30, v = inTee ? 240 : 150 + (x % 3); d.set([v, v, v, 255], i); }
  c.floodOut(d, w, h, c.edge(w, h));
  assert.equal(d[(20 * w + 20) * 4 + 3], 255, 'tee stays'); assert.equal(d[3], 0, 'mat goes'); assert.equal(d[(5 * w + 35) * 4 + 3], 0);
}
{
  const c = await import('./cutout.js'), w = 40, h = 40, d = new Uint8ClampedArray(w * h * 4);
  // white 1px frame (old padding, ~5% of a real photo), grey mat, white tee: the frame alone would stop the fill
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const fr = x < 1 || y < 1 || x > 38 || y > 38, tee = x > 10 && x < 30 && y > 10 && y < 30, v = fr || tee ? 250 : 150; d.set([v, v, v, 255], (y * w + x) * 4); }
  c.keyOut(d, w, h);
  assert.equal(d[(20 * w + 20) * 4 + 3], 255, 'tee stays'); assert.equal(d[(5 * w + 5) * 4 + 3], 0, 'mat inside the frame goes');
}
console.log('redesign ok');
{
  const m = await import('./match.js');
  const it = (id, cat, color, x = {}) => ({ id, cat, color, name: id, ...x });
  const t1 = it('t1', 'Tops', '#151515'), t2 = it('t2', 'Tops', '#7d7b78'), b = it('b', 'Bottoms', '#151515'), s = it('s', 'Shoes', '#f6f5f1', { kind: 'sneakers' });
  const base = m.scoreOutfit([t1, b, s], 'classic').score;
  m.setTaste({ liked: [['t1', 'b', 's']] });
  assert.ok(m.scoreOutfit([t1, b, s], 'classic').score > base, 'a favorite pairing scores higher');
  m.setTaste({ nope: [['t1', 'b', 's']] });
  assert.equal(m.scoreOutfit([t1, b, s], 'classic'), null, '"not for me" never comes back');
  assert.ok(m.scoreOutfit([t2, b, s], 'classic').score < m.scoreOutfit([t2, it('b2', 'Bottoms', '#151515'), s], 'classic').score + 0.01, 'disliked pair (b+s) weighs on other looks too');
  m.setTaste();
  assert.equal(m.knownFit({ cat: 'Shoes', name: 'Air Force 1 white' }), 1); assert.equal(m.knownFit({ cat: 'Shoes', name: 'Yeezy 500' }), 2);
  assert.equal(m.knownFit({ cat: 'Shoes', name: 'Black loafers' }), 0); assert.equal(m.knownFit({ cat: 'Tops', name: 'Dunk tee' }), null);
  const picks = m.today([t1, t2, b, s], { skip: ['t1'], n: 5 });
  assert.ok(picks.length && picks.every(o => !o.items.includes(t1)), "yesterday's top rests");
}
console.log('v2 ok');
{
  const c = await import('./cutout.js');
  // draw a tee: wide shoulders/sleeves band on top, narrower body below
  const W = 60, H = 60, img = () => new Uint8ClampedArray(W * H * 4), set = (d, x, y) => { d[(y * W + x) * 4 + 3] = 255; };
  const tee = (d, tf) => { for (let y = 10; y < 50; y++) for (let x = 2; x < 58; x++) { const sleeve = y < 22, body = x >= 18 && x < 42; if (sleeve || body) { const [X, Y] = tf(x, y); set(d, X, Y); } } };
  const up = img(); tee(up, (x, y) => [x, y]); assert.equal(c.orient(up, W, H, 'Tops'), 0, 'upright tee stays');
  const left = img(); tee(left, (x, y) => [y, W - 1 - x]); assert.equal(c.orient(left, W, H, 'Tops'), 1, 'shoulders on the left → turn clockwise');
  const right = img(); tee(right, (x, y) => [W - 1 - y, x]); assert.equal(c.orient(right, W, H, 'Tops'), 3);
  // pants: solid waist band, two legs with a gap
  const pants = (d, tf) => { for (let y = 2; y < 58; y++) for (let x = 15; x < 45; x++) { const waist = y < 18, leg = x < 27 || x >= 33; if (waist || leg) { const [X, Y] = tf(x, y); set(d, X, Y); } } };
  const pu = img(); pants(pu, (x, y) => [x, y]); assert.equal(c.orient(pu, W, H, 'Bottoms'), 0, 'upright pants stay');
  const pl = img(); pants(pl, (x, y) => [y, W - 1 - x]); assert.equal(c.orient(pl, W, H, 'Bottoms'), 1, 'waist on the left → turn clockwise');
}
console.log('orient ok');
{
  const m = await import('./match.js');
  const it = (id, cat, color, x = {}) => ({ id, cat, color, name: id, ...x });
  const shirt = it('shirt', 'Tops', '#f6f5f1', { kind: 'button-up shirt' }), trousers = it('tr', 'Bottoms', '#1b1a19', { kind: 'trousers' });
  const loafers = it('lf', 'Shoes', '#1b1a19', { kind: 'loafers', fit: 0 }), runners = it('rn', 'Shoes', '#f6f5f1', { kind: 'sneakers', name: 'foam runner', fit: 2 });
  const blazer = it('bz', 'Layers', '#1e2a45', { kind: 'blazer' }), hoodie = it('hd', 'Layers', '#7d7b78', { kind: 'hoodie' });
  // dress shirt pulls dress shoes and a sharp layer first
  const shoes = m.rankSwaps([shirt, trousers, loafers, runners], [shirt, trousers], 'Shoes');
  assert.equal(shoes[0].item.id, 'lf', 'dress shirt + trousers → loafers first');
  const layers = m.rankSwaps([shirt, trousers, loafers, blazer, hoodie], [shirt, trousers, loafers], 'Layers');
  assert.equal(layers[0].item.id, 'bz', 'dress shirt → blazer before hoodie');
  // one sporty piece is tension (+), many on both sides clash (−)
  const track = it('tp', 'Bottoms', '#1b1a19', { kind: 'sweatpants', name: 'track pants' });
  assert.ok(m.style([shirt, track, loafers]).some(([s, n]) => s > 0 && /One (dressy|sporty)/.test(n)));
  assert.ok(m.style([shirt, blazer, track, runners]).some(([s]) => s < 0), 'two dressy + two sporty fight');
  // materials, prints, palette
  assert.ok(m.style([{ ...shirt, material: 'linen' }, { ...trousers, material: 'wool' }, loafers]).some(([, n]) => /texture/.test(n)));
  assert.ok(!m.style([{ ...shirt, patterned: true }, { ...trousers, patterned: true }, loafers]).some(([s, n]) => s < 0 && /pattern|print/.test(n)), 'graphics together are fine (changed 2026-11-18 at your request)');
  assert.ok(m.style([{ ...shirt, pattern: 'allover' }, { ...trousers, pattern: 'allover' }, loafers]).some(([s, n]) => s < 0 && /loud patterns/.test(n)), 'two loud all-over patterns get marked down');
  m.setTaste({ avoid: ['white'] }); assert.ok(m.style([shirt, trousers, loafers]).some(([s, n]) => s < 0 && /suit you/.test(n))); m.setTaste();
  // occasion: work prefers the dressy look
  assert.ok(m.occasionFit([shirt, trousers, loafers], 'work') > m.occasionFit([it('t', 'Tops', '#151515', { kind: 't-shirt' }), track, runners], 'work'));
  // rain drops suede
  assert.equal(m.forWeather([{ ...loafers, material: 'suede' }, runners], null, true).length, 1);
  // why: rows explain the total
  const e = m.explain([shirt, trousers, loafers]); assert.ok(e && e.rows.length >= 2 && e.rows.some(([l]) => /Color rule/.test(l)));
}
console.log('batch2 ok');
{
  const m = await import('./match.js');
  const it = (id, cat, color, x = {}) => ({ id, cat, color, name: id, ...x });
  const closet = [...Array(8)].map((_, i) => it('t' + i, 'Tops', ['#151515', '#7d7b78', '#f6f5f1', '#1e2a45'][i % 4], { kind: 't-shirt' }))
    .concat([...Array(4)].map((_, i) => it('b' + i, 'Bottoms', ['#151515', '#1e2a45', '#7d7b78', '#d8c7a6'][i], { kind: 'jeans' })), [...Array(3)].map((_, i) => it('s' + i, 'Shoes', ['#f6f5f1', '#151515', '#7d7b78'][i], { kind: 'sneakers' })));
  const picks = m.today(closet, { n: 6 }), count = cat => Math.max(...Object.values(picks.flatMap(o => o.items.filter(p => p.cat === cat)).reduce((t, p) => (t[p.id] = (t[p.id] ?? 0) + 1, t), {})));
  assert.equal(picks.length, 6, 'a full deck'); assert.equal(count('Tops'), 1, 'a new top on every card'); assert.ok(count('Bottoms') <= 2, 'pants at most twice');
}
console.log('variety ok');
{
  const m = await import('./match.js');
  const it = (id, cat, color, x = {}) => ({ id, cat, color, name: id, ...x });
  // olive cargos and cream pants were reading grey
  assert.equal(m.colorName('#736a53'), 'olive'); assert.equal(m.colorName('#b7b3a8'), 'beige'); assert.equal(m.colorName('#b1afaf'), 'light grey'); assert.equal(m.colorName('#73726e'), 'grey');
  for (const [n, h] of Object.entries(m.SWATCHES)) assert.equal(m.colorName(h), n, `swatch ${n} still names itself`);
  assert.equal(m.knownFit({ cat: 'Tops', name: 'Essentials cream tee', fit: 1 }), 2, 'Essentials tees run oversized');
  const tee = it('t', 'Tops', '#f6f5f1', { kind: 't-shirt' }), pants = it('p', 'Bottoms', '#151515', { kind: 'jeans' }), kicks = it('k', 'Shoes', '#151515', { kind: 'sneakers' });
  assert.ok(m.style([tee, pants, kicks, it('c', 'Accessories', '#c0c0c0', { kind: 'chain necklace' })]).some(([v, n]) => v > 0 && /Chain over/.test(n)));
  assert.ok(m.style([tee, pants, kicks, it('bt', 'Accessories', '#151515', { kind: 'belt' })]).some(([v, n]) => v > 0 && /Belt repeats the black/.test(n)));
  assert.ok(m.style([tee, it('sh', 'Bottoms', '#1e2a45', { kind: 'shorts' }), it('bo', 'Shoes', '#5b3e2a', { kind: 'boots' })]).some(([v]) => v < 0));
  m.setTaste({ hair: 'black' }); assert.ok(m.style([tee, pants, kicks]).some(([, n]) => /hair/.test(n)));
  m.setTaste({ likedColors: [['black', 'olive'], ['black', 'olive']] });
  const ol = it('o', 'Bottoms', '#5c5b33', { kind: 'cargo pants' }), bk = it('bt2', 'Tops', '#151515', { kind: 't-shirt' });
  const withLike = m.scoreOutfit([bk, ol, kicks], 'classic').score; m.setTaste(); assert.ok(withLike > m.scoreOutfit([bk, ol, kicks], 'classic').score, 'colors you keep choosing score higher');
}
{ const m = await import('./match.js');
  assert.equal(m.colorName('#37372c'), 'olive', 'dark olive trousers are not black'); assert.equal(m.colorName('#473833'), 'brown', 'dark brown trousers'); assert.equal(m.colorName('#322b28'), 'black', 'black hoodie in warm light'); assert.equal(m.colorName('#2d2620'), 'brown', 'dark brown stays brown');
  assert.equal(m.colorName('#2a2929'), 'black'); assert.equal(m.colorName('#1d2128'), 'black', 'black tee with a cool cast is not navy'); assert.equal(m.colorName('#1e2a45'), 'navy'); assert.equal(m.colorName('#13192f'), 'navy', 'very dark navy polo'); assert.equal(m.colorName('#151413'), 'black');
  assert.equal(m.FITS.Bottoms[3], 'Relaxed (loose straight)'); assert.equal(m.patternOf({ patterned: true }), 'graphic'); assert.equal(m.patternOf({ pattern: 'logo', patterned: false }), 'logo');
  const it = (id, cat, color, x = {}) => ({ id, cat, color, name: id, ...x });
  assert.ok(m.bestMode([it('t', 'Tops', '#151515', { pattern: 'logo' }), it('b', 'Bottoms', '#f6f5f1', { pattern: 'logo' }), it('s', 'Shoes', '#151515', { kind: 'sneakers' })]).score != null, 'black and white with small logos is not a clash'); }
{ const m = await import('./match.js'), it = (id, cat, color, x = {}) => ({ id, cat, color, name: id, ...x });
  assert.equal(m.FITS.Tops[4], 'Boxy'); assert.equal(m.FIT_ORDER.Tops[2], 5, 'relaxed sits between regular and oversized');
  const boxy = it('bx', 'Tops', '#f6f5f1', { fit: 4, kind: 't-shirt' }), wide = it('w', 'Bottoms', '#151515', { fit: 2, kind: 'jeans' }), chunky = it('c', 'Shoes', '#f6f5f1', { fit: 2, kind: 'sneakers' });
  assert.match(m.proportion([boxy, wide, chunky]).note, /oversized|chunky/i, 'boxy reads as a wide top');
  const closet = [boxy, it('t2', 'Tops', '#7d7b78', { kind: 't-shirt' }), wide, it('p2', 'Bottoms', '#1e2a45', { kind: 'jeans' }), chunky, it('k2', 'Shoes', '#151515', { kind: 'boots' })];
  const pos = m.possibilities(closet, [wide, chunky]); assert.ok(pos.length >= 1 && pos.every(o => o.items.includes(wide) && o.items.includes(chunky)), 'possibilities keep every picked piece');
  const liked = m.today(closet, { n: 3, like: [boxy, wide] }); assert.ok(liked.length, 'today with more-like-this'); }
{ const m = await import('./match.js'), it = (id, cat, color, x = {}) => ({ id, cat, color, name: id, vibe: 'casual', ...x });
  const tops = ['#f6f5f1', '#151515', '#7d7b78', '#c9c7c3', '#1e2a45', '#d8c7a6'].map((c, i) => it('t' + i, 'Tops', c, { kind: 't-shirt' }));
  const boots = it('chelsea', 'Shoes', '#151515', { kind: 'boots', name: 'Chelsea boots' }), closet = [...tops, it('b1', 'Bottoms', '#151515', { kind: 'jeans' }), it('b2', 'Bottoms', '#1e2a45', { kind: 'trousers' }), boots, it('s1', 'Shoes', '#f6f5f1', { kind: 'sneakers' }), it('s2', 'Shoes', '#7d7b78', { kind: 'sneakers' })];
  const count = () => { let n = 0; for (let k = 0; k < 20; k++) n += m.today(closet, { n: 5 }).filter(o => o.items.includes(boots)).length; return n; };
  const before = count(); boots.rate = -1; const after = count(); boots.rate = 1; const more = count();
  assert.ok(after <= 20 && after < before, `suggest less: boots in ${before} → ${after} of 100 cards`); assert.ok(more >= before, `suggest more: ${before} → ${more}`); }
{ const m = await import('./match.js'), it = (id, cat, color, x = {}) => ({ id, cat, color, name: id, vibe: 'casual', ...x });
  const pal = ['#1b1a19', '#7d7b78', '#5b3e2a', '#22402c', '#1e2a45', '#b2874e', '#d8c7a6', '#c9c7c3', '#f6f5f1', '#4d6a8c'];
  const closet = [...pal.map((c, i) => it('t' + i, 'Tops', c, { kind: 't-shirt' })), ...pal.slice(0, 5).map((c, i) => it('b' + i, 'Bottoms', c, { kind: 'jeans' })), ...pal.slice(0, 5).map((c, i) => it('s' + i, 'Shoes', c, { kind: 'sneakers' })),
    ...pal.slice(0, 7).map((c, i) => it('l' + i, 'Layers', c, { kind: 'jacket' }))];
  for (let r = 0; r < 5; r++) { const deck = m.today(closet, { t: 4, n: 12 }), c = {}; for (const o of deck) for (const p of o.items) if (p.cat === 'Layers') c[p.id] = (c[p.id] ?? 0) + 1;
    assert.ok(Math.max(...Object.values(c)) <= 2, `cold day, 7 layers: one jacket on ${Math.max(...Object.values(c))} of ${deck.length} looks`); } }
console.log('v3 rules ok');
{ const c = await import('./cutout.js'), w = 10, h = 10, d = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) d[(y * w + x) * 4 + 3] = x < 5 ? 255 : 0;
  c.smoothEdges(d, w, h, 1); assert.equal(d[(5 * w + 1) * 4 + 3], 255, 'inside stays solid'); assert.equal(d[(5 * w + 8) * 4 + 3], 0, 'outside stays clear');
  assert.ok(d[(5 * w + 4) * 4 + 3] < 255 && d[(5 * w + 5) * 4 + 3] > 0, 'the edge softens'); }
console.log('edges ok');

// A piece picked first can't "clash": an empty outfit has nothing to clash with (Work Jacket tagged athletic + formal, 2026-11-17)
{ const { rankSwaps: rs } = await import('./match.js');
  const odd = { id: 'wj', name: 'Work Jacket', cat: 'Layers', kind: 'jacket', color: '#c9b48f', fit: 1, vibe: ['athletic', 'formal'] };
  const r = rs([odd], [], 'Layers'); if (r[0].score == null) throw new Error('empty outfit marked a piece as clashing'); console.log('empty build ok'); }

// "Also works as" tags only add: a streetwear jacket that also works as formal/casual/athletic still fits Classic and Streetwear (2026-11-17)
{ const { scoreOutfit: so } = await import('./match.js');
  const wj = { id: 'wj2', name: 'Work Jacket', cat: 'Layers', kind: 'jacket', color: '#c9b48f', fit: 1, vibe: ['streetwear', 'formal', 'casual', 'athletic'] };
  const tee = { id: 't', name: 'White tee', cat: 'Tops', kind: 't-shirt', color: '#f2f2f0', fit: 1, vibe: 'casual' }, jeans = { id: 'j', name: 'Black jeans', cat: 'Bottoms', kind: 'jeans', color: '#1c1c1c', fit: 1, vibe: 'casual' }, sn = { id: 's', name: 'White sneakers', cat: 'Shoes', kind: 'sneakers', color: '#f4f4f2', fit: 1, vibe: 'casual' };
  for (const m of ['classic', 'street']) if (so([wj, tee, jeans, sn], m) == null) throw new Error(`extra vibes blocked ${m}`);
  const gym = { ...tee, id: 'g', vibe: ['athletic'] }; if (so([gym, jeans, sn], 'classic') != null) throw new Error('main athletic vibe should still keep a look out of Classic');
  console.log('extra vibes ok'); }

// Seasons: no shorts in fall/winter unless it's hot; no heavy coats in summer unless it's cold (2026-11-17)
{ const { forWeather: fw } = await import('./match.js');
  const sh = { id: 'sh', name: 'Mesh shorts', cat: 'Bottoms', kind: 'shorts' }, pf = { id: 'pf', name: 'Black puffer', cat: 'Layers', kind: 'puffer jacket' }, jk = { id: 'jk', name: 'Work Jacket', cat: 'Layers', kind: 'jacket' };
  const has = (r, x) => r.includes(x), all = [sh, pf, jk];
  if (has(fw(all, 18, false, 'cold'), sh) || has(fw(all, null, false, 'cold'), sh)) throw new Error('shorts in fall at 18C / no weather');
  if (!has(fw(all, 27, false, 'cold'), sh)) throw new Error('a hot fall day should allow shorts');
  if (has(fw(all, 18, false, 'warm'), pf) || !has(fw(all, 8, false, 'warm'), pf)) throw new Error('summer coat rule');
  if (!has(fw(all, 18, false, 'warm'), jk) || !has(fw(all, 18, false, 'cold'), jk)) throw new Error('a light jacket is fine either season');
  if (!has(fw(all, 18, false, null), sh)) throw new Error('April/October: weather only');
  console.log('seasons ok'); }

// Two shirts: white tee + denim shirt worn open + jacket = Tops, Layers, Outer (2026-11-17)
{ const { bySlot: bs, openShirt: os } = await import('./match.js');
  const tee = { id: 't', name: 'White tee', cat: 'Tops', kind: 't-shirt' }, den = { id: 'd', name: 'Denim shirt', cat: 'Tops', kind: 'button-up shirt' }, jk = { id: 'j', name: 'Work Jacket', cat: 'Layers', kind: 'jacket' };
  if (!os(den) || os(tee)) throw new Error('openShirt');
  const a = bs([den, jk, tee]); if (a.Tops !== tee || a.Layers !== den || a.Outer !== jk) throw new Error('tee/denim/jacket slots: ' + JSON.stringify(Object.fromEntries(Object.entries(a).map(([k, v]) => [k, v.id]))));
  const b = bs([den, tee]); if (b.Tops !== tee || b.Layers !== den || b.Outer) throw new Error('tee + open shirt');
  const c = bs([den]); if (c.Tops !== den) throw new Error('a shirt alone is the top');
  console.log('two shirts ok'); }

// Today sometimes puts a button-up open over the tee, never on a hot day (2026-11-17)
{ const { today: td } = await import('./match.js');
  const mk = (id, cat, kind, color, extra = {}) => ({ id, name: `${color} ${kind}`, cat, kind, color, fit: 1, vibe: 'casual', ...extra });
  const items = [mk('t1', 'Tops', 't-shirt', '#f2f2f0'), mk('t2', 'Tops', 't-shirt', '#1c1c1c'), mk('t3', 'Tops', 't-shirt', '#8a8a8a'), mk('d1', 'Tops', 'button-up shirt', '#5a7bb0', { name: 'Denim shirt' }),
    mk('j1', 'Layers', 'jacket', '#c9b48f'), mk('b1', 'Bottoms', 'jeans', '#1c1c1c'), mk('b2', 'Bottoms', 'cargo pants', '#6b6b5a'), mk('s1', 'Shoes', 'sneakers', '#f4f4f2'), mk('s2', 'Shoes', 'sneakers', '#1a1a1a')];
  let seed = 7; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const twoIn = opts => td(items, { n: 6, rand, ...opts }).filter(o => o.items.filter(p => p.cat === 'Tops').length === 2).length;
  let two = 0, most = 0, off = 0, hot = 0; for (let i = 0; i < 20; i++) { const k = twoIn({ t: 15, twoShirts: true }); two += k; most = Math.max(most, k); off += twoIn({ t: 15 }); hot += twoIn({ t: 28, twoShirts: true }); }
  if (!two) throw new Error('never suggested two shirts'); if (hot) throw new Error('two shirts on a hot day'); if (off) throw new Error('two shirts while the setting is off'); if (most > 1) throw new Error('more than one two-shirt look in a deck');
  console.log(`two-shirt looks ok (${two} in 20 decks)`); }

// Colors from real photos (2026-11-18): muted browns read grey, white tees on the floor read light grey, a bright orange cap read rust
{ const { colorName: cn, SWATCHES: SW } = await import('./match.js');
  for (const [hex, want] of [['#5a4a40', 'brown'], ['#7a6656', 'brown'], ['#8b7663', 'brown'], ['#ccc9c5', 'white'], ['#cdcece', 'white'], ['#d1d4d7', 'white'], ['#d1530e', 'orange'],
    ['#6f6a66', 'grey'], ['#aeadab', 'light grey'], ['#b1afaf', 'light grey'], ['#73726e', 'grey']]) if (cn(hex) !== want) throw new Error(`${hex} should read ${want}, got ${cn(hex)}`);
  for (const [n, h] of Object.entries(SW)) if (cn(h) !== n) throw new Error(`swatch ${n} reads ${cn(h)}`);
  console.log('real-photo colors ok'); }

// The outfit from the screenshot (2026-11-18): green A's cap, pale beige quarter zip, white tee, wide beige trousers, brown loafers. All neutrals plus one color.
{ const { scoreOutfit: so, isNeutral: neu, colorName: cn } = await import('./match.js');
  const cap = { id: 'c', name: "A's cap", cat: 'Accessories', kind: 'baseball cap', color: '#2c5a44' }, zip = { id: 'z', name: 'Zara beige quarter zip', cat: 'Layers', kind: 'quarter zip', color: '#efe2d6', fit: 2, vibe: 'casual' };
  const tee = { id: 't', name: 'White short sleeve shirt', cat: 'Tops', kind: 't-shirt', color: '#eef1f2', fit: 1, vibe: 'casual' }, pants = { id: 'p', name: 'Beige trousers', cat: 'Bottoms', kind: 'trousers', color: '#cfc7a6', fit: 2, vibe: 'casual' };
  const loafers = { id: 'l', name: 'Loafers', cat: 'Shoes', kind: 'loafers', color: '#4a2a20', fit: 0, vibe: 'formal' }, vans = { id: 'v', name: 'Black Vans', cat: 'Shoes', kind: 'sneakers', color: '#1c1c1c', fit: 0, vibe: 'casual' };
  for (const p of [zip, loafers, pants]) if (!neu(p.color)) throw new Error(`${p.name} (${cn(p.color)}) should count as neutral`);
  const ok = ps => ['classic', 'street', 'combos', 'formula'].some(m => so(ps, m) != null);
  if (!ok([cap, zip, tee, pants, loafers])) throw new Error('beige zip + white tee + beige trousers + brown loafers + green cap should work');
  if (!ok([cap, zip, tee, pants, vans])) throw new Error('Vans with wide trousers should work');
  console.log('screenshot outfit ok'); }

// Favorites › Best: top looks come back sorted by score, every one complete (2026-11-18)
{ const { topLooks: tl, complete: cp } = await import('./match.js');
  const mk = (id, cat, kind, color, fit = 1) => ({ id, name: `${color} ${kind}`, cat, kind, color, fit, vibe: 'casual' });
  const items = [mk('t1', 'Tops', 't-shirt', '#f2f2f0'), mk('t2', 'Tops', 't-shirt', '#1c1c1c'), mk('j1', 'Layers', 'jacket', '#c9b48f'), mk('b1', 'Bottoms', 'jeans', '#1c1c1c'), mk('b2', 'Bottoms', 'cargo pants', '#5c5b33', 2), mk('s1', 'Shoes', 'sneakers', '#f4f4f2'), mk('s2', 'Shoes', 'sneakers', '#1a1a1a', 2)];
  const r = tl(items, 10); if (!r.length || !r.every(o => cp(o.items))) throw new Error('top looks incomplete');
  for (let i = 1; i < r.length; i++) if (r[i].score > r[i - 1].score) throw new Error('top looks not sorted');
  if (JSON.stringify(tl(items, 10).map(o => o.key)) !== JSON.stringify(r.map(o => o.key))) throw new Error('top looks should be stable');
  console.log(`top looks ok (${r.length})`); }

// 2026-11-18 reels: pattern on pattern (rare), camo as a neutral, jeans contrast, texture pairs, smart streetwear
{ const m = await import('./match.js');
  const mk = (id, cat, kind, color, extra = {}) => ({ id, name: `${kind}`, cat, kind, color, fit: 1, vibe: 'casual', ...extra });
  const camo = mk('cp', 'Bottoms', 'cargo pants', '#5c5b33', { name: 'Camo cargo pants', pattern: 'allover', accents: ['#2b2a22', '#8a7a5a'] });
  const stripe = mk('st', 'Tops', 't-shirt', '#f2f2f0', { name: 'Stripe tee', pattern: 'allover', accents: ['#2b2a22'] });
  const paisley = mk('pz', 'Tops', 'button-up shirt', '#c0392b', { name: 'Paisley shirt', pattern: 'allover', accents: ['#5c5b33'] });
  const gtee = mk('gt', 'Tops', 't-shirt', '#1b1a19', { name: 'Graphic tee', pattern: 'graphic', accents: ['#8b7b5b'] }), ghood = mk('gh', 'Layers', 'hoodie', '#7d7b78', { name: 'Graphic hoodie', pattern: 'graphic' });
  const sn = mk('sn', 'Shoes', 'sneakers', '#f4f4f2'), jk = mk('jk', 'Layers', 'jacket', '#1b1a19'), jeans = mk('jn', 'Bottoms', 'jeans', '#1c1c1c');
  assert.ok(m.printPair([stripe, camo, sn]), 'stripes + camo sharing a color is a pattern pair that works');
  assert.ok(!m.printPair([paisley, mk('pj', 'Bottoms', 'jeans', '#4d6a8c', { name: 'Painted jeans', pattern: 'allover', accents: ['#c0392b'] }), sn]), 'two loud patterns still clash');
  assert.ok(m.bestMode([gtee, ghood, jeans, sn]).score != null, 'a graphic tee under a graphic hoodie is fine (layering graphics is not pattern on pattern)');
  assert.ok(m.bestMode([gtee, camo, sn]).score != null, 'a graphic tee with camo pants is fine (one pattern)');
  const one = m.bestMode([mk('pt', 'Tops', 't-shirt', '#f2f2f0'), camo, sn]).score, two = m.bestMode([stripe, camo, sn]).score;
  assert.ok(two != null && two < one, 'pattern on pattern passes but ranks below a single pattern');
  // Today: never more than one pattern-on-pattern look a day, even after the open-shirt pass
  const flannel = mk('fl', 'Tops', 'button-up shirt', '#5c5b33', { name: 'Flannel shirt', pattern: 'allover', accents: ['#2b2a22'] });
  const items = [gtee, camo, sn, jk, stripe, flannel, mk('t2', 'Tops', 't-shirt', '#f2f2f0'), mk('t3', 'Tops', 't-shirt', '#7d7b78'), jeans, mk('s2', 'Shoes', 'sneakers', '#1a1a1a')];
  let seed = 3; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 25; i++) assert.ok(m.today(items, { n: 8, rand, twoShirts: true, t: 15 }).filter(o => o.items.filter(p => m.patternOf(p) === 'allover' && p.cat !== 'Shoes').length >= 2).length <= 1, 'one pattern-on-pattern look a day at most');
  // camo pants pick tops from their own list; dark jeans like a light top; suede + denim; smart streetwear
  const notes = ps => m.style(ps).map(n => n[1]).join(' | ');
  assert.match(notes([mk('pk', 'Tops', 't-shirt', '#e8a0b4'), camo, sn]), /Camo pants with pink/);
  assert.match(notes([mk('lg', 'Tops', 't-shirt', '#b9b7b3'), mk('dj', 'Bottoms', 'jeans', '#1e2a45'), sn]), /Dark jeans, light top/);
  assert.ok(!/Dark jeans, light top/.test(notes([mk('wt', 'Tops', 't-shirt', '#f2f2f0'), mk('dj', 'Bottoms', 'jeans', '#1e2a45'), sn])), 'the jeans list already covers white: no double bonus');
  assert.match(notes([mk('sj', 'Layers', 'jacket', '#8a6a4a', { material: 'suede' }), mk('t9', 'Tops', 't-shirt', '#f2f2f0'), mk('mj', 'Bottoms', 'jeans', '#4d6a8c'), sn]), /Suede and denim/);
  assert.match(notes([mk('wt2', 'Tops', 't-shirt', '#f2f2f0'), mk('bz', 'Layers', 'blazer', '#1e2a45'), mk('tr', 'Bottoms', 'trousers', '#7d7b78'), mk('lf', 'Shoes', 'loafers', '#5b3e2a')]), /Smart streetwear/);
  console.log('2026-11-18 reel rules ok'); }

// Untagged pieces: the name decides all-over vs graphic (2026-11-18: none of the 58 real pieces had a pattern tag)
{ const { patternOf: po } = await import('./match.js');
  for (const [name, want] of [['Camo Sweats', 'allover'], ['Aztec jacket red', 'allover'], ['Flannel shirt', 'allover'], ['Grey stripe sweatpants', 'graphic'], ['Graphic tee', 'graphic'], ['Striped polo', 'allover']])
    if (po({ name, patterned: true }) !== want) throw new Error(`${name} should read ${want}, got ${po({ name, patterned: true })}`);
  if (po({ name: 'Camo Sweats', pattern: 'solid' }) !== 'solid') throw new Error('your own tag wins');
  console.log('pattern from name ok'); }

// Review fixes (2026-11-18): no false smart streetwear, metal never penalizes, loud plaid isn't quiet, black/white alone doesn't tie two prints, Best ≤1 pattern pair
{ const m = await import('./match.js');
  const mk = (id, cat, kind, color, extra = {}) => ({ id, name: kind, cat, kind, color, fit: 1, vibe: 'casual', ...extra });
  const notes = ps => m.style(ps).map(n => n[1]).join(' | '), sn = mk('sn', 'Shoes', 'sneakers', '#f4f4f2');
  assert.ok(!/Smart streetwear/.test(notes([mk('sw', 'Layers', 'sweater', '#7d7b78'), mk('t', 'Tops', 't-shirt', '#f2f2f0'), mk('j', 'Bottoms', 'jeans', '#1e2a45'), sn])), 'a sweater over a tee is not smart streetwear');
  const chain = mk('gc', 'Accessories', 'chain necklace', '#c9a54a', { name: 'Gold chain' });
  assert.ok(!m.style([mk('bt', 'Tops', 't-shirt', '#1b1a19'), mk('j2', 'Bottoms', 'jeans', '#4d6a8c'), sn, chain]).some(([v, n]) => v < 0 && /gold|silver|metal/i.test(n)), 'gold chain on a black tee is never marked down');
  const redPlaid = mk('rp', 'Tops', 'flannel shirt', '#b8322a', { name: 'Red buffalo plaid flannel', pattern: 'allover', accents: ['#1b1a19'] });
  const loudPants = mk('lp', 'Bottoms', 'cargo pants', '#c0392b', { name: 'Paisley pants', pattern: 'allover', accents: ['#1b1a19'] });
  assert.ok(!m.printPair([redPlaid, loudPants, sn]), 'red buffalo plaid is a loud print, not a quiet one');
  const stripeBW = mk('sb', 'Tops', 't-shirt', '#c0392b', { name: 'Striped tee', pattern: 'allover', accents: ['#f2f2f0'] }), floral = mk('fl', 'Bottoms', 'trousers', '#2f5fb5', { name: 'Floral trousers', pattern: 'allover', accents: ['#f2f2f0'] });
  assert.ok(!m.printPair([stripeBW, floral, sn]), 'a bit of white in both is not a color tie');
  const items = [mk('a', 'Tops', 't-shirt', '#f2f2f0', { name: 'Striped tee', pattern: 'allover', accents: ['#5c5b33'] }), mk('b', 'Tops', 't-shirt', '#5c5b33', { name: 'Check shirt', pattern: 'allover', accents: ['#2b2a22'] }),
    mk('c', 'Bottoms', 'cargo pants', '#5c5b33', { name: 'Camo pants', pattern: 'allover', accents: ['#2b2a22'] }), mk('d', 'Bottoms', 'jeans', '#1c1c1c'), sn, mk('s2', 'Shoes', 'sneakers', '#1a1a1a'), mk('e', 'Tops', 't-shirt', '#1b1a19')];
  assert.ok(m.topLooks(items, 12).filter(o => o.items.filter(p => m.patternOf(p) === 'allover').length >= 2).length <= 1, 'Best shows one pattern-on-pattern look at most');
  console.log('review fixes ok'); }

// The app itself must parse: a // comment pasted mid-line cut off the rest of a line three times on 2026-11-18 (once the whole app went blank)
{ const { readFileSync, writeFileSync, mkdtempSync } = await import('fs'), { execSync } = await import('child_process'), { tmpdir } = await import('os'), { join } = await import('path');
  const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8'), dir = mkdtempSync(join(tmpdir(), 'fitted-'));
  const code = [...html.matchAll(/<script type="module">([\s\S]*?)<\/script>/g)].map(m => m[1]).sort((a, b) => b.length - a.length)[0];
  writeFileSync(join(dir, 'app.mjs'), code);
  for (const f of [join(dir, 'app.mjs'), decodeURIComponent(new URL('./sw.js', import.meta.url).pathname)]) execSync(`node --check "${f}"`, { stdio: 'pipe' });
  // v6.12: v6.08 shipped an empty sw.js (it parses, so the check above passed) and the app lost its offline cache
  assert.match(readFileSync(new URL('./sw.js', import.meta.url), 'utf8'), /const CACHE = 'closet-v\d+'[\s\S]*addEventListener\('fetch'/, 'sw.js has its cache and fetch handler');
  console.log('app parses ok'); }

// Combos library: looks for one combo wear exactly its colors (2026-11-18)
{ const m = await import('./match.js');
  const mk = (id, cat, kind, color) => ({ id, name: kind, cat, kind, color, fit: 1, vibe: 'casual' });
  const items = [mk('w', 'Tops', 't-shirt', '#f6f5f1'), mk('n', 'Layers', 'jacket', '#1e2a45'), mk('r', 'Tops', 't-shirt', '#b8322a'), mk('j', 'Bottoms', 'jeans', '#1c1c1c'), mk('c', 'Bottoms', 'chinos', '#d8c7a6'), mk('s', 'Shoes', 'sneakers', '#f4f4f2'), mk('s2', 'Shoes', 'sneakers', '#1a1a1a')];
  const book = m.comboBook(); assert.ok(book.length > 100 && book.every(c => c.text && c.slots.length));
  const pick = book.find(c => c.slots.length === 2 && c.slots.some(sl => sl.includes('navy')) && c.slots.some(sl => sl.includes('white')));
  const looks = m.comboLooks(items, pick.text, 6);
  assert.ok(looks.length, `found looks for ${pick.text}`);
  for (const o of looks) assert.ok(!o.items.some(p => p.id === 'r'), 'the red tee is not in a navy + white combo');
  console.log(`combo looks ok (${pick.text}: ${looks.length})`); }

// Rules library: the look pool includes pattern-pair looks, and lookRules names them (2026-11-18)
{ const m = await import('./match.js');
  const mk = (id, cat, kind, color, extra = {}) => ({ id, name: kind, cat, kind, color, fit: 1, vibe: 'casual', ...extra });
  const items = [mk('st', 'Tops', 't-shirt', '#f2f2f0', { name: 'Striped tee', pattern: 'allover', accents: ['#5c5b33'] }), mk('cp', 'Bottoms', 'cargo pants', '#5c5b33', { name: 'Camo pants', pattern: 'allover', accents: ['#2b2a22'] }),
    mk('t', 'Tops', 't-shirt', '#1b1a19'), mk('j', 'Bottoms', 'jeans', '#1c1c1c'), mk('s', 'Shoes', 'sneakers', '#f4f4f2', { fit: 2 }), mk('s2', 'Shoes', 'sneakers', '#1a1a1a')];
  const pool = m.lookPool(items); assert.ok(pool.length >= 3);
  assert.ok(pool.some(o => m.lookRules(o).some(n => /Two patterns, one color ties them/.test(n))), 'pattern-on-pattern looks are in the pool and named');
  console.log(`rules pool ok (${pool.length} looks)`); }

// A Nike "Check" is a logo, a check shirt is a pattern (2026-11-18)
{ const { patternOf: po } = await import('./match.js');
  for (const [name, want] of [['Nike Check tee', 'graphic'], ['Checkerboard Vans', 'allover'], ['Check shirt', 'allover'], ['Checked trousers', 'allover']]) if (po({ name, patterned: true }) !== want) throw new Error(`${name} should read ${want}`);
  console.log('check names ok'); }

// Style points, levels, unlocks (2026-11-18)
{ const pr = await import('./progress.js');
  const day = (n) => pr.dayKey(new Date(2026, 10, 1 + n)), it = id => ({ id, cat: 'Tops', color: '#111111' });
  const log = [0, 1, 2].map(n => ({ day: day(n), key: 'k' + n, ids: ['a', 'b'], src: n === 2 ? 'today' : undefined }));
  const p = pr.points({ items: [it('a'), it('b')], log, saved: [] }, day(2));
  // days: 10, 12, 14 = 36; first wears a + b = 10; Today pick 3; badges done (First Fit, Hat Trick) = 50
  assert.equal(p.total, 36 + 10 + 3 + 50, 'points add up');
  assert.equal(pr.points({ items: [it('a'), it('b')], log, saved: [], pairs: Array.from({ length: 25 }, () => ({ at: new Date(2026, 10, 2).getTime() })) }, day(2)).total, p.total + 20, 'v6.04: Pair check, 1 point a pair, 20 a day max');
  assert.equal(pr.levelOf(0).name, 'Fresh'); assert.equal(pr.levelOf(150).name, 'Rookie'); assert.equal(pr.levelOf(99999).name, 'Legend'); assert.equal(pr.levelOf(899).next[1], 'Sharp');
  const u = Object.fromEntries(pr.unlocks({ items: [], log, saved: [] }, day(2)).map(x => [x.id, x.done]));
  assert.ok(u.bestdressed && !u.gold && !u.noir, '3-day streak unlocks Best Dressed only');
  console.log('points and unlocks ok'); }

// v6.20 Train your stylist: the meter only counts what you told it, the decks skip what's known, and every answer changes the suggestions
{ const pr = await import('./progress.js'), m = await import('./match.js'), D = 864e5, now = new Date(2026, 11, 6).getTime();
  const P = (id, x = {}) => ({ id, cat: 'Tops', kind: 't-shirt', color: '#5f6b45', createdAt: now - 200 * D, ...x });
  const items = [P('a', { lastWorn: now - 90 * D }), P('b', { lastWorn: now - 5 * D, wears: 9 }), P('c', { lastWorn: now - 300 * D, keepAt: now - 10 * D }), P('d', { stored: true }), P('e', { createdAt: now - 3 * D }), P('f', { cat: 'Layers', kind: 'coat', lastWorn: now - 100 * D })];
  assert.deepEqual(pr.keepDeck(items, i => i.kind !== 'coat', now).map(i => i.id), ['a'], 'Still wear it?: 60+ days unworn, in season, not just asked, not new, not stored');
  assert.deepEqual(pr.colorDeck([...items, P('g', { cname: 'olive' }), P('h', { cnameOk: now }), P('i', { noPhoto: true })], i => i.id === 'f', 9).map(i => i.id), ['b', 'a', 'c', 'e'], 'Name the color: most worn first, skips named, confirmed, stand-ins and denim');
  assert.deepEqual(pr.colorDeck([P('g', { cname: 'olive', wears: 9 }), P('h', { cnameOk: now, acc: 1 }), P('j', { cnameOk: now, acc: 1, noPhoto: true })], () => false, 9, i => !!i.acc).map(i => i.id), ['h'], 'Name the color v6.27: a confirmed piece comes back for its accent check, stand-ins still skipped');
  const k0 = pr.knows({ items }), k1 = pr.knows({ items: items.map(i => i.id === 'a' ? { ...i, cnameOk: now, keepAt: now } : i), layers: [{ sig: 't-shirt>flannel shirt>jacket', y: 1 }, { sig: 't-shirt>hoodie', y: 0 }] });
  assert.deepEqual([k0.pieces, k0.colors, k0.layers], [20, 0, 0], 'only told things count: 1 of 5 pieces answered (c), no colors, no layers'); assert.ok(k1.pieces > 0 && k1.colors > 0 && k1.layers === 33 && k1.total > k0.total, 'each answer moves its part of the meter');
  assert.equal(pr.knows({ items: [] }).total, 0, 'an empty closet is not "knows you"');
  const td = pr.trainDays({ pairs: [{ at: now }], taught: [{ t: 'layer', at: now }, { t: 'layer', at: now - D }, { t: 'keep', at: now - 3 * D }] }, pr.dayKey(now));
  assert.deepEqual([td.by.pair, td.by.layer, td.by.keep, td.cur, td.n], [1, 1, undefined, 2, 4], 'answers today per task, and one streak across all tasks');
  const base = { items: [], log: [], saved: [] }; assert.equal(pr.points({ ...base, pairs: Array(15).fill({ at: now }), taught: Array(15).fill({ t: 'color', at: now }) }, pr.dayKey(now)).total, 20, 'every task counts 1, still 20 a day max');
  // Layer check: a yes lets that way of layering through even when the color rule would stop it, a no stops it
  const tee = { id: 't', cat: 'Tops', kind: 't-shirt', color: '#2f5fb0' }, fl = { id: 'f', cat: 'Layers', kind: 'flannel shirt', color: '#b84a2e' }, jk = { id: 'j', cat: 'Layers', kind: 'jacket', color: '#3f6b3a' }, sig = m.stackSig([tee, fl, jk]);
  m.setTaste(); const ruled = m.stackOk([tee, fl, jk]);
  m.setTaste({ stacks: [sig] }); assert.equal(m.stackOk([tee, fl, jk]), true, 'a yes on a layer check lets it through');
  m.setTaste({ noStacks: [sig] }); assert.equal(m.stackOk([tee, fl, jk]), false, 'a no on a layer check stops it'); m.setTaste();
  assert.equal(ruled, false, 'three colors up top: the rule alone says no, so the yes really changed something');
  console.log('train your stylist ok'); }

// v6.20: a belt chain is an accessory you wear with a belt (it was stuck in the belt's spot, so Build's "+ accessory" never listed it)
{ const m = await import('./match.js'), A = (name, kind, x = {}) => ({ id: name, name, kind, cat: 'Accessories', color: '#c0c0c0', ...x });
  const chain = A('Belt Chain', 'belt chain', { material: 'stainless steel' }), belt = A('Black Belt', 'belt', { color: '#111111' });
  assert.equal(m.slotOf(chain), 'Accessory', 'belt chain sits with the accessories'); assert.equal(m.slotOf(A('Wallet chain', 'chain')), 'Accessory');
  assert.equal(m.slotOf(belt), 'Belt'); assert.equal(m.slotOf(A('Silver chain belt', 'chain belt')), 'Belt', 'a belt made of chain is still a belt');
  const by = m.bySlot([belt, chain]); assert.ok(by.Belt === belt && by.Accessory === chain, 'a look can wear a belt and a belt chain together');
  const hood = { id: 'h', name: 'Grey hoodie', kind: 'hoodie', cat: 'Layers', color: '#7d7b78' }, tee = { id: 't', name: 'White tee', kind: 't-shirt', cat: 'Tops', color: '#f4f4f2' };
  assert.ok(!m.style([tee, hood, chain]).some(([, n]) => /high neck/.test(n)), 'a belt chain is not a necklace: a hoodie does not hide it');
  console.log('belt chain ok'); }

// v6.21: glasses keep their lenses. The model clears a lens like background; open pieces (chains) leave holes open, so the middles were cut out.
{ const w = 80, h = 40, d = new Uint8ClampedArray(w * h * 4), on = (x, y) => { const i = (y * w + x) * 4; d[i] = d[i + 1] = d[i + 2] = 30; d[i + 3] = 255; };
  for (let p = 0; p < w * h; p++) d[p * 4] = d[p * 4 + 1] = d[p * 4 + 2] = 240; // white table, alpha 0 everywhere
  for (const cx of [25, 55]) for (let y = 8; y < 32; y++) for (let x = cx - 12; x < cx + 12; x++) if (Math.hypot((x - cx) / 12, (y - 20) / 12) >= 0.8 && Math.hypot((x - cx) / 12, (y - 20) / 12) < 1) on(x, y); // two rims
  for (let x = 36; x < 44; x++) for (const y of [18, 19]) on(x, y); // bridge
  for (let x = 2; x < 14; x++) for (const y of [19, 20]) on(x, y); for (let x = 66; x < 78; x++) for (const y of [19, 20]) on(x, y); // thin arms
  const lens = () => d[(20 * w + 25) * 4 + 3], arm = () => d[(20 * w + 6) * 4 + 3], copy = Uint8ClampedArray.from(d);
  cleanAlpha(d, w, h, { fill: false }); assert.equal(lens(), 0, 'as an open piece (like a chain) the lens stays a hole');
  d.set(copy); cleanAlpha(d, w, h, { fill: false, lenses: true, trim: 0 }); assert.equal(lens(), 255, 'glasses: the lens is kept'); assert.ok(arm() > 0, 'and the thin arms stay on');
  console.log('glasses lenses ok'); }

// v6.22: a favorite's inspo link opens in the browser, so only web links get in (a "javascript:" link would run inside the app)
{ const { readFileSync } = await import('node:fs'), src = readFileSync(new URL('./index.html', import.meta.url), 'utf8').match(/^const cleanLink = .*$/m)?.[0];
  assert.ok(src, 'cleanLink is in index.html'); const cleanLink = new Function(`${src}; return cleanLink;`)();
  assert.equal(cleanLink('pin.it/1abc'), 'https://pin.it/1abc', 'a share link without https:// still works');
  assert.equal(cleanLink(' https://www.pinterest.com/pin/123/ '), 'https://www.pinterest.com/pin/123/');
  for (const bad of ['javascript:alert(1)', 'data:text/html,hi', 'hello', 'file:///etc/passwd']) assert.equal(cleanLink(bad), null, `${bad} is refused`);
  assert.equal(cleanLink(''), null);
  // v6.24: the pin's id is read from the link, and only Pinterest's image server is shown
  const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8'), fn = name => new Function(`${html.match(new RegExp(`^const ${name} = .*$`, 'm'))[0]}; return ${name};`)();
  const pinId = fn('pinId'), pinImg = fn('pinImg');
  assert.equal(pinId('https://www.pinterest.com/pin/99360735500167749/'), '99360735500167749');
  assert.equal(pinId('https://pinterest.co.uk/pin/fall-fits--99360735500167749/?utm=x'), '99360735500167749', 'a titled pin, another country');
  assert.equal(pinId('https://pin.it/1abc'), null, 'short links have no id'); assert.equal(pinId('https://instagram.com/p/xyz'), null);
  assert.equal(pinImg('https://i.pinimg.com/564x/a7/66/56/a7.jpg'), 'https://i.pinimg.com/564x/a7/66/56/a7.jpg');
  for (const bad of ['https://evil.com/x.jpg', 'javascript:1', 'https://i.pinimg.com/x.jpg" onerror="alert(1)']) assert.equal(pinImg(bad), null, `${bad} is not shown`);
  console.log('inspo links ok'); }

// v6.23: glasses come in gold and silver, and gold frames count as metal (no clash, metal matching)
{ const m = await import('./match.js'), g = { cat: 'Accessories', kind: 'sunglasses', name: 'Gold aviators' };
  assert.ok(m.materialsFor(g).includes('gold') && m.materialsFor(g).includes('acetate'), 'glasses offer gold, silver and acetate');
  assert.ok(m.isMetal({ ...g, material: 'gold' }) && m.metalOf({ ...g, material: 'gold' }) === 'gold', 'gold frames are gold metal');
  console.log('glasses metals ok'); }

// v6.25: Layer check's search runs in the worker: it finds ways of layering you haven't answered, never one you have
{ const { jobs } = await import('./looks-worker.js'), m = await import('./match.js'); m.setTaste();
  let n = 0; const P = (cat, kind, color, x = {}) => ({ id: 'L' + n++, name: kind, cat, kind, color, fit: 1, vibe: 'casual', ...x });
  const items = [P('Tops', 't-shirt', '#f4f4f2'), P('Tops', 't-shirt', '#1b1a19'), P('Layers', 'flannel shirt', '#6b5442'), P('Layers', 'jacket', '#3f4a33'), P('Layers', 'hoodie', '#7d7b78'), P('Layers', 'jacket', '#1e2a45'),
    P('Bottoms', 'jeans', '#4d6a8c'), P('Bottoms', 'chinos', '#d9cdb8'), P('Shoes', 'boots', '#6e4a2f'), P('Shoes', 'sneakers', '#f6f5f1')];
  const all = jobs.layers({ items, season: 'cold', n: 12, seed: 7, known: [] }).decks, byId = id => items.find(p => p.id === id), sigs = all.map(ids => m.stackSig(ids.map(byId)));
  assert.ok(all.length >= 1 && sigs.every(Boolean), 'finds ways to layer, each a real stack');
  assert.equal(new Set(sigs).size, sigs.length, 'each way of layering asked once');
  const again = jobs.layers({ items, season: 'cold', n: 12, seed: 7, known: [sigs[0]] }).decks.map(ids => m.stackSig(ids.map(byId)));
  assert.ok(!again.includes(sigs[0]), 'a way you answered is never asked again');
  console.log('layer check worker ok'); }

// v5.89: the page's VERSION must match version.txt, or every phone loops on "New version ready" (a line-number bump missed it)
{ const { readFileSync } = await import('node:fs'), html = readFileSync(new URL('./index.html', import.meta.url), 'utf8'), txt = readFileSync(new URL('./version.txt', import.meta.url), 'utf8');
  const page = html.match(/const VERSION = '([^']+)'/)?.[1], live = txt.split('\n')[0].trim();
  assert.equal(page?.match(/v[\d.]+/)?.[0], live.match(/v[\d.]+/)?.[0], `index.html VERSION (${page}) matches version.txt (${live})`);
  console.log('version ok'); }

// Your 10 favorite fits (sent 2026-11-18): every one must pass the rules, always. They taught three fixes:
// a flannel between a tee and a jacket is a layer (not "two jackets"), a denim shirt under a jacket isn't a denim near miss,
// wheat Timbs are camel and chunky.
{ const m = await import('./match.js');
  let n = 0; const P = (cat, kind, color, x = {}) => ({ id: 'p' + n++, name: x.name ?? kind, cat, kind, color, fit: 1, vibe: 'casual', ...x });
  const FAVS = {
    'Cord trucker, red flannel, cream tee, wide jeans, tan boots': [P('Layers', 'jacket', '#b08a5a', { name: 'Tan corduroy trucker jacket', material: 'corduroy' }), P('Tops', 'flannel shirt', '#b84a2e', { name: 'Red plaid flannel', pattern: 'allover', accents: ['#e8dcc8'] }), P('Tops', 't-shirt', '#ece4d6'), P('Bottoms', 'jeans', '#4a6a95', { fit: 2 }), P('Shoes', 'chelsea boots', '#9a7a55'), P('Accessories', 'baseball cap', '#2f5a43'), P('Accessories', 'chain necklace', '#c0c0c0', { name: 'Silver chain' })],
    'White tee, black pleated wide trousers, Converse, blue cap': [P('Tops', 't-shirt', '#f4f4f2'), P('Bottoms', 'trousers', '#141414', { fit: 2, name: 'Black pleated trousers' }), P('Shoes', 'sneakers', '#1a1a1a', { name: 'Converse low', fit: 0 }), P('Accessories', 'baseball cap', '#2f5fb5'), P('Accessories', 'belt', '#1a1a1a')],
    'Brown plaid shirt jacket, graphic tee, camo cargos, black shoes': [P('Layers', 'flannel overshirt', '#6b5442', { name: 'Brown plaid shirt jacket', pattern: 'allover', accents: ['#3f4a33', '#d9cdb8'], fit: 2 }), P('Tops', 't-shirt', '#f2f2f0', { name: 'Graphic tee', pattern: 'graphic', accents: ['#1b1a19', '#c0392b'] }), P('Bottoms', 'cargo pants', '#5c5b48', { name: 'Camo cargo pants', pattern: 'allover', accents: ['#3f4a33', '#6b5442'], fit: 2 }), P('Shoes', 'boots', '#1a1a1a', { fit: 1 }), P('Accessories', 'chain necklace', '#c0c0c0')],
    'Track jacket, striped shirt, burgundy tie, light jeans': [P('Layers', 'track jacket', '#e6dcc4', { vibe: 'athletic', accents: ['#1e2a45'] }), P('Tops', 'button-up shirt', '#dfe6ee', { name: 'Striped dress shirt', pattern: 'allover', vibe: 'formal' }), P('Bottoms', 'jeans', '#9cb4cf'), P('Shoes', 'loafers', '#1a1a1a', { fit: 0 }), P('Accessories', 'tie', '#6d2232'), P('Accessories', 'baseball cap', '#1a1a1a')],
    'Olive fleece hoodie, camo pants, wheat Timbs': [P('Layers', 'hoodie', '#5f6b45', { material: 'fleece', fit: 2 }), P('Bottoms', 'cargo pants', '#5d5546', { name: 'Realtree camo pants', pattern: 'allover', accents: ['#7a6a4a'], fit: 2 }), P('Shoes', 'boots', '#c08a3e', { name: 'Wheat Timberland boots' }), P('Accessories', 'trucker hat', '#e8dfc8')],
    'Black leather jacket, white tee, red scarf, black wide trousers': [P('Layers', 'leather jacket', '#161616', { material: 'leather' }), P('Tops', 't-shirt', '#f4f4f2', { material: 'cotton' }), P('Bottoms', 'trousers', '#141414', { fit: 2 }), P('Shoes', 'boots', '#111111'), P('Accessories', 'scarf', '#c0392b', { name: 'Red silk scarf' }), P('Accessories', 'baseball cap', '#111111')],
    'Brown work jacket, plaid flannel, white tee, camo cargos, wheat Timbs': [P('Layers', 'jacket', '#6e4a2f', { name: 'Brown hooded work jacket' }), P('Tops', 'flannel shirt', '#7a6a5a', { name: 'Plaid flannel', pattern: 'allover', accents: ['#e6e1d8', '#3f4a33'] }), P('Tops', 't-shirt', '#f2f2f0'), P('Bottoms', 'cargo pants', '#5c5b48', { name: 'Camo cargo pants', pattern: 'allover', accents: ['#3f4a33', '#6e4a2f'], fit: 2 }), P('Shoes', 'boots', '#c08a3e', { name: 'Wheat Timberland boots' }), P('Accessories', 'beanie', '#5b3e2a')],
    'Olive work jacket, denim shirt, graphic tee, carpenter jeans, burgundy loafers': [P('Layers', 'jacket', '#5e5a45', { name: 'Olive work jacket' }), P('Tops', 'button-up shirt', '#6f8fb3', { name: 'Denim shirt' }), P('Tops', 't-shirt', '#f2f2f0', { name: 'Graphic tee', pattern: 'graphic', accents: ['#c0392b'] }), P('Bottoms', 'jeans', '#4a6a95', { name: 'Carpenter jeans', fit: 2 }), P('Shoes', 'loafers', '#4a1f22', { fit: 0 }), P('Accessories', 'baseball cap', '#f2f2f0')],
    'Navy crewneck, white tee, carpenter jeans, black clogs, camo cap': [P('Layers', 'crewneck', '#1e2a45', { fit: 2 }), P('Tops', 't-shirt', '#f2f2f0'), P('Bottoms', 'jeans', '#4a6a95', { name: 'Carpenter jeans', fit: 2 }), P('Shoes', 'clogs', '#1a1a1a'), P('Accessories', 'baseball cap', '#5c5b48', { name: 'Camo cap' })],
    'Light denim shirt, light carpenter jeans, black boots': [P('Tops', 'button-up shirt', '#8fb0d6', { name: 'Light denim shirt' }), P('Bottoms', 'jeans', '#8fb0d6', { name: 'Light carpenter jeans', fit: 2 }), P('Shoes', 'boots', '#111111'), P('Accessories', 'baseball cap', '#111111')],
  };
  for (const [name, ps] of Object.entries(FAVS)) assert.ok(m.bestMode(ps)?.score != null, `favorite fit rejected: ${name} (${m.whyNot(ps)?.note})`);
  assert.equal(m.colorName('#c08a3e'), 'camel', 'wheat Timbs read camel');
  assert.ok(!m.style(FAVS['Olive work jacket, denim shirt, graphic tee, carpenter jeans, burgundy loafers']).some(([v, n]) => v < 0 && /denim/i.test(n)), 'a denim shirt under a jacket is not a near miss');
  // v6.53: with your style rules on too
  m.setTaste({ rules: true }); for (const [name, ps] of Object.entries(FAVS)) assert.ok(m.bestMode(ps)?.score > 0, `your style rules reject a favorite: ${name} (${m.whyNot(ps)?.note})`); m.setTaste({});
  console.log(`your 10 favorite fits pass`); }

// Your 20 more favorite fits (sent 2026-11-29): every one must pass, always. They taught (v5.85): a denim jacket goes under a work or
// flight jacket (tee, trucker, Carhartt), boots and leather shoes ground wide pants, brown loafers with cargos are a high-low you wear,
// a denim jacket covered by another jacket isn't a denim near miss.
{ const m = await import('./match.js');
  let n = 0; const P = (cat, kind, color, x = {}) => ({ id: 'q' + n++, name: x.name ?? kind, cat, kind, color, fit: 1, vibe: 'casual', ...x });
  const FAVS2 = {
  'Light denim jacket, faded navy tee, oatmeal sweats, Yeezy boots': [P('Layers', 'denim jacket', '#a9bfd3', { fit: 2, name: 'Light wash denim jacket' }), P('Tops', 't-shirt', '#2a3346', { name: 'Faded navy tee' }), P('Bottoms', 'sweatpants', '#d9d3c7', { fit: 2 }), P('Shoes', 'sneakers', '#4a5670', { name: 'Yeezy 450', fit: 2 }), P('Accessories', 'chain necklace', '#c9a54a')],
  'Plaid flannel, grey graphic tee, camo cargos, taupe Yeezys': [P('Layers', 'flannel overshirt', '#a07c5a', { name: 'Tan green plaid flannel', pattern: 'allover', accents: ['#2f4a35'], fit: 2 }), P('Tops', 't-shirt', '#7d7b78', { name: 'Graphic tee', pattern: 'graphic', accents: ['#e6e1d8'] }), P('Bottoms', 'cargo pants', '#6b6a4a', { name: 'Camo cargo pants', pattern: 'allover', accents: ['#3b3a2a', '#9a8a6a'] }), P('Shoes', 'sneakers', '#8f8478', { name: 'Yeezy 750 taupe' }), P('Accessories', 'chain necklace', '#c9a54a')],
  'Green cord jacket, gingham shirt, tee, ecru jeans, black belt': [P('Layers', 'jacket', '#2b3328', { name: 'Green corduroy jacket', material: 'corduroy', fit: 2 }), P('Tops', 'button-up shirt', '#a08a5e', { name: 'Brown gingham shirt', pattern: 'allover' }), P('Tops', 't-shirt', '#e8e8e6'), P('Bottoms', 'jeans', '#ddd6c6', { name: 'Ecru jeans' }), P('Shoes', 'boots', '#5b3e2a'), P('Accessories', 'belt', '#1a1a1a')],
  'Carhartt over denim jacket, white tee, olive cargos, tassel loafers, tan cap': [P('Layers', 'jacket', '#9a6a3c', { name: 'Carhartt duck jacket', fit: 2 }), P('Layers', 'denim jacket', '#6f8fb3', { name: "Levi's denim jacket" }), P('Tops', 't-shirt', '#f2f2f0'), P('Bottoms', 'cargo pants', '#5f6b45', { fit: 2 }), P('Shoes', 'loafers', '#6a3a22', { name: 'Tassel loafers' }), P('Accessories', 'baseball cap', '#9c8562', { name: 'Tan cap' })],
  'Denim western shirt, light baggy jeans, Knicks cap, crossbody, chains': [P('Tops', 'denim shirt', '#7d9cc4', { name: 'Western denim shirt', fit: 2 }), P('Bottoms', 'jeans', '#b5c8db', { name: 'Light baggy jeans', fit: 2 }), P('Shoes', 'sneakers', '#f4f4f2'), P('Accessories', 'baseball cap', '#2f5fb5', { name: 'Knicks fitted', pattern: 'graphic', accents: ['#e2782c'] }), P('Accessories', 'crossbody bag', '#f4f4f2')],
  'Olive Detroit jacket, white tee, ecru wide jeans, brown boots, blue cap': [P('Layers', 'jacket', '#7f8a5a', { name: 'Olive work jacket', fit: 2 }), P('Tops', 't-shirt', '#f2f2f0'), P('Bottoms', 'jeans', '#e9e3d3', { name: 'Ecru wide jeans', fit: 2 }), P('Shoes', 'boots', '#5b3424'), P('Accessories', 'baseball cap', '#2f5fb5')],
  'Dark denim jacket, white tee, light jeans, brown boots': [P('Layers', 'denim jacket', '#34507a', { name: 'Dark denim jacket' }), P('Tops', 't-shirt', '#f2f2f0'), P('Bottoms', 'jeans', '#8fb0d6', { name: 'Light jeans' }), P('Shoes', 'boots', '#6a3a22')],
  'Oatmeal half-zip knit, black wide drawstring trousers, black boots, chain': [P('Layers', 'quarter zip', '#cfc6b8', { name: 'Oatmeal half-zip knit', material: 'knit', fit: 2 }), P('Tops', 'tank top', '#f4f4f2'), P('Bottoms', 'trousers', '#151515', { fit: 2 }), P('Shoes', 'boots', '#111111'), P('Accessories', 'chain necklace', '#c9a54a')],
  'Red graphic crewneck, brown carpenter pants, white Converse, trucker cap': [P('Tops', 'sweatshirt', '#c8341f', { name: 'Red graphic crewneck', pattern: 'graphic', accents: ['#f4f4f2'] }), P('Bottoms', 'pants', '#6b4a2e', { name: 'Brown carpenter pants', fit: 2 }), P('Shoes', 'sneakers', '#f4f4f2', { name: 'Converse high' }), P('Accessories', 'baseball cap', '#1e2a45', { name: 'Trucker cap' })],
  'Olive bomber, camo shirt, graphic tee, camo cargos, wheat sneakers': [P('Layers', 'bomber jacket', '#5a5a3e', { fit: 2 }), P('Tops', 'button-up shirt', '#6b6a4a', { name: 'Camo shirt', pattern: 'allover', accents: ['#3b3a2a'] }), P('Tops', 't-shirt', '#e8e6e0', { name: 'Graphic tee', pattern: 'graphic', accents: ['#1b1a19'] }), P('Bottoms', 'cargo pants', '#6b6a4a', { name: 'Camo cargo pants', pattern: 'allover', accents: ['#3b3a2a'], fit: 2 }), P('Shoes', 'sneakers', '#e0a83a', { name: 'Wheat adidas' })],
  'Black half-zip, white tee, sage pleated trousers, black combat boots': [P('Layers', 'quarter zip', '#1b1d1e'), P('Tops', 't-shirt', '#ece9e2'), P('Bottoms', 'trousers', '#a8a58f', { name: 'Sage pleated trousers', fit: 2 }), P('Shoes', 'boots', '#111111', { name: 'Combat boots' })],
  'Rhinestone light denim jacket, black leather pants, black boots, belt': [P('Layers', 'denim jacket', '#8fb0d6'), P('Tops', 't-shirt', '#151515'), P('Bottoms', 'pants', '#121212', { name: 'Black leather pants', material: 'leather', fit: 2 }), P('Shoes', 'boots', '#111111'), P('Accessories', 'belt', '#c9c9c9')],
  'Red Wings jersey, light jeans, tan suede boots, gold chains': [P('Tops', 'jersey', '#f2f2f0', { name: 'Red Wings hockey jersey', vibe: 'athletic', pattern: 'graphic', accents: ['#c8102e'], fit: 2 }), P('Bottoms', 'jeans', '#b5c8db'), P('Shoes', 'boots', '#c8a97e', { name: 'Tan suede boots', material: 'suede' }), P('Accessories', 'chain necklace', '#c9a54a')],
  'Denim jacket, matching jeans, denim cap, white tee, chain': [P('Layers', 'denim jacket', '#7d9cc4', { fit: 2 }), P('Tops', 't-shirt', '#f2f2f0'), P('Bottoms', 'jeans', '#7d9cc4', { fit: 2 }), P('Shoes', 'sneakers', '#f4f4f2'), P('Accessories', 'baseball cap', '#7d9cc4', { name: 'Denim cap' }), P('Accessories', 'chain necklace', '#d9d9d9')],
  'Olive flight jacket over denim jacket, white tee, light jeans, brown belt, red cap': [P('Layers', 'bomber jacket', '#6b6b4a', { name: 'Olive flight jacket' }), P('Layers', 'denim jacket', '#4d6a8c'), P('Tops', 't-shirt', '#f2f2f0'), P('Bottoms', 'jeans', '#b5c8db'), P('Shoes', 'boots', '#5b3424'), P('Accessories', 'baseball cap', '#c8341f', { name: 'Red trucker cap' }), P('Accessories', 'belt', '#7a4a2a')],
  'Brown suede jacket, white tank, brown trousers, tan suede boots, western belt': [P('Layers', 'jacket', '#6e5a48', { name: 'Brown suede jacket', material: 'suede' }), P('Tops', 'tank top', '#f2f2f0'), P('Bottoms', 'trousers', '#3a2a22'), P('Shoes', 'boots', '#b08a5a', { name: 'Tan suede boots', material: 'suede' }), P('Accessories', 'belt', '#5b3424', { name: 'Western belt' }), P('Accessories', 'chain necklace', '#d9d9d9')],
  'Grey graphic tee, black wide jeans, burgundy loafers, green NY cap': [P('Tops', 't-shirt', '#4a4a4c', { name: 'Faded graphic tee', pattern: 'graphic', accents: ['#c8783a', '#d9c8a0'], fit: 2 }), P('Bottoms', 'jeans', '#1b1b1d', { name: 'Black wide jeans', fit: 2 }), P('Shoes', 'loafers', '#5a1e22', { name: 'Burgundy loafers' }), P('Accessories', 'baseball cap', '#2f6a3e', { name: 'Green NY cap' }), P('Accessories', 'chain necklace', '#d9d9d9')],
  'Chambray shirt, raw wide jeans, brown belt, brown boots, blue cap': [P('Tops', 'button-up shirt', '#9db3c9', { name: 'Chambray shirt' }), P('Bottoms', 'jeans', '#1e2433', { name: 'Raw denim wide jeans', fit: 2 }), P('Shoes', 'boots', '#7a5236'), P('Accessories', 'belt', '#7a5236'), P('Accessories', 'baseball cap', '#2f5fb5')],
  'Orange long sleeve, tan carpenter pants, wheat Timbs': [P('Tops', 'long sleeve tee', '#f28a2a', { name: 'Orange Harley long sleeve', pattern: 'graphic', accents: ['#1b1a19'] }), P('Bottoms', 'pants', '#b07a3e', { name: 'Tan carpenter pants', fit: 2 }), P('Shoes', 'boots', '#c08a3e', { name: 'Wheat Timberland boots' }), P('Accessories', 'chain necklace', '#c9a54a')],
  'Navy wool zip jacket, blue striped oxford, cream wide pants, brown loafers, suede bag': [P('Layers', 'jacket', '#1e2233', { name: 'Navy wool zip jacket', material: 'wool', fit: 2 }), P('Tops', 'button-up shirt', '#a9c3e0', { name: 'Blue striped oxford', pattern: 'allover' }), P('Bottoms', 'pants', '#dcd6ca', { name: 'Cream wide pants', fit: 2 }), P('Shoes', 'loafers', '#5b3424'), P('Accessories', 'crossbody bag', '#5b3a2a', { name: 'Brown suede bag', material: 'suede' })],
  'Graphic tee, dark flannel, black jacket, camo cargos, red sneakers': [P('Layers', 'jacket', '#1b1a19'), P('Layers', 'flannel overshirt', '#2f2d32', { pattern: 'allover' }), P('Tops', 't-shirt', '#2f2f2f', { name: 'Graphic tee', pattern: 'graphic' }), P('Bottoms', 'cargo pants', '#6d5438', { name: 'Camo cargo pants', pattern: 'allover' }), P('Shoes', 'sneakers', '#b11317')]
};
  for (const [name, ps] of Object.entries(FAVS2)) assert.ok(m.bestMode(ps)?.score != null, `favorite fit rejected: ${name} (${m.whyNot(ps)?.note})`);
  for (const k of ['Carhartt over denim jacket, white tee, olive cargos, tassel loafers, tan cap', 'Olive flight jacket over denim jacket, white tee, light jeans, brown belt, red cap'])
    assert.ok(m.stackOk(FAVS2[k]), `Today can stack: ${k}`);
  assert.ok(!m.proportion(FAVS2['Olive Detroit jacket, white tee, ecru wide jeans, brown boots, blue cap']).list.some(([v]) => v < 0), 'brown boots ground wide jeans');
  // v6.53: with your style rules on too
  m.setTaste({ rules: true }); for (const [name, ps] of Object.entries(FAVS2)) assert.ok(m.bestMode(ps)?.score > 0, `your style rules reject a favorite: ${name} (${m.whyNot(ps)?.note})`); m.setTaste({});
  console.log('your 21 more favorite fits pass'); }

// Not for me › Too busy: busy looks drop, calm ones don't (2026-11-18)
{ const m = await import('./match.js');
  const mk = (id, cat, kind, color, x = {}) => ({ id, name: kind, cat, kind, color, fit: 1, vibe: 'casual', ...x });
  const calm = [mk('t', 'Tops', 't-shirt', '#f2f2f0'), mk('j', 'Bottoms', 'jeans', '#1c1c1c'), mk('s', 'Shoes', 'sneakers', '#f4f4f2')];
  const busy = [mk('g', 'Tops', 't-shirt', '#c0392b', { pattern: 'graphic', accents: ['#e9c548'] }), mk('l', 'Layers', 'jacket', '#2f5fb5'), mk('c', 'Bottoms', 'cargo pants', '#5c5b48', { name: 'Camo pants', pattern: 'allover' }), mk('s2', 'Shoes', 'sneakers', '#e2782c'), mk('h', 'Accessories', 'baseball cap', '#3f7a52'), mk('ch', 'Accessories', 'chain necklace', '#c0c0c0')];
  const sc = ps => Math.max(...['classic', 'street', 'combos', 'formula', 'complementary', 'analogous', 'triadic'].map(k => m.scoreOutfit(ps, k)?.score ?? -99));
  const b0 = sc(busy), c0 = sc(calm); m.setTaste({ busyBias: 0.6 }); const b1 = sc(busy), c1 = sc(calm); m.setTaste();
  assert.ok(b1 < b0 - 1, `busy look drops when you say too busy (${b0.toFixed(1)} → ${b1.toFixed(1)})`); assert.equal(c1, c0, 'a calm look is untouched');
  console.log('too busy ok'); }

// Names vs colors (v5.60): a color word in the name the saved color disagrees with gets a one-tap fix; a strong blue saved as navy is asked once
{ const { readFileSync } = await import('node:fs'), m = await import('./match.js'), src = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
  const { nameColor, brightNavy } = new Function('colorName', 'hexToHsl', src.slice(src.indexOf('const NAME_COLORS'), src.indexOf('const issueOf')) + '; return { nameColor, brightNavy };')(m.colorName, m.hexToHsl);
  assert.equal(nameColor({ name: 'Black vest', color: '#7d7b78' }), 'black', 'black vest saved grey');
  assert.equal(nameColor({ name: 'Essentials cream tee', color: '#5c5b38' }), 'cream', 'cream tee saved olive');
  assert.equal(nameColor({ name: 'Old Navy burgundy flannel', color: '#6b1e2a' }), null, 'Old Navy is a brand');
  assert.equal(nameColor({ name: 'Red graphic white tee', color: '#f6f5f1' }), null, 'any color word that matches is enough');
  assert.equal(nameColor({ name: 'Baseball cap', color: '#16286d' }), null, 'no color word, no flag');
  assert.ok(brightNavy({ color: '#16286d' }), 'royal cap in shade'); assert.ok(!brightNavy({ color: '#1e2a45' }), 'real navy stays navy'); assert.ok(!brightNavy({ color: '#14274b' }), 'dark navy polo stays navy');
  console.log('name colors ok'); }

// Which one should I buy (v5.63): a second pair of black trousers loses to a first grey pair; the reason says why
{ const m = await import('./match.js'), mk = (id, cat, kind, color, x = {}) => ({ id, cat, kind, color, name: `${kind} ${id}`, vibe: 'casual', fit: 1, ...x });
  const items = [mk('t1', 'Tops', 't-shirt', '#f2f2f0'), mk('t2', 'Tops', 't-shirt', '#1c1c1c'), mk('t3', 'Tops', 't-shirt', '#5c5b33'), mk('t4', 'Tops', 'button-up shirt', '#9cc3e6'),
    mk('b1', 'Bottoms', 'trousers', '#1b1a19'), mk('b2', 'Bottoms', 'jeans', '#4d6a8c'), mk('s1', 'Shoes', 'sneakers', '#f4f4f2'), mk('s2', 'Shoes', 'loafers', '#1a1a1a')];
  const cand = c => ({ id: 'buy:' + c, cat: 'Bottoms', kind: 'trousers', vibe: 'formal', color: m.SWATCHES[c], name: `${c} dress pants` });
  const [first, second] = m.compareBuys(items, [cand('black'), cand('grey')]);
  assert.equal(first.cname, 'grey', `grey beats a second black (${first.value} vs ${second.value})`); assert.equal(second.twins.length, 1, 'the black trousers you own are the twin');
  assert.match(second.why, /you have this: your black trousers already make these looks/); assert.equal(m.roleOf({ kind: 'trousers', name: 'Denim dress pants' }), 'trousers', 'the type wins over a color word');
  const next = m.nextBasics(items, { avoid: ['white'] }), types = Object.keys(m.BASICS);
  assert.ok(next.length && next.every(r => types.some(t => m.BASICS[t][3].includes(r.cname) && r.ghost.name.toLowerCase().endsWith(t))), 'only basics, in their usual colors');
  assert.ok(!next.some(r => r.ghost.name === 'Black dress pants'), 'skips what you own'); assert.ok(!next.some(r => r.cname === 'white'), 'skips colors you avoid');
  assert.ok(!next.some(r => /sage|rust|teal/.test(r.cname) && r.ghost.cat === 'Accessories'), 'no sage caps');
  console.log('which one ok'); }

// A pile in one photo (v5.63): three pieces apart are three boxes; a pair of shoes a few pixels apart is one
{ const { pileBoxes } = await import('./cutout.js'), w = 200, h = 100, a = new Uint8Array(w * h), fill = (x0, y0, x1, y1) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) a[y * w + x] = 255; };
  fill(5, 5, 60, 60); fill(80, 10, 120, 70); fill(150, 20, 165, 50); fill(168, 20, 183, 50); fill(100, 95, 101, 96);
  const b = pileBoxes(a, w, h);
  assert.equal(b.length, 3, `3 pieces, got ${b.length}`); assert.deepEqual(b[2], { x: 150, y: 20, w: 33, h: 30 }, 'the shoe pair is one box'); assert.equal(b[0].x, 5, 'reading order');
  console.log('pile split ok'); }

// Dress shoes with cargos (v5.63): patent loafers on cargo pants lose points; the same loafers with trousers don't
{ const m = await import('./match.js'), mk = (id, cat, kind, color, x = {}) => ({ id, cat, kind, color, name: `${kind} ${id}`, vibe: 'casual', fit: 1, ...x });
  const tee = mk('t', 'Tops', 't-shirt', '#f2f2f0'), loaf = mk('s', 'Shoes', 'loafers', '#1a1a1a', { name: 'Black patent loafers' });
  const bad = m.style([tee, mk('b', 'Bottoms', 'cargo pants', '#5c5b33'), loaf]), ok = m.style([tee, mk('b2', 'Bottoms', 'trousers', '#5c5b33'), loaf]);
  assert.ok(bad.some(([v, n]) => v < 0 && /too dressy/.test(n)), 'loafers + cargos flagged'); assert.ok(!ok.some(([, n]) => /too dressy/.test(n)), 'loafers + trousers fine');
  console.log('dress shoes ok'); }

// Buy next (v5.65): no cargos at all gets a push as a new kind of outfit; with tan trousers, black beats a near shade like camel
{ const m = await import('./match.js'), mk = (id, cat, kind, color, x = {}) => ({ id, cat, kind, color, name: `${kind} ${id}`, vibe: 'casual', fit: 1, ...x });
  const base = [mk('t1', 'Tops', 't-shirt', '#f2f2f0'), mk('t2', 'Tops', 't-shirt', '#1c1c1c'), mk('t3', 'Tops', 't-shirt', '#5c5b33'), mk('j', 'Bottoms', 'jeans', '#4d6a8c'), mk('s1', 'Shoes', 'sneakers', '#f4f4f2')];
  const tan = [...base, mk('tan', 'Bottoms', 'trousers', '#c8a97e')];
  const [first] = m.compareBuys(tan, ['camel', 'black'].map(c => m.basicPiece('dress pants', c)));
  assert.equal(first.cname, 'black', 'black over camel when you own tan'); assert.match(first.why, /a change from your/);
  const cargo = m.buyValue(base, m.basicPiece('cargo pants', 'olive')), more = m.buyValue([...base, mk('c', 'Bottoms', 'cargo pants', '#1b1a19')], m.basicPiece('cargo pants', 'olive'));
  assert.ok(cargo.newKind && cargo.value > more.value, 'first cargos rank above a second pair'); assert.ok(m.sameJob({ cat: 'Bottoms', kind: 'chinos' }, { cat: 'Bottoms', kind: 'trousers' }), 'chinos = trousers');
  { const boxy = [...tan, { id: 'bx', cat: 'Tops', kind: 't-shirt', name: 'White tee', color: '#f6f5f1', fit: 4 }];
    const [fitted] = m.compareBuys(boxy, [m.basicPiece('tee', 'white', 0)]), [any] = m.compareBuys(boxy, [m.basicPiece('tee', 'white')]);
    assert.ok(!fitted.twins.length && /no fitted tees yet/.test(fitted.why), `a fitted white tee is new when yours are boxy: ${fitted.why}`); assert.ok(any.twins.some(p => p.id === 'bx'), 'any cut: the boxy one counts');
    assert.equal(m.tone({ cat: 'Bottoms', kind: 'jeans', color: '#2b3b57' }), 'dark wash', 'jeans are named by wash'); }
  console.log('buy next ok'); }

// Recommendation logic V2 (v5.73): warmth, one style scale, evidence beats rules, lighter accessory pairs, type:color taste, off-season buys, name pins
{ const m = await import('./match.js'), mk = (id, cat, kind, color, x = {}) => ({ id, cat, kind, color, name: `${kind} ${id}`, vibe: 'casual', fit: 1, ...x });
  const tee = mk('t', 'Tops', 't-shirt', '#f2f2f0'), flan = mk('f', 'Layers', 'flannel overshirt', '#6b1e2a'), hood = mk('h', 'Layers', 'hoodie', '#7d7b78'), coat = mk('c', 'Layers', 'coat', '#1b1a19'),
    pants = mk('p', 'Bottoms', 'jeans', '#2b3b57'), kicks = mk('s', 'Shoes', 'sneakers', '#f6f5f1'), polo = mk('po', 'Tops', 'knit polo', '#1e2a45'), boots = mk('b', 'Shoes', 'work boots', '#5b3e2a');
  assert.ok(m.lookWarmth([tee, flan]) < m.warmthFor(-5)[0], 'tee + flannel is not enough at -5');
  const cold = m.today([tee, flan, hood, coat, pants, kicks], { t: -5, n: 4, rand: m.seeded(3) });
  assert.ok(cold.length && cold.every(o => o.items.includes(coat)), 'below 5° every look has the coat when you own one');
  // v5.76: one coat in a closet full of jackets shows up, but not on every card
  const many = [...'abcdefgh'].flatMap((x, i) => [mk('t' + x, 'Tops', 't-shirt', ['#f2f2f0', '#1b1a19', '#7d7b78', '#2b3b57'][i % 4]), mk('j' + x, 'Layers', ['coach jacket', 'work jacket', 'bomber jacket', 'track jacket'][i % 4], ['#544f48', '#1b1a19', '#c7af8d', '#6b1e2a'][i % 4]), mk('h' + x, 'Layers', 'hoodie', ['#7d7b78', '#1b1a19'][i % 2])]);
  const deck = m.today([...many, coat, pants, mk('p2', 'Bottoms', 'cargo pants', '#1b1a19'), mk('p3', 'Bottoms', 'chinos', '#c7af8d'), kicks, boots], { t: 3, n: 12, rand: m.seeded(5) }), withCoat = deck.filter(o => o.items.includes(coat)).length;
  assert.ok(deck.length >= 8 && withCoat >= 1 && withCoat <= 3, `one coat on 1 to 3 cards at 3°, not all ${deck.length}: ${withCoat}`);
  const hot = m.forWeather([polo, boots, hood, tee], 28); assert.ok(hot.includes(polo) && hot.includes(boots) && !hot.includes(hood), 'hot: knit polo and boots stay, hoodie goes');
  assert.equal(m.dress(mk('x', 'Layers', 'flannel overshirt', '#6b1e2a', { name: 'Flannel button-up' })), 1, 'a flannel button-up is everyday');
  // one scale: a look full of streetwear tags can't outscore the same look in Classic by more than the cap
  const st = x => ({ ...x, vibe: 'streetwear' }), sw = [st(tee), st(pants), st(kicks)];
  assert.ok(m.scoreOutfit(sw, 'street').score - m.scoreOutfit([tee, pants, kicks], 'classic').score < 2, 'streetwear tags capped');
  // evidence: a look you wore twice comes back even if a rule blocks it
  const two = [tee, mk('t2', 'Tops', 'button-up shirt', '#9cc3e6'), mk('f2', 'Layers', 'flannel overshirt', '#22402c'), pants, kicks];
  m.setTaste(); const blocked = m.bestMode(two)?.score == null;
  m.setTaste({ trusted: [two.map(p => p.id)] }); assert.ok(!blocked || m.bestMode(two)?.score != null, 'trusted look is never blocked'); m.setTaste();
  // accessory pairs count half
  const cap = mk('k', 'Accessories', 'baseball cap', '#1b1a19'), plain = m.scoreOutfit([tee, pants, kicks, cap], 'classic').score;
  m.setTaste({ liked: [['k', 'p']] }); const accLift = m.scoreOutfit([tee, pants, kicks, cap], 'classic').score - plain;
  m.setTaste({ liked: [['t', 'p']] }); const clothLift = m.scoreOutfit([tee, pants, kicks, cap], 'classic').score - plain; m.setTaste();
  assert.ok(accLift > 0 && accLift < clothLift, 'a cap pair lifts less than a tee + pants pair');
  // type:color taste carries over to a new piece
  const tee2 = { ...tee, id: 'new' }, before = m.scoreOutfit([tee2, pants, kicks], 'classic').score;
  m.setTaste({ likedKinds: [m.kindTokens([tee, pants, kicks])] }); assert.ok(m.scoreOutfit([tee2, pants, kicks], 'classic').score > before, 'a new white tee gets the old one\'s taste'); m.setTaste();
  // off-season: shorts wait in November, not in April
  const nov = m.buyValue([tee, pants, kicks], m.basicPiece('shorts', 'beige'), { month: 11 }), apr = m.buyValue([tee, pants, kicks], m.basicPiece('shorts', 'beige'), { month: 4 });
  assert.ok(nov.later && nov.value < apr.value, 'shorts rank lower in November');
  // v6.28: a hat is judged in a full outfit (with shoes); before, every hat color scored 0 and the app said none go well
  const capBuy = m.buyValue([tee, pants, kicks], m.basicPiece('cap', 'red'));
  assert.ok(capBuy.q > 0 && capBuy.value > 0, 'a red cap scores with a tee, pants and shoes');
  // a picked name wins
  m.setTaste({ pins: [['#8a4a2a', 'brown']] }); assert.equal(m.colorName('#8a4a2a'), 'brown', 'pinned name'); m.setTaste(); assert.notEqual(m.colorName('#8a4a2a'), undefined);
  // v5.77: a flannel under a work jacket is a layer, not two jackets; two knits still are too bulky
  const wj = mk('wj', 'Layers', 'work jacket', '#c7af8d'), qz = mk('qz', 'Layers', 'quarter zip', '#7d7b78'), sw2 = mk('sw', 'Layers', 'sweater', '#544f48');
  assert.ok(!m.proportion([tee, flan, wj, pants, kicks]).veto, 'tee + flannel + work jacket is fine');
  assert.ok(m.proportion([tee, hood, sw2, pants, kicks]).veto, 'hoodie + sweater is too bulky');
  // Today only stacks three the ways you wear it: no polo or button-up under, no flannel over a hoodie
  assert.ok(m.stackOk([tee, flan, wj, pants]), 'tee + flannel + jacket');
  // v5.84 (your notes): no hoodie with something over it in a stack, no jersey as the base, no track jacket on top; no jersey or button-up under a flannel
  const jer = mk('je', 'Tops', 'jersey', '#2c2e31'), trk = mk('tr', 'Layers', 'track jacket', '#312e33'), bu = mk('bu', 'Tops', 'button-up shirt', '#e7ecf5');
  assert.ok(!m.stackOk([tee, hood, wj, pants]) && !m.stackOk([jer, flan, wj, pants]) && !m.stackOk([tee, flan, trk, pants]), 'only tee + flannel + jacket stacks');
  assert.ok(!m.stackOk([jer, flan, pants]) && !m.stackOk([bu, flan, pants]) && m.stackOk([jer, wj, pants]) && m.stackOk([tee, flan, pants]), 'no jersey or button-up under a flannel');
  assert.ok(!m.stackOk([polo, qz, wj, pants]) && !m.stackOk([mk('cs', 'Tops', 'short sleeve button-up', '#3f7a52'), qz, wj, pants]) && !m.stackOk([tee, hood, flan, pants]), 'no collar under a stack, no flannel over a hoodie');
  // the same jacket never lands on two cards in a row; moods move the deck
  const d2 = m.today([...many, pants, mk('p2', 'Bottoms', 'cargo pants', '#1b1a19'), mk('p3', 'Bottoms', 'chinos', '#c7af8d'), kicks, boots], { t: 8, n: 12, rand: m.seeded(9) }), L = o => o.items.filter(p => p.cat === 'Layers');
  assert.ok(d2.every((o, k) => !k || !L(o).some(p => d2[k - 1].items.includes(p))), 'no layer back to back');
  // a favorite comes back as a riff: its top half, new pants or shoes
  const fv = m.today([...many, pants, mk('p2', 'Bottoms', 'cargo pants', '#1b1a19'), mk('p3', 'Bottoms', 'chinos', '#c7af8d'), kicks, boots], { t: 15, n: 12, rand: m.seeded(9), favs: [[many[0], many[1], pants, kicks]] });
  // v5.91: a favorite comes back as saved (proven, card 3 since v5.92) when today allows it, else as a riff with new pants and shoes
  assert.ok(fv.some(o => o.items.includes(many[0]) && o.items.includes(many[1]) && (o.note?.startsWith('A favorite') || o.proven)), 'a favorite comes back');
  assert.ok(!fv[0].proven && !fv[0].note?.startsWith('A favorite') && fv.some(o => o.proven && o.items.length === 4), 'a new idea opens the deck, the proven look comes later');
  const fv2 = m.today([...many, pants, mk('p2', 'Bottoms', 'cargo pants', '#1b1a19'), mk('p3', 'Bottoms', 'chinos', '#c7af8d'), kicks, boots], { t: 15, n: 12, rand: m.seeded(9), favs: [[many[0], many[1], pants, kicks]], recent: new Set([[many[0], many[1], pants, kicks].map(p => p.id).sort().join()]) });
  assert.ok(!fv2.some(o => o.proven), 'a look worn in the last 2 weeks waits');
  // v5.83: on all clothes, every card stays inside one of your collections (cargos + boots never meet chinos + sneakers); a piece in none fits any
  const p2 = mk('p2', 'Bottoms', 'cargo pants', '#1b1a19'), p3 = mk('p3', 'Bottoms', 'chinos', '#c7af8d'), ca = [...many.map(p => p.id), 'p2', boots.id], cb = [...many.map(p => p.id), 'p3', kicks.id];
  const dc = m.today([...many, pants, p2, p3, kicks, boots], { t: 15, n: 4, rand: m.seeded(5), colls: [ca, cb] }), inC = o => [ca, cb].some(c => o.items.every(p => p === pants || c.includes(p.id)));
  assert.ok(dc.length && dc.every(inC), 'every card inside one collection');
  // v5.86: on a cold day one warm jacket can't take the deck (the green puffer on 10 of 12 cards in casual), and the deck stays full
  const puff = mk('pf', 'Layers', 'puffer jacket', '#5f6b45'), jk = [1, 2, 3, 4, 5].map(i => mk('j' + i, 'Layers', 'jacket', ['#1b1a19', '#c7af8d', '#7d7b78', '#2b3b57', '#5b3e2a'][i - 1]));
  const tees = [...Array(14)].map((_, i) => mk('tt' + i, 'Tops', 't-shirt', ['#f2f2f0', '#1b1a19', '#7d7b78'][i % 3]));
  const dk = m.today([...tees, puff, ...jk, pants, p2, p3, mk('p4', 'Bottoms', 'trousers', '#7d7b78'), kicks, boots, mk('s3', 'Shoes', 'sneakers', '#1b1a19'), mk('s4', 'Shoes', 'boots', '#1b1a19')], { t: 2, n: 12, rand: m.seeded(4) });
  assert.ok(dk.length === 12 && dk.filter(o => o.items.includes(puff)).length <= 3, `one coat can't take a cold deck (${dk.filter(o => o.items.includes(puff)).length} of ${dk.length})`);
  // v5.87: a sporty hoodie over dress pants is two dress codes; a cap that repeats a color scores; a camo set is one print; metal is never a color
  const athHood = mk('ah', 'Layers', 'hoodie', '#2550af', { vibe: 'athletic' }), dressP = mk('dp', 'Bottoms', 'trousers', '#1b1a19', { vibe: 'formal', name: 'Dress pants' });
  assert.ok(m.style([tee, athHood, dressP, boots]).some(([v, n]) => v < 0 && /two dress codes/.test(n)), 'athletic hoodie + dress pants flagged');
  const redCap = mk('rc', 'Accessories', 'baseball cap', '#c8341f'), redTee = mk('rt', 'Tops', 't-shirt', '#c0392b');
  assert.ok(m.style([redTee, pants, kicks, redCap]).some(([v, n]) => v > 0 && /cap picks up/.test(n)), 'red cap with a red tee');
  const camoS = mk('cs2', 'Tops', 'button-up shirt', '#6b6a4a', { name: 'Camo shirt', pattern: 'allover' }), camoP = mk('cp2', 'Bottoms', 'cargo pants', '#6b6a4a', { name: 'Camo cargo pants', pattern: 'allover' });
  assert.ok(m.style([camoS, camoP, boots]).some(([v, n]) => v > 0 && /set/.test(n)), 'camo on camo is a set');
  const gold = mk('gc', 'Accessories', 'chain necklace', '#e9c548', { material: 'gold' });
  assert.ok(m.isMetal(gold) && m.tone(gold) === 'gold' && m.materialsFor(gold).includes('silver') && !m.materialsFor(gold).includes('cotton'), 'a gold chain is metal, offered metals');
  assert.equal(m.bestMode([tee, pants, kicks, gold])?.score != null, m.bestMode([tee, pants, kicks])?.score != null, 'a gold chain never blocks a look');
  // v5.84: after a shuffle, the tops you just saw sit out (while enough are left)
  const big = [...many, ...many.map(p => ({ ...p, id: p.id + 'b' })), pants, p2, p3, kicks, boots], d1 = m.today(big, { t: 15, n: 4, rand: m.seeded(2) });
  const seenT = new Set(d1.flatMap(o => o.items.map(p => p.id))), d3 = m.today(big, { t: 15, n: 4, rand: m.seeded(3), shown: seenT });
  assert.ok(d3.length && d3.every(o => !o.items.some(p => p.cat === 'Tops' && seenT.has(p.id))), 'shuffle brings new tops');
  // v5.95 light and dark (@andrewpolo_): the sandwich, dark dark light, all light with a dark cap, all dark needs texture; new combos
  { const S = m.SWATCHES, n = ps => m.style(ps).map(([, t]) => t).join(' | '), mk5 = (id, cat, kind, color, extra) => mk(id, cat, kind, color, extra);
    const wTee = mk5('a1', 'Tops', 't-shirt', S.white), cTee = mk5('a2', 'Tops', 't-shirt', S.cream), bTr = mk5('a3', 'Bottoms', 'trousers', S.black), wSn = mk5('a4', 'Shoes', 'sneakers', S.white);
    const bTee = mk5('a5', 'Tops', 't-shirt', S.black), bLo = mk5('a6', 'Shoes', 'loafers', S.black), stCh = mk5('a7', 'Bottoms', 'chinos', S.beige), lgTr = mk5('a8', 'Bottoms', 'trousers', S['light grey']);
    assert.match(n([wTee, bTr, wSn]), /White t-shirt and shoes sandwich the black trousers/, 'color sandwich');
    assert.match(n([cTee, bTr, wSn]), /Light, dark, light: the sandwich/, 'light/dark sandwich');
    assert.match(n([bTee, bTr, wSn]), /Dark, dark, light: one light piece breaks it up/, 'dark dark light');
    assert.match(n([bTee, lgTr, mk5('a9', 'Shoes', 'boots', S.brown)]), /Dark, light, dark: the sandwich/, 'dark top, light pants, dark boots');
    assert.match(n([wTee, lgTr, mk5('b1', 'Shoes', 'sneakers', S.cream), mk5('b2', 'Accessories', 'baseball cap', S.black)]), /All light, a dark cap anchors it/, 'all light, dark cap');
    assert.ok(!/All dark/.test(n([bTee, bTr, bLo])) && /All dark, the textures do the work/.test(n([mk5('b3', 'Tops', 'sweater', S.black, { material: 'knit' }), mk5('b4', 'Bottoms', 'trousers', S.black, { material: 'wool' }), bLo])), 'all dark needs texture');
    assert.match(m.combo([mk5('b5', 'Tops', 't-shirt', S.black), stCh, mk5('b6', 'Shoes', 'boots', S.brown)]).label, /chessboard/, 'black, beige, brown');
    assert.ok(n([bTee, stCh, bLo]).includes('sandwich'), 'dark tee and loafers sandwich beige chinos');
    assert.match(n([mk5('c1', 'Tops', 't-shirt', S.red), mk5('c2', 'Bottoms', 'jeans', S.denim), wSn]), /Red t-shirt is the centerpiece/, 'loud color up top, quiet below');
    assert.ok(!/centerpiece/.test(n([wTee, mk5('c3', 'Bottoms', 'trousers', S.red), wSn])), 'loud pants are not a centerpiece up top');
    // v5.97: a tee over a thermal, whichever was picked first
    const th = mk5('t1', 'Tops', 'thermal shirt', S.black), by = m.bySlot([wTee, th]);
    assert.ok(by.Tops === th && by.Layers === wTee, 'the thermal goes under the tee');
    assert.ok(m.stacksOver(wTee, th) && !m.stacksOver(th, wTee) && !m.stacksOver(wTee, bTee), 'a tee stacks over a thermal, not over another tee');
    // v6.46: the only shoes in a capsule, marked "show less", still go on every card (the golf capsule made 1 look)
    { let x = 7; const rand = () => (x = (x * 16807) % 2147483647) / 2147483647, sh = { ...mk5('g9', 'Shoes', 'golf shoes', S.white), rate: -1 };
      const ps = [mk5('g0', 'Tops', 't-shirt', S.black), mk5('g1', 'Tops', 'polo', S.white), mk5('g2', 'Tops', 'polo shirt', S.navy), mk5('g3', 'Bottoms', 'trousers', S.beige), mk5('g4', 'Bottoms', 'chinos', S.denim), sh];
      assert.ok(m.today(ps, { n: 5, rand }).length >= 3, 'one show-less pair of shoes does not cap the deck at one look'); }
    // v6.46: a waffle thermal crewneck under a tee is a normal look, not a 'doesn't go over' miss
    const wc = mk5('t2', 'Tops', 'waffle thermal crewneck', S.black);
    assert.ok(!m.proportion([wTee, wc]).list.some(([, n]) => /doesn't go over|too bulky/.test(n)), 'a tee over a waffle thermal crewneck is fine');
    assert.ok(m.underTop({ cat: 'Tops', kind: 'turtle neck', name: 'Black turtle neck' }), 'v6.03: a "turtle neck" (with a space) goes under a tee too');
    // v5.99: peach + a muted teal reads as opposites (38° off); red + a muted green doesn't; a tee tagged formal doesn't block streetwear
    const pch = mk5('p1', 'Bottoms', 'sweatpants', '#f4b48c'), teal = mk5('p2', 'Layers', 'puffer jacket', '#3a7264');
    assert.ok(m.scoreOutfit([wTee, teal, pch, wSn], 'complementary') != null, 'peach and a teal puffer are opposites');
    assert.equal(m.scoreOutfit([wTee, mk5('p3', 'Tops', 'button-up shirt', '#c0392b'), mk5('p4', 'Bottoms', 'track pants', '#3f7a52'), wSn], 'complementary'), null, 'red and green are not');
    assert.ok(m.scoreOutfit([{ ...wTee, vibe: ['formal'] }, mk5('p5', 'Bottoms', 'sweatpants', S.black, { vibe: ['streetwear'] }), wSn], 'street') != null, 'a dressy-tagged tee still works as streetwear'); }
    // v6.05 QA fixes
  { const S = m.SWATCHES, mk5 = (id, cat, kind, color) => ({ id, cat, kind, name: id, color, fit: 1 }), wTee = mk5('q0', 'Tops', 't-shirt', S.white), bTr = mk5('q4', 'Bottoms', 'trousers', S.black), wSn = mk5('q5', 'Shoes', 'sneakers', S.white);
    const hd = mk5('q1', 'Layers', 'hoodie', S.black), fl = mk5('q2', 'Tops', 'flannel shirt', S.brown), by5 = m.bySlot([wTee, hd, fl]);
    assert.equal(by5.Outer, hd, 'v6.05: an open flannel goes under the hoodie, not over it');
    assert.ok(m.possibilities([wTee, fl, bTr, wSn, mk5('q3', 'Shoes', 'boots', S.black)], [wTee, fl]).every(o => o.items.includes(wTee) && o.items.includes(fl)), 'v6.05: two picked tops both stay in every possibility');
    assert.ok(m.warmth({ cat: 'Layers', kind: 'puffer vest' }) < m.warmth({ cat: 'Layers', kind: 'puffer jacket' }) && m.level({ cat: 'Layers', kind: 'sweater vest' }) === 2, 'v6.05: a puffer vest is not a coat, a sweater vest is a knit');
    assert.ok(Number.isFinite(m.colorDist(undefined, S.black)), 'v6.05: a piece with no color does not crash scoring');
    // v6.12: a tie only with a collared shirt
    const tie = mk5('r1', 'Accessories', 'tie', S.burgundy ?? '#6d2232'), tn = mk5('r2', 'Tops', 'turtleneck', S.black), bu = mk5('r3', 'Tops', 'button-up shirt', S.white);
    assert.ok(m.proportion([tn, bTr, wSn, tie]).veto, 'v6.12: a tie with a turtleneck is vetoed');
    assert.ok(m.proportion([wTee, bTr, wSn, tie]).veto, 'v6.12: a tie with a tee is vetoed');
    assert.ok(!m.proportion([bu, bTr, wSn, tie]).veto, 'v6.12: a tie with a button-up is fine');
    assert.ok(!m.proportion([wTee, bTr, wSn, { ...mk5('r4', 'Accessories', 'bandana', S.black), name: 'Tie-dye bandana' }]).veto, 'v6.12: tie-dye is not a tie');
    // v6.13: work pants are everyday, pale pink is pink
    const d874 = { ...mk5('r5', 'Bottoms', 'chinos', S.beige), name: 'Dickies 874' }, hd2 = mk5('r6', 'Layers', 'hoodie', S.black);
    assert.equal(m.dress(d874), 1, 'v6.13: Dickies 874 typed as chinos is everyday');
    assert.ok(!m.lookRules({ items: [wTee, hd2, d874, wSn] }).some(n => /two dress codes/.test(n)), 'v6.13: a hoodie over 874s is not two dress codes');
    assert.equal(m.dress(mk5('r7', 'Bottoms', 'chinos', S.beige)), 2, 'plain chinos stay dressy');
    for (const [hex, want] of [['#f5dde2', 'pink'], ['#f7e3e8', 'pink'], ['#f0b6c4', 'pink'], ['#f6f5f1', 'white'], ['#f7efef', 'white'], ['#ffffff', 'white'], ['#f0e1e4', 'pink'], ['#f1eaed', 'white'], ['#e7ecf5', 'white'], ['#d8e6f7', 'light blue'], ['#c0392b', 'red']]) assert.equal(m.colorName(hex), want, `v6.13: ${hex} is ${want}`);
    // v6.14: material choices limited by type, and the odd ones flagged
    assert.deepEqual(m.matsForKind('jeans'), ['denim']);
    assert.equal(m.matsForKind('t-shirt')[0], 'cotton'); assert.equal(m.matsForKind('boots shoe')[0], 'leather'); assert.equal(m.matsForKind('slippers shoe')[0], 'leather'); assert.equal(m.matsForKind('mystery'), null);
    assert.ok(m.oddMaterial({ cat: 'Tops', kind: 't-shirt', material: 'suede' }), 'a suede tee is odd');
    assert.ok(m.oddMaterial({ cat: 'Shoes', kind: 'boots', material: 'linen' }), 'linen boots are odd');
    assert.ok(!m.oddMaterial({ cat: 'Tops', kind: 't-shirt', material: 'cotton' }), 'a cotton tee is fine');
    assert.ok(!m.oddMaterial({ cat: 'Accessories', kind: 'cap', material: 'suede' }), 'accessories are never flagged');
    assert.ok(!m.oddMaterial({ cat: 'Tops', kind: 'mystery', material: 'silk' }), 'an unknown type is never flagged');
  }
  console.log('logic v2 ok'); }

// v6.30: Share my sizes sends clothing sizes and notes, never height or weight
{ const { readFileSync } = await import('node:fs'), html = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
  const src = html.slice(html.indexOf('const MEASURE = ['), html.indexOf('\n', html.indexOf('const sizesText = ')));
  const sizesText = new Function(`${src}; return sizesText;`)();
  const t = sizesText({ top: 'L', ring: ' 10 ', height: `5'10"`, weight: '170 lb', belt: '' });
  assert.ok(t.includes('Shirt size: L') && t.includes('Ring size: 10'), 'sizes are in the shared text');
  assert.ok(!/170|5'10|Height|Weight|Belt/.test(t), 'height, weight and empty sizes stay out');
  assert.equal(sizesText({}), 'My sizes', 'nothing filled in shares nothing'); }

// v6.32: Accessory check's answers (pairs marked fit) teach but don't count as Pair check answers or points
{ const pr = await import('./progress.js'), now = Date.now(), today = pr.dayKey(now);
  const td = pr.trainDays({ pairs: [{ at: now }, { at: now, fit: 1 }, { at: now, fit: 1 }], taught: [{ t: 'outfit', at: now }] }, today);
  assert.equal(td.by.pair, 1, 'fit pairs are not Pair check answers'); assert.equal(td.by.outfit, 1, 'an outfit answer counts once');
  assert.ok(pr.TASKS.outfit && pr.TASKS.acc, 'Outfit check and Accessory check are tasks');
  const pts = pr.points({ items: [], log: [], saved: [], pairs: Array.from({ length: 15 }, () => ({ at: now, fit: 1 })), taught: [] }, today);
  assert.equal(pts.byDay[today] ?? 0, 0, 'fit pairs earn no points'); }
// v6.31: the fits worker job skips looks you already answered
{ const { jobs } = await import('./looks-worker.js'), r = jobs.fits({ items: many, t: 15, season: null, n: 5, seed: 7, known: [] });
  assert.ok(Array.isArray(r.decks), 'fits returns looks');
  if (r.decks.length) { const k = [...r.decks[0]].sort().join(), r2 = jobs.fits({ items: many, t: 15, season: null, n: 5, seed: 7, known: [k] });
    assert.ok(!r2.decks.some(ids => [...ids].sort().join() === k), 'an answered look is not asked again'); } }
// v6.33: a quiz round spreads out: no top, layer or pants on two cards while the closet has enough
{ const { jobs } = await import('./looks-worker.js'), byId = new Map(many.map(p => [p.id, p])), r = jobs.fits({ items: many, t: 15, season: null, n: 3, seed: 11, known: [] });
  const wear = r.decks.flatMap(ids => ids.map(id => byId.get(id)).filter(p => p && ['Tops', 'Layers', 'Bottoms'].includes(p.cat)).map(p => p.id));
  assert.equal(new Set(wear).size, wear.length, `no piece of clothing repeats in a quiz round (${wear.join(' ')})`); }
// v6.34: a belt on a white store photo. The model dropped the buckle's bottom bar and kept the white inside the loop:
// the backdrop key adds the bar back and clears the loop.
{ const { backdropOf, keyBackdrop } = await import('./cutout.js'), w = 60, h = 60, d = new Uint8ClampedArray(w * h * 4).fill(255);
  const ring = (x, y) => x >= 15 && x < 45 && y >= 10 && y < 50 && !(x >= 20 && x < 40 && y >= 15 && y < 45);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const p = (y * w + x) * 4;
    if (ring(x, y)) { d[p] = d[p + 1] = d[p + 2] = 40; }
    d[p + 3] = (ring(x, y) && y < 40) || (x >= 20 && x < 40 && y >= 15 && y < 40) ? 255 : 0; }
  const bd = backdropOf(d, w, h); assert.ok(bd, 'a white store photo is a plain backdrop');
  keyBackdrop(d, w, h, bd.bg, bd.box);
  assert.equal(d[(47 * w + 30) * 4 + 3], 255, 'the dropped bottom bar comes back');
  assert.equal(d[(25 * w + 30) * 4 + 3], 0, 'the white inside the loop is cleared');
  const busy = new Uint8ClampedArray(w * h * 4); for (let i = 0; i < busy.length; i++) busy[i] = (i * 37) % 255; for (let p = 3; p < busy.length; p += 4) busy[p] = 0;
  assert.equal(backdropOf(busy, w, h), null, 'a real photo on a bedspread is left to the model'); }

// v6.49 jewelry: a black store backdrop counts, a button the model dropped doesn't come back, a chain's shadow on dark cloth goes,
// and the outline keeps the model's soft edge instead of stair steps
{ const { backdropOf, keyBackdrop, dropShadow, softEdge } = await import('./cutout.js'), w = 60, h = 60;
  const blk = new Uint8ClampedArray(w * h * 4); for (let p = 3; p < blk.length; p += 4) blk[p] = 255;
  for (let x = 0; x < w; x++) { blk[x * 4] = blk[x * 4 + 1] = blk[x * 4 + 2] = 30; }
  for (let p = 0; p < w * h; p++) blk[p * 4 + 3] = 0;
  assert.ok(backdropOf(blk, w, h)?.bg.every(v => v < 40), 'a black store photo is a plain backdrop, grey screenshot strip and all');
  const d = new Uint8ClampedArray(w * h * 4).fill(255);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, chain = x >= 10 && x < 20 && y >= 10 && y < 50, pill = x >= 40 && x < 55 && y >= 50 && y < 56;
    if (chain || pill) d[i] = d[i + 1] = d[i + 2] = 90; d[i + 3] = chain ? 255 : 0; }
  keyBackdrop(d, w, h, [255, 255, 255], [0, 0, w - 1, h - 1]);
  assert.equal(d[(53 * w + 47) * 4 + 3], 0, 'a "Find similar" button the model dropped stays dropped');
  const v = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, chain = x >= 20 && x < 26, shadow = x >= 26 && x < 30;
    const c = chain ? 220 : shadow ? 8 : 40; v[i] = v[i + 1] = v[i + 2] = c; v[i + 3] = chain || shadow ? 255 : 0; }
  assert.ok(dropShadow(v, w, h), 'a silver chain on dark velvet');
  assert.equal(v[(30 * w + 27) * 4 + 3], 0, 'its shadow goes'); assert.equal(v[(30 * w + 22) * 4 + 3], 255, 'the chain stays');
  const dark = new Uint8ClampedArray(v); for (let p = 0; p < w * h; p++) if (dark[p * 4 + 3]) dark[p * 4] = dark[p * 4 + 1] = dark[p * 4 + 2] = 45;
  assert.equal(dropShadow(dark, w, h), null, 'a black leather strap on dark cloth is left alone');
  const e = new Uint8ClampedArray(w * h * 4), model = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const p = y * w + x; model[p] = x < 29 ? 255 : x === 29 ? 180 : x === 30 ? 90 : 0; e[p * 4 + 3] = x < 30 ? 255 : 0; e[p * 4] = e[p * 4 + 1] = e[p * 4 + 2] = 200; }
  softEdge(e, w, h, model, null);
  assert.ok(e[(30 * w + 29) * 4 + 3] === 180 && e[(30 * w + 30) * 4 + 3] === 90, 'the outline takes the model\'s soft edge');
  assert.ok(e[(30 * w + 10) * 4 + 3] === 255 && e[(30 * w + 40) * 4 + 3] === 0, 'inside and outside stay as they were'); }

// v6.50: two chains on the same black backdrop are not the same photo; the same photo re-saved is
{ const { picDiff } = await import('./cutout.js'), shot = (x0) => { const g = new Float32Array(4096); for (let y = 8; y < 56; y++) for (let x = x0; x < x0 + 4; x++) g[y * 64 + x + Math.round((y - 32) ** 2 / 60)] = 210; return g; };
  const a = shot(12), again = a.map((v, i) => Math.max(0, v + (i * 7) % 3 - 1)), other = shot(16);
  assert.ok(picDiff(a, again) < 0.2, 'a photo re-saved still matches'); assert.ok(picDiff(a, other) >= 0.2, 'another thin chain on black does not'); }

// v6.51 jewelry cutouts, step by step on drawn shapes: bright shine stays, dark link sides come back, a stone keeps its black, a cropped
// necklace fades out at the top, screenshot bars are found, blur is told from sharp
{ const c = await import('./cutout.js'), w = 100, h = 100, n = w * h;
  const draw = (fn, W = w, H = h) => { const d = new Uint8ClampedArray(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const [v, a] = fn(x, y), i = (y * W + x) * 4; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = a; } return d; };
  const A = (d, x, y, W = w) => d[(y * W + x) * 4 + 3], full = [0, 0, w - 1, h - 1];
  // a polished bar on white: pure white shine that fades in, next to a hard-edged hole of the same size
  const bar = draw((x, y) => { const inn = x >= 20 && x < 80 && y >= 30 && y < 70; if (!inn) return [255, 0]; const s = Math.max(Math.abs(x - 35) - 3, Math.abs(y - 50) - 3, 0), hole = Math.abs(x - 65) < 5 && Math.abs(y - 50) < 5; return [hole ? 255 : Math.max(120, 255 - s * 8), 255]; });
  c.keyBackdrop(bar, w, h, [255, 255, 255], full);
  assert.equal(A(bar, 35, 50), 255, 'white shine on metal stays'); assert.equal(A(bar, 65, 50), 0, 'a real hole is still cleared');
  // a link on black: bright middle kept by the model, its dark side (40) dropped, pure black beside it
  const link = draw((x) => x >= 40 && x < 44 ? [210, 255] : x === 44 ? [40, 0] : [0, 0]); c.growOnBlack(link, w, h, [0, 0, 0]);
  assert.equal(A(link, 44, 50), 255, 'the dark side of a link comes back'); assert.equal(A(link, 45, 50), 0, 'the black next to it does not');
  // the model kept the whole black inside of a necklace; a small black stone on it stays
  const neck = draw((x, y) => x > 20 && x < 80 && y < 70 ? [x < 26 || x > 74 || y > 64 ? 210 : 0, 255] : Math.hypot(x - 50, y - 80) < 10 ? [Math.hypot(x - 50, y - 80) < 4 ? 0 : 210, 255] : [0, 0]); c.clearBlack(neck, w, h, [0, 0, 0]);
  assert.ok(A(neck, 50, 30) === 0 && A(neck, 22, 30) === 255 && A(neck, 50, 80) === 255, 'the black inside a necklace goes, a black stone stays');
  // black stone set in silver, on dark cloth: only the shadow that touches the outside goes
  const ring = draw((x, y) => { const r = Math.hypot(x - 50, y - 50); return r < 8 ? [8, 255] : r < 20 ? [220, 255] : x >= 70 && x < 74 && y > 45 && y < 55 ? [8, 255] : [30, 0]; }); assert.ok(c.dropShadow(ring, w, h));
  assert.equal(A(ring, 50, 50), 255, 'a black stone with metal round it stays'); assert.equal(A(ring, 72, 50), 0, 'the shadow outside goes');
  // the dark line round a chain cut from black: the darker the edge, the more see-through
  const rim = draw((x) => x >= 40 && x < 50 ? [x === 40 || x === 49 ? 40 : 220, 255] : [0, 0]); c.softEdge(rim, w, h, new Uint8Array(n), [0, 0, 0]);
  assert.ok(A(rim, 40, 50) < 90 && A(rim, 45, 50) === 255, 'no dark line round the chain');
  const crop = draw((x, y) => [200, x >= 48 && x < 52 && y < 80 ? 255 : 0]), whole = draw((x, y) => [200, x >= 48 && x < 52 && y >= 10 && y < 80 ? 255 : 0]);
  assert.ok(c.fadeTop(crop, w, h) && A(crop, 50, 0) < 30 && A(crop, 50, 40) === 255, 'a necklace cropped at the top fades in'); assert.ok(!c.fadeTop(whole, w, h) && A(whole, 50, 10) === 255, 'a whole one is left alone');
  // a phone screenshot: white bar with a clock, a black photo with a chain, then a tall white page with text and a full-width button
  const H = 220, sh = draw((x, y) => y >= 16 && y < 110 ? [Math.abs(x - 50) > 20 && Math.abs(x - 50) < 26 ? 210 : 0, 255] : y > 4 && y < 10 && x < 20 || y > 120 && y < 126 && x < 60 && x % 3 || y > 180 && y < 200 && x > 5 && x < 95 ? [30, 255] : [255, 255], w, H);
  assert.deepEqual(c.pictureBand(sh, w, H), { top: 18, bottom: 108 }, 'the picture inside a screenshot is found, not the longer page below it');
  assert.equal(c.pictureBand(draw((x, y) => [y < 120 ? 180 + (x * 7 + y * 3) % 40 : 60 + (x * 5 + y) % 50, 255], w, H), w, H), null, 'a tall photo of a wall and a floor is left whole');
  const crisp = new Float32Array(n), soft = new Float32Array(n); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { crisp[y * w + x] = x % 40 < 20 ? 40 : 200; const k = x % 40; soft[y * w + x] = 40 + 160 * (k < 20 ? k / 20 : 1 - (k - 20) / 20); }
  assert.ok(c.edgeSharp(crisp, w, h) > 0.5 && c.edgeSharp(soft.map(v => v), w, h) < 0.3, 'blurry is told from sharp'); }

// v6.51 look-alikes: the photo check must let these in (all drawn at 64×64 in color, as the app compares them). The four chains are the shapes
// of the real photos that went missing in v6.49: thick flat, thick links, thin links, thin studded, same curve, same black backdrop.
{ const m = await import('./match.js'), { picDiff, samePic } = await import('./cutout.js'), pic = fn => { const g = new Float32Array(64 * 64 * 3); for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const c = fn(x, y) ?? [0, 0, 0]; for (let k = 0; k < 3; k++) g[(y * 64 + x) * 3 + k] = c[k]; } return g; };
  const curve = (wd, on, wide = 20) => pic((x, y) => { const m = 56 - ((x - 32) / wide) ** 2 * 50; return y < 58 && Math.abs(y - m) < wd * (1 + Math.abs(x - 32) / 8) && on(x, y) ? [205, 205, 208] : null; });
  const chains = { herringbone: curve(1.6, () => true), cuban: curve(2, (x, y) => (x + y) % 3), paperclip: curve(1, (x, y) => (x + y) % 5 < 3, 21), iced: curve(1, (x, y) => (x * 3 + y) % 4 < 2, 19) };
  const tee = (half, len, neck) => pic((x, y) => y > 8 && y < len && (Math.abs(x - 32) < half || y < 22 && Math.abs(x - 32) < half + 12 - (y - 8) / 2) && !(y < 8 + neck && Math.abs(x - 32) < 6) ? [28, 27, 26] : [239, 236, 229]);
  const shoe = (top, sole) => pic((x, y) => x > 6 && x < 58 && y > 30 - (x < 26 ? 12 : 0) + x / 8 && y < 48 ? y > 43 ? sole : top : null);
  const cap = (r, brim) => pic((x, y) => Math.hypot(x - 28, (y - 40) * 1.2) < r && y < 40 || y >= 38 && y < 42 && x > 28 && x < 28 + r + brim ? [30, 30, 32] : [239, 236, 229]);
  const sets = [['chains', Object.values(chains)], ['black tees', [tee(14, 52, 3), tee(17, 50, 3), tee(14, 60, 9)]], ['sneakers', [shoe([240, 240, 238], [240, 240, 238]), shoe([240, 240, 238], [120, 80, 50]), shoe([30, 80, 170], [240, 240, 238]), shoe([225, 110, 40], [240, 240, 238])]], ['plain caps', [cap(18, 10), cap(21, 6)]]];
  // the app's two steps: fingerprint within 6 bits (a 17×16 dHash), then the picture check. Chains must pass the picture check alone: Safari's
  // rough shrinking makes their fingerprints equal
  const hash = g => { const v = []; for (let y = 0; y < 16; y++) for (let k = 0; k < 17; k++) { let s = 0, c = 0; for (let yy = y * 4; yy < y * 4 + 4; yy++) for (let xx = Math.floor(k * 64 / 17); xx < Math.ceil((k + 1) * 64 / 17); xx++) { const i = (yy * 64 + xx) * 3; s += g[i] * .3 + g[i + 1] * .59 + g[i + 2] * .11; c++; } v.push(Math.round(s / c)); }
    let s = ''; for (let y = 0; y < 16; y++) for (let k = 0; k < 16; k++) s += v[y * 17 + k] > v[y * 17 + k + 1] ? 1 : 0; return s; };
  const bits = (a, b) => { const x = hash(a), y = hash(b); let n = 0; for (let i = 0; i < 256; i++) n += x[i] !== y[i]; return n; };
  for (const [name, l] of sets) for (let i = 0; i < l.length; i++) { assert.ok(samePic(l[i], l[i].map((v, k) => Math.max(0, v + (k * 7) % 5 - 2))), `${name} ${i}: the same photo saved again is caught`);
    for (let j = i + 1; j < l.length; j++) { const p = picDiff(l[i], l[j], 3), n = bits(l[i], l[j]); assert.ok(!samePic(l[i], l[j]) || name !== 'chains' && n > 6, `${name} ${i} and ${j} are two pieces (picture ${p.toFixed(3)}, fingerprint ${n})`); } }
  // jewelry has no print, and taupe is its own neutral between grey, beige and brown
  assert.equal(m.patternOf({ cat: 'Accessories', kind: 'chain necklace', name: 'Cuban chain', pattern: 'logo' }), 'solid'); assert.equal(m.patternOf({ cat: 'Accessories', kind: 'baseball cap', name: 'Cap', pattern: 'logo' }), 'logo'); assert.equal(m.patternOf({ cat: 'Tops', kind: 'tee', name: 'Chain tee', pattern: 'logo' }), 'logo');
  assert.equal(m.colorName(m.SWATCHES.taupe), 'taupe'); assert.ok(m.isNeutral(m.SWATCHES.taupe), 'taupe is a neutral');
  for (const [h, n] of [['#7a6656', 'brown'], ['#8b7663', 'brown'], ['#5a4a40', 'brown'], ['#736a53', 'olive'], ['#73726e', 'grey'], ['#7d7b78', 'grey'], ['#b7b3a8', 'beige']]) assert.equal(m.colorName(h), n, `${h} stays ${n}`);
  console.log('jewelry, look-alikes, taupe v6.51 ok'); }

// v6.39 morning outfit: the scheduled nudge (.github/workflows/morning.yml) must sign with the key the app subscribed with,
// or iPhone drops every push without a word. Also: tryPiece can hand back more than 3 looks (the fitting room shows 6).
{ const fs = await import('node:fs'), yml = fs.readFileSync(new URL('./.github/workflows/morning.yml', import.meta.url), 'utf8'), html = fs.readFileSync(new URL('./index.html', import.meta.url), 'utf8');
  const appKey = html.match(/const VAPID = '([\w-]+)'/)?.[1], ymlKey = yml.match(/--vapid-pubkey="([\w-]+)"/)?.[1];
  assert.ok(appKey && appKey.length === 87, 'the app has a P-256 public key'); assert.equal(ymlKey, appKey, 'the workflow signs with the same key');
  assert.match(yml, /cron: '\d+ \d+ \* \* \*'/, 'runs every day'); assert.match(yml, /secrets\.PUSH_SUB/); assert.match(yml, /secrets\.VAPID_PRIVATE/);
  assert.doesNotMatch(yml, /@gmail|@icloud/i, 'no personal email in the public workflow'); }
// v6.40 logic pass, from your 101 worn and saved looks: camo is a neutral, texture only from what shows, real gym pieces split dress codes,
// your color season replaces the hair rule, golf and game day occasions, bold trio and color pop hidden, three detail quizzes
{ const m = await import('./match.js'), fs = await import('node:fs'), P = await import('./progress.js');
  const mk = (id, cat, kind, color, extra = {}) => ({ id, name: kind, cat, kind, color, fit: 1, vibe: 'casual', ...extra });
  const camo = mk('c', 'Bottoms', 'cargo pants', '#8f9a7a', { name: 'Sage camo cargo pants', pattern: 'allover' }), flan = mk('f', 'Layers', 'flannel overshirt', '#b3262c', { name: 'Red plaid flannel', pattern: 'allover' });
  const tee = mk('t', 'Tops', 't-shirt', '#f2f2f0'), boots = mk('b', 'Shoes', 'boots', '#5b3e2a', { fit: 2 });
  assert.ok(m.bestMode([tee, flan, camo, boots]).score != null, 'red plaid flannel over sage camo is a look (camo is a neutral)');
  assert.ok(!m.style([tee, flan, camo, boots]).some(([, n]) => /fight/.test(n)), 'camo + plaid is not two loud patterns');
  const lsn = mk('ls', 'Shoes', 'sneakers', '#f4f4f2', { material: 'leather' }), ctee = mk('ct', 'Tops', 't-shirt', '#1b1a19', { material: 'cotton' }), jn = mk('j', 'Bottoms', 'jeans', '#2c3d5a');
  assert.ok(!m.style([ctee, jn, lsn]).some(([, n]) => /Leather against/.test(n)), 'leather sneakers are not a texture story');
  assert.ok(m.style([ctee, mk('lj', 'Layers', 'jacket', '#1b1a19', { material: 'leather' }), jn, lsn]).some(([, n]) => /Leather against/.test(n)), 'a leather jacket is');
  const trou = mk('tr', 'Bottoms', 'trousers', '#4b372d', { dress: 2 }), crew = mk('cw', 'Layers', 'crewneck sweatshirt', '#8a2737');
  assert.ok(!m.style([tee, crew, trou, lsn]).some(([, n]) => /two dress codes/.test(n)), 'a crewneck over trousers is a look you wear');
  m.setTaste({ hair: 'black', good: ['white'] }); assert.ok(!m.style([tee, jn, lsn]).some(([, n]) => /hair/.test(n)), 'color season set: no hair rule'); m.setTaste({});
  const golfP = mk('gp', 'Tops', 'golf polo', '#f2f2f0'), plainP = mk('pp', 'Tops', 'polo shirt', '#f2f2f0'), chino = mk('ch', 'Bottoms', 'chinos', '#c7af8d');
  assert.ok(m.occasionFit([golfP, chino, lsn], 'golf') > m.occasionFit([plainP, chino, lsn], 'golf'), 'golf leans to golf pieces');
  assert.ok(m.occasionFit([mk('je', 'Tops', 'jersey', '#b3262c'), jn, lsn], 'game') > m.occasionFit([tee, jn, lsn], 'game'), 'game day leans to jerseys');
  assert.ok(m.MODES.triadic.hidden && m.MODES.formula.hidden && !m.MODES.complementary.hidden, 'bold trio and color pop hidden, opposites stays');
  assert.ok(['red + sage', 'grey + brown', 'orange + grey', 'orange + denim'].every(c => m.comboBook().some(b => b.text === c)), 'new combos in the book');
  assert.ok(['shoe', 'warm', 'dress'].every(t => P.TASKS[t]?.n), 'three detail quizzes');
  const html = fs.readFileSync(new URL('./index.html', import.meta.url), 'utf8');
  assert.match(html, /S\.occ \? \{ occ: S\.occ \}/, 'a wear logs the occasion');
  console.log('logic v6.40 ok'); }
// v6.41: quiet accessories (black belt, silver chain) don't count as busy; a chain shows under an open zip-up hoodie
{ const m = await import('./match.js'), mk = (id, cat, kind, color, extra = {}) => ({ id, name: kind, cat, kind, color, fit: 1, vibe: 'casual', ...extra });
  const look = [mk('t', 'Tops', 't-shirt', '#f2f2f0'), mk('h', 'Layers', 'zip-up hoodie', '#9a9a9a'), mk('j', 'Bottoms', 'jeans', '#4d6a8c'), mk('s', 'Shoes', 'sneakers', '#9a9a9a'), mk('c', 'Accessories', 'baseball cap', '#1f2a44')];
  const more = [...look, mk('ch', 'Accessories', 'chain necklace', '#c0c0c0', { name: 'Silver chain' }), mk('b', 'Accessories', 'belt', '#151515')];
  m.setTaste({ busyBias: 1.5 }); const sc = ps => m.bestMode(ps).score;
  assert.ok(sc(more) >= sc(look), `a chain and a black belt don't drop the score when you said too busy (${sc(look).toFixed(2)} → ${sc(more).toFixed(2)})`);
  assert.ok(!m.style(more).some(([, n]) => /gets lost/.test(n)), 'chain shows under an open zip-up hoodie'); m.setTaste({});
  console.log('accessories v6.41 ok'); }

{ // v6.42: grey jeans aren't a wash; a wash in the name wins over the photo
  const { tone } = await import('./match.js');
  const j = (name, color) => ({ cat: 'Bottoms', kind: 'jeans', name, color });
  assert.equal(tone(j('Grey Jeans', '#7d7b78')), 'grey');
  assert.equal(tone(j('Light grey jeans', '#b3b3b0')), 'light grey');
  assert.equal(tone(j('Old Navy', '#1c1c1c')), 'black');
  assert.equal(tone(j('Jeans', '#7394ac')), 'mid wash');
  assert.equal(tone(j('Mid Wash Jeans', '#314b71')), 'mid wash');
  console.log('jean tones v6.42 ok');
}

{ // v6.43: up to five accessories past the hat and belt each get a slot and a box on the flat lay
  const { bySlot, flatLayout, EXTRA_SLOTS } = await import('./match.js');
  const a = n => ({ id: n, cat: 'Accessories', name: n, kind: n, color: '#c0c0c0' });
  const ps = [{ id: 't', cat: 'Tops', name: 'Tee', kind: 't-shirt', color: '#fff' }, { id: 'b', cat: 'Bottoms', name: 'Jeans', kind: 'jeans', color: '#4d6a8c' }, { id: 's', cat: 'Shoes', name: 'Boots', kind: 'boots', color: '#5a3a22' },
    a('cap'), a('belt'), a('chain'), a('ring'), a('watch'), a('bracelet'), a('bag')];
  const by = bySlot(ps, null, 'ring'), accs = ['Accessory', ...EXTRA_SLOTS].map(k => by[k]?.id);
  assert.deepEqual(accs, ['chain', 'ring', 'watch', 'bracelet', 'bag']);
  assert.equal(by.Hat.id, 'cap'); assert.equal(by.Belt.id, 'belt');
  const L = flatLayout(Object.keys(by)), bx = Object.entries(L);
  for (const [k, [x, y, w, h]] of bx) { assert.ok(h > 5 && y + h <= 125 / 1.25 + 0.01, `${k} fits the card`); }
  for (const [k1, b1] of bx) for (const [k2, b2] of bx) if (k1 < k2 && ![k1, k2].every(k => ['Tops', 'Layers', 'Outer'].includes(k)))
    assert.ok(b1[0] + b1[2] <= b2[0] + 0.01 || b2[0] + b2[2] <= b1[0] + 0.01 || b1[1] + b1[3] <= b2[1] + 0.01 || b2[1] + b2[3] <= b1[1] + 0.01, `${k1} and ${k2} don't overlap`);
  console.log('accessory slots v6.43 ok');
}

// v6.47 Wada palettes: color math, the book's data and pages, matching your colors and closet
{ const m = await import('./match.js');
  // CIEDE2000 against Sharma's published test pairs
  for (const [a, b, e] of [[[50, 2.6772, -79.7751], [50, 0, -82.7485], 2.0425], [[50, -1.3802, -84.2814], [50, 0, -82.7485], 1], [[50, 2.5, 0], [73, 25, -18], 27.1492], [[60.2574, -34.0099, 36.2677], [60.4626, -34.1751, 39.4387], 1.2644]])
    assert.equal(+m.deltaE(a, b).toFixed(4), e, 'deltaE matches the published value');
  assert.equal(m.WADA.length, 159); assert.equal(m.WADA_NUMS.length, 348);
  const names = n => m.WADA_PALS[n].map(i => m.WADA[i][0]).sort();
  assert.deepEqual(names(342), ['Corinthian Pink', 'Cream Yellow', 'Deep Slate Olive', 'Orange Citrine'], 'palette 342 as printed');
  assert.deepEqual(names(121), ['Brown', 'Lincoln Green', 'Ochraceous Salmon'], 'palette 121 as printed');
  assert.deepEqual([5, 6, 121, 122, 242, 342].map(m.wadaPage), [28, 28, 88, 88, 151, 251], 'book pages from the scan');
  const olive = m.wadaMatch([{ hex: '#5d5f3d' }]);
  assert.ok(olive.length > 5 && olive.every(c => c.hits === 1), 'olive camo finds palettes');
  assert.ok(olive.every((c, i) => !i || olive[i - 1].missCost <= c.missCost || olive[i - 1].hits > c.hits), 'easier-to-buy palettes first');
  const two = m.wadaMatch([{ hex: '#5d5f3d' }, { hex: '#a3865e' }]);
  assert.equal(two[0].hits, 2, 'palettes that fit both camo colors come first');
  const off = m.wadaNear('#5d5f3d')[0].i, without = m.wadaMatch([{ hex: '#5d5f3d', off: [off] }]);
  assert.ok(without.every(c => !c.hit.has(off)), 'a color turned off no longer matches');
  assert.ok(m.wadaMatch([{ hex: '#5d5f3d' }], { size: 3 }).every(c => c.cols.length === 3), 'size filter');
  assert.ok(m.wadaMatch([{ hex: '#5d5f3d' }], { tone: 'tonal' }).every(c => c.tone === 'tonal'), 'tone filter');
  // your closet fills palette colors; neutrals are wildcards only when asked
  const jacket = it('camo', 'Layers', '#5d5f3d'), tee = it('tee', 'Tops', '#f2efe6');
  const card = m.wadaMatch([{ hex: '#5d5f3d' }], { items: [jacket, tee] })[0];
  assert.ok(card.order.length === card.cols.length && card.order[0] === [...card.hit.keys()][0], 'your color leads the palette');
  const black = m.WADA.findIndex(c => c[0] === 'Black'), grey = it('g', 'Bottoms', '#2a2a2a');
  assert.ok(m.ownFor(m.WADA[black][1], [grey], 12, true).length === 1 && m.ownFor(m.WADA[black][1], [grey], 3, false).length === 0, 'neutral wildcard');
  const oliveI = m.WADA.findIndex(c => c[0] === 'Olive Green'); assert.equal(m.ownFor(m.WADA[oliveI][1], [it('b', 'Bottoms', '#3b2a1e')], 12, true).length, 0, 'a brown piece is no olive, wildcard or not');
  // white balance: a warm grey card becomes neutral
  const g = m.wbGains([200, 180, 160]), fixed = [200, 180, 160].map((c, i) => c * g[i]);
  assert.ok(Math.max(...fixed) - Math.min(...fixed) < 1, 'white balance makes the patch grey');
  assert.deepEqual(m.mainColors([{ hex: '#5d5f3d' }, { hex: '#5e603e' }, { hex: '#a3865e' }]), ['#5d5f3d', '#a3865e'], 'near-twin photo colors merge');
  // roles: the darkest goes on the pants, the lightest on the tee; two colors put a light one on the tee
  const r = m.wadaRoles(m.WADA_PALS[342], m.WADA_PALS[342][0], 'jacket'); assert.equal(Object.values(r).filter(x => x === 'pants').length, 1);
  const pale = m.WADA_PALS[109]; assert.ok(Object.values(m.wadaRoles(pale, pale.find(i => m.WADA[i][0] === 'Blackish Olive'))).includes('tee'), 'pale second color goes on the tee');
  // missing colors become staples, never a random type when a staple exists
  assert.equal(m.stapleFor('#1b1a19', [], 'pants').cat, 'Bottoms');
  assert.equal(m.seasonFit(m.WADA_PALS[121], { good: ['brown', 'olive'], avoid: ['pink'] }).good >= 1, true);
  console.log('wada palettes v6.47 ok');
}

// v6.52: what goes with a piece
{
  const m = await import('./match.js'); m.setTaste({});
  const cols = ['#f4f4f4', '#151515', '#1c2541', '#5d5f3d', '#c8b18b', '#6b4a32'], mk = (id, cat, kind, i, x = {}) => it(id, cat, cols[i % cols.length], { kind, name: `${kind} ${id}`, ...x });
  const C = [...cols.map((_, i) => mk('t' + i, 'Tops', 'Tee', i)), ...cols.map((_, i) => mk('b' + i, 'Bottoms', i % 2 ? 'Jeans' : 'Chinos', i + 1)), ...cols.map((_, i) => mk('l' + i, 'Layers', i % 2 ? 'Work jacket' : 'Hoodie', i + 2)),
    ...cols.map((_, i) => mk('s' + i, 'Shoes', i % 2 ? 'Boots' : 'Sneakers', i + 1)), mk('cap1', 'Accessories', 'Cap', 1), mk('cap2', 'Accessories', 'Cap', 2), mk('chain', 'Accessories', 'Chain', 0)];
  const by = new Map(C.map(p => [p.id, p])), half = n => C.filter(p => p.cat === 'Accessories' || +p.id[1] % 2 === n).map(p => p.id), colls = [half(0), half(1)], t0 = by.get('t0');
  const go = (fixed, x = {}) => m.looksFor(C, fixed, { n: 6, colls, ...x }), ids = l => l.map(o => o.key).join('|'), one = go([t0]).looks;
  assert.ok(one.length >= 3 && one.every(o => o.items.includes(t0) && m.complete(o.items)), 'whole looks, always with the piece');
  assert.ok(one.every(o => m.collSets(colls).one(o.items)), 'every look stays in one collection');
  assert.equal(ids(go([t0]).looks), ids(one), 'the same piece gives the same list');
  assert.notEqual(ids(go([t0], { seed: 1 }).looks), ids(one), 'shuffle gives another list');
  const core = o => o.items.filter(p => p.cat !== 'Accessories').map(p => p.id).sort().join(), had = one.map(o => o.items), more = go([t0], { had }).looks;
  assert.ok(more.length && more.every(o => !one.some(x => core(x) === core(o))), '12 more only adds new looks');
  assert.ok(go([t0], { t: 3 }).looks.every(o => o.items.some(p => p.cat === 'Layers')), 'a layer when it is cold');
  assert.ok(go([t0], { rest: ['b2'] }).looks.every(o => !o.items.includes(by.get('b2'))), 'resting pieces stay out');
  assert.ok(go([by.get('b0')], { skip: ['t0'] }).looks.every(o => !o.items.includes(t0)), 'a top worn lately stays out');
  assert.ok(go([t0, by.get('b1')]).looks.length, 'two pieces from different collections still get looks: that is your call');
  assert.ok(Object.values(go([t0]).partners).every(l => l.length && l.length <= 5), 'the best partners, 5 at most');
  // saved looks pull similar pieces up: brown boots under navy chinos, borrowed from the closest pair you saved
  const voted = m.looksFor(C, [by.get('b0')], { only: true, looks: Array.from({ length: 4 }, () => [by.get('t2'), by.get('b0'), by.get('s3')]) }).partners.Shoes;
  assert.equal(voted[0].id, 's3', 'the shoes you wear with it come first');
  // dressiness: track pants with a blazer costs, unless you put them together
  const blazer = it('bl', 'Layers', '#151515', { kind: 'Blazer' }), track = it('tr', 'Bottoms', '#151515', { kind: 'Track pants' });
  assert.equal(m.dressClash([blazer, track]), true); m.setTaste({ liked: [{ ids: ['bl', 'tr'], w: 1 }] }); assert.equal(m.dressClash([blazer, track]), false, 'saved together, so it is fine'); m.setTaste({});
  assert.ok(m.nudges([t0, by.get('b2'), by.get('s2')], { coll: m.collSets([['t0', 'b2', 's2', 'l0']]) }) > m.nudges([t0, by.get('b2'), by.get('s2')], { coll: m.collSets([C.map(p => p.id)]) }) - 1e-9, 'a small collection counts at least as much as a big one');
  // the question: never asked twice, and only about clothes
  assert.equal(m.askAbout(C, by.get('cap1'), {}), null); assert.equal(m.askAbout(C, { ...t0, dress: 1, material: 'Cotton' }, {}), null, 'nothing left to ask');
  assert.equal(m.askAbout(C, { ...t0, askNo: ['dress', 'material'] }, {}), null, 'not sure means not again');
  const bare = C.filter(p => p.cat !== 'Shoes'), open = m.openUp(bare, t0, {}); assert.ok(open && open.n > 0 && Object.values(m.BASICS).some(([cat, kind]) => cat === 'Shoes' && m.openUp(bare, t0, { t: 3, season: 'cold' }).name.toLowerCase().includes(kind.toLowerCase())), 'with no shoes, a basic pair is what would help, cold day or not');
  // swaps: the context changes the order, never the score shown
  const o = one[0].items, plain = m.rankSwaps(C, o, 'Shoes'), ctx = m.rankSwaps(C, o, 'Shoes', undefined, { ctx: { colls, looks: [] } }), sc = l => Object.fromEntries(l.map(x => [x.item.id, x.score]));
  assert.deepEqual(sc(ctx), sc(plain));
  console.log('what goes with this v6.52 ok');
}

// v6.53: your style rules (from 411 pins): nudges only, off by default here, on in the app
{ const m = await import('./match.js'), { STYLE_RULES } = await import('./style.js'); let n = 0;
  const P = (cat, kind, color, x = {}) => ({ id: 'r' + n++, name: x.name ?? kind, cat, kind, color, fit: 1, vibe: 'casual', ...x });
  const tee = P('Tops', 't-shirt', '#f4f4f2'), black = P('Tops', 't-shirt', '#151515'), jeans = P('Bottoms', 'jeans', '#8fb0d6', { fit: 2 }), trousers = P('Bottoms', 'trousers', '#151515', { name: 'Black pleated trousers' }), boots = P('Shoes', 'boots', '#5b3424'), loafers = P('Shoes', 'loafers', '#151515'),
    af1 = P('Shoes', 'sneakers', '#f6f5f1', { name: 'Air Force 1' }), vans = P('Shoes', 'sneakers', '#f6f5f1', { name: 'Converse' }), bb = P('Accessories', 'belt', '#151515'), brb = P('Accessories', 'belt', '#5b3424'), chain = P('Accessories', 'chain necklace', '#c4c7cc', { material: 'silver' }),
    soft = P('Accessories', 'baseball cap', '#1e2a45', { capShape: 'soft' }), hard = P('Accessories', 'baseball cap', '#1e2a45', { name: 'Snapback' }), shirt = P('Tops', 'button-up shirt', '#f4f4f2'), camel = P('Layers', 'jacket', '#b2874e'), denimShirt = P('Tops', 'denim shirt', '#6f8fb3'), flannel = P('Layers', 'flannel overshirt', '#6b5442', { pattern: 'allover' }),
    denimJkt = P('Layers', 'denim jacket', '#4d6a8c'), chore = P('Layers', 'jacket', '#5c5b33', { name: 'Chore coat' }), camo = P('Bottoms', 'cargo pants', '#5c5b48', { name: 'Camo cargo pants', pattern: 'allover', accents: ['#6b5442'] });
  const says = (ps, re) => m.style(ps).find(([, l]) => re.test(l))?.[0];
  m.setTaste({}); const off = m.style([black, trousers, af1]).length;
  assert.equal(says([black, trousers, af1], /Sporty sneakers under/), undefined, 'off: no new rule speaks');
  m.setTaste({ rules: true });
  const runs = P('Shoes', 'running shoes', '#f6f5f1', { name: 'Pegasus' }), dunk = P('Shoes', 'running shoes', '#e8792b', { name: 'Dunks Orange' });
  assert.ok(says([black, trousers, runs], /Sporty sneakers under/) < 0, 'running shoes under pleated trousers'); for (const s of [af1, dunk]) assert.equal(says([black, trousers, s], /Sporty sneakers under/), undefined, 'v6.59: court sneakers are fine there, however they are tagged'); assert.equal(says([tee, trousers, vans], /Sporty sneakers under/), undefined, 'Converse are fine there');
  assert.equal(says([black, trousers, { ...runs, dress: 2 }], /Sporty sneakers under/), undefined, 'your own dressiness tag wins');
  assert.ok(says([black, jeans, boots], /warm the black/) < 0); assert.equal(says([black, jeans, boots, camel], /warm the black/), undefined, 'a camel jacket warms it'); assert.equal(says([tee, trousers, loafers], /warm the black/), undefined, 'black below the waist is fine');
  assert.ok(says([tee, jeans, boots, brb], /brown belt with brown/i) > 0); assert.ok(says([tee, jeans, boots, bb], /brown belt would match/i) < 0); assert.ok(says([shirt, trousers, loafers, bb], /black belt with black/i) > 0);
  assert.ok(says([tee, jeans, boots, soft], /low-key cap/) > 0); assert.ok(says([tee, jeans, boots, hard], /soft cap/) < 0); assert.ok(says([shirt, trousers, loafers, soft], /skip the cap/) < 0, 'caps are for casual looks');
  assert.ok(says([tee, jeans, boots, denimJkt], /day uniform/) > 0); assert.ok(says([shirt, trousers, loafers], /night uniform/) > 0);
  // patterns: grid with organic, a color in common, something plain between
  assert.equal(says([tee, flannel, camo, boots], /plain piece between them$/), -0.2, 'flannel, white tee, camo'); assert.ok(says([{ ...flannel, cat: 'Tops', kind: 'flannel shirt', id: 'rf' }, camo, boots], /Put a plain piece/) <= -0.7);
  const plaidPants = P('Bottoms', 'trousers', '#6b5442', { name: 'Grey plaid trousers', pattern: 'allover' }); assert.ok(says([tee, flannel, plaidPants, boots], /Two grids/) < 0);
  // layers: denim under a flannel or chore coat, and your own tags decide
  assert.ok(m.stackOk([tee, denimJkt, chore]) && m.stackOk([denimShirt, flannel]) && m.stackOk([tee, flannel, denimJkt])); assert.ok(!m.proportion([denimShirt, flannel, jeans, boots]).veto && !m.proportion([tee, flannel, denimJkt, jeans, boots]).veto, 'denim under a flannel, in either order');
  assert.ok(m.proportion([shirt, flannel, jeans, boots]).veto, 'a plain button-up under a flannel is still two shirts');
  assert.deepEqual(m.layerRoles(denimShirt), ['under', 'middle', 'outside']); assert.deepEqual(m.layerRoles(tee), ['under']);
  assert.ok(!m.stackOk([tee, { ...camel, layerRole: ['under'] }]), 'tagged under only: never the layer'); assert.ok(!m.proportion([{ ...shirt, layerRole: ['under'] }, { ...flannel, layerRole: ['outside'] }, jeans, boots]).veto, 'tagged that way, so it stacks');
  // graphic tees when you ask for streetwear, tapered pants, wool overshirts, tucking
  const graphic = P('Tops', 't-shirt', '#f4f4f2', { pattern: 'graphic' }), g = o => m.nudges([graphic, jeans, vans], { occasion: o }) - m.nudges([tee, jeans, vans], { occasion: o }); assert.equal(g(null), -0.5); assert.equal(g('club'), 0);
  assert.equal(m.FITS.Bottoms[5], 'Tapered'); assert.ok(m.FIT_ORDER.Bottoms.includes(5)); assert.ok(m.FIT_ORDER.Bottoms.length === m.FITS.Bottoms.length);
  assert.ok(m.warmth({ ...flannel, material: 'wool' }) > 2 && m.warmth(flannel) === 2); assert.ok(!m.forWeather([{ ...flannel, material: 'wool' }], 28).length, 'no wool overshirt on a hot day');
  assert.equal(m.tuckTip([shirt, trousers, loafers]), 'tuck the shirt in'); assert.equal(m.tuckTip([tee, jeans, boots]), 'leave the tee untucked');
  // a date never gets a cap, most looks get a chain and the right belt, and every favorite fit shape still scores
  const C = [tee, black, shirt, denimShirt, jeans, trousers, boots, loafers, vans, camel, chore, denimJkt, bb, brb, chain, soft, hard, P('Tops', 'polo shirt', '#5c5b33'), P('Tops', 'henley', '#ede4cf'), P('Bottoms', 'chinos', '#b2874e')];
  const date = [...m.today(C, { t: 15, occasion: 'date', n: 8, rand: m.seeded(3) }), ...m.looksFor(C, [jeans], { t: 15, occasion: 'date' }).looks]; assert.ok(date.length > 5 && !date.some(o => o.items.some(m.isHat)), 'no caps on a date');
  const looks = m.looksFor(C, [jeans], { t: 15 }).looks, share = f => looks.filter(o => o.items.some(f)).length / looks.length; assert.ok(share(p => p === chain) > 0.5 && share(m.isBelt) > 0.4, 'a chain and belt on most');
  assert.ok(looks.every(o => { const b = o.items.find(m.isBelt), s = o.items.find(p => p.cat === 'Shoes'); return !b || (b === bb) === (s === loafers); }), 'the belt matches the shoes');
  assert.ok(STYLE_RULES.length >= 8 && STYLE_RULES.every(r => r.length === 2 && !/[–—]/.test(r.join())), 'the list in Settings');
  m.setTaste({}); assert.equal(m.style([black, trousers, af1]).length, off, 'switching off puts it back');
  console.log('style rules v6.53 ok'); }
// v6.54: a stuck phone, replayed. The page was left 260pt too high by the keyboard: the menu has to land exactly on the bottom, once, never below it
{ const { readFileSync } = await import('node:fs'), html = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
  const code = html.slice(html.indexOf('let stuck = 0, armed = 0'), html.indexOf('// coming back to the app: start the height over')); assert.ok(code.includes('const fixStuck'), 'the repair code is in index.html');
  const run = (offset, vh, typing) => { let now = 1e6; const st = {}, timers = [], px = k => parseFloat(st[k] ?? 0), nav = () => 812 - offset + px('--stuck') + px('--vvb');
    const doc = { activeElement: { matches: () => typing }, documentElement: { style: { setProperty: (k, v) => { st[k] = v; } } }, querySelector: () => ({ getBoundingClientRect: () => ({ bottom: nav() }) }) };
    const w = { visualViewport: { scale: 1, offsetTop: offset, height: vh } }, api = new Function('document', 'window', 'innerHeight', 'screen', 'solo', 'scrollTo', 'scrollX', 'scrollY', 'Date', 'setTimeout', `${code}; return { arm, fixStuck };`)(
      doc, w, 812, { width: 402, height: 874, orientation: { type: 'portrait-primary' } }, true, () => {}, 0, 350, { now: () => now }, f => timers.push(f));
    api.arm(); for (let i = 0; i < 30; i++) { api.fixStuck(); now += 300; timers.splice(0).forEach(f => f()); } return nav(); };
  assert.equal(run(260, 812, false), 812, 'left 260 high: the menu is back on the bottom'); assert.equal(run(322, 416, false), 812, 'same when the phone still reports the keyboard height');
  assert.equal(run(322, -33554432, false), 812, 'same when the phone reports a junk height'); assert.equal(run(0, 812, false), 812, 'nothing stuck, nothing moves'); assert.equal(run(260, 416, true), 552, 'typing: hands off');
  assert.match(html, /const settle = \(\) => \{ if \(typingNow\(\)\) return;/, 'the page never scrolls while typing'); assert.match(html, /const unstick = [^\n]*if \(typingNow\(\)\) return;/, 'nor does the nudge');
  console.log('stuck bar v6.54 ok'); }
// v6.55: a chain and belt next to a loud cap don't lower the match, a formal chain doesn't rule out streetwear, and blue ties to navy across two patterns
{ const m = await import('./match.js'), mk = (id, cat, kind, color, x = {}) => ({ id, name: kind, cat, kind, color, fit: 1, vibe: 'casual', ...x });
  const look = [mk('t', 'Tops', 'thermal', '#1e2a45'), mk('l', 'Layers', 'jacket', '#1b1a19'), mk('j', 'Bottoms', 'jeans', '#314b71'), mk('s', 'Shoes', 'sneakers', '#5b3e2a'), mk('c', 'Accessories', 'baseball cap', '#375349')];
  const chain = mk('ch', 'Accessories', 'chain necklace', '#c4c7cc', { vibe: 'formal' }), belt = mk('b', 'Accessories', 'belt', '#5b3e2a'), sc = ps => m.bestMode(ps).score;
  m.setTaste({ busyBias: 1.5 }); const a = sc(look), b = sc([...look, chain]), c = sc([...look, chain, belt]); m.setTaste({});
  assert.ok(b >= a && c >= a, `a chain and belt don't lower a look with a green cap (${a.toFixed(2)}, ${b.toFixed(2)}, ${c.toFixed(2)})`);
  assert.ok(m.scoreOutfit([...look, chain], 'street'), 'a formal chain can still be streetwear');
  const pair = (x, y) => m.printPair([mk('a', 'Tops', 'button-up shirt', '#f2f2f0', { name: 'Check shirt', pattern: 'allover', accents: [x] }), mk('p', 'Bottoms', 'trousers', y, { name: 'Pinstripe trousers', pattern: 'allover' })]);
  assert.ok(pair('#2f5fb5', '#1e2a45'), 'a blue check ties to navy pinstripes'); assert.ok(!pair('#c0392b', '#1e2a45'), 'a red check does not');
  console.log('accessories v6.55 ok'); }

// v6.56: overalls never get a belt, and want a thin top under the bib with an open layer over it
{ const m = await import('./match.js'), mk = (id, cat, kind, color, x = {}) => ({ id, name: kind, cat, kind, color, fit: 1, vibe: 'casual', ...x });
  const ov = mk('o', 'Bottoms', 'overalls', '#b2874e'), jeans = mk('j', 'Bottoms', 'jeans', '#314b71'), tee = mk('t', 'Tops', 't-shirt', '#f2f2f0'), hood = mk('h', 'Layers', 'hoodie', '#7d7b78'), jack = mk('k', 'Layers', 'jacket', '#5c5b48'), boots = mk('s', 'Shoes', 'boots', '#5b3e2a'), belt = mk('b', 'Accessories', 'belt', '#5b3e2a');
  assert.ok(m.isOveralls(ov) && m.isOveralls({ ...jeans, name: 'Denim dungarees' }) && !m.isOveralls(jeans) && !m.isOveralls({ ...tee, name: 'Overall logo tee' }));
  m.setTaste({ rules: true }); const notes = ps => m.style(ps).map(r => r[1]).join('|');
  assert.match(notes([tee, ov, boots, belt]), /skip the belt/); assert.doesNotMatch(notes([tee, jeans, boots, belt]), /skip the belt/);
  assert.match(notes([tee, jack, ov, boots]), /thin top under the bib/); assert.match(notes([tee, hood, ov, boots]), /Bulky with a bib/);
  let seed = 7; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647, all = [ov, jeans, tee, { ...tee, id: 't2', color: '#1e2a45' }, hood, jack, boots, { ...boots, id: 's2', color: '#1b1a19' }, belt, { ...belt, id: 'b2', color: '#1b1a19' }];
  for (const rules of [true, false]) { m.setTaste({ rules }); const looks = Array.from({ length: 6 }, () => m.today(all, { n: 8, rand })).flat().map(o => o.items);
    assert.ok(looks.some(ps => ps.includes(ov)), 'overalls get suggested'); assert.ok(!looks.some(ps => ps.includes(ov) && ps.some(m.isBelt)), 'never with a belt'); }
  m.setTaste({}); console.log('overalls v6.56 ok'); }

// v6.57: tee + flannel + jacket never loses points for being busy, and the rule of 7 counts a basic as 1 and a print or bold color as 2
{ const m = await import('./match.js'), fs = await import('node:fs'), mk = (id, cat, kind, color, x = {}) => ({ id, name: kind, cat, kind, color, fit: 1, vibe: 'casual', ...x });
  const tee = mk('t', 'Tops', 't-shirt', '#2f2f2f', { pattern: 'graphic' }), flan = mk('f', 'Layers', 'flannel overshirt', '#2f2d32', { pattern: 'allover' }), jack = mk('k', 'Layers', 'jacket', '#1b1a19'), camo = mk('c', 'Bottoms', 'cargo pants', '#6d5438', { name: 'Camo cargo pants', pattern: 'allover' }), red = mk('s', 'Shoes', 'sneakers', '#b11317');
  const look = [tee, flan, jack, camo, red]; assert.equal(m.rule7(look), 9); assert.equal(m.rule7([mk('t2', 'Tops', 't-shirt', '#f2f2f0'), mk('j', 'Bottoms', 'jeans', '#314b71'), mk('s2', 'Shoes', 'sneakers', '#f4f4f2')]), 3);
  m.setTaste({ rules: true }); const calm = m.bestMode(look).score; m.setTaste({ rules: true, busyBias: 1.5 }); assert.equal(m.bestMode(look).score, calm, 'layers and prints cost nothing after "too busy"');
  const rows = m.explain(look).rows.map(r => r[0]); assert.ok(rows.includes('Rule of 7: 9 points')); assert.doesNotMatch(m.bestMode(look).note, /Rule of 7/, 'never the caption');
  assert.ok(m.bestMode(look).score > m.bestMode([tee, jack, camo, red]).score - 0.01, 'taking the flannel off does not score higher'); m.setTaste({});
  // every minus the engine can say has words for when a swap fixes it
  const FIXED = eval(fs.readFileSync(new URL('./index.html', import.meta.url), 'utf8').match(/const FIXED = (\[\[[\s\S]*?\]\]);/)[1]);
  for (const n of ['Cream, camel or brown up top would warm the black', 'A black belt would match the shoes', 'Two patterns need a color in common', 'Two grids, mix one of each', 'More than one accent color, keep one', 'Bold pieces competing, and you asked for calmer looks', 'Over 10 points, a lot going on']) assert.ok(FIXED.some(([re]) => re.test(n)), `no words for: ${n}`);
  console.log('rule of 7 v6.57 ok'); }

// v6.58: the scoring rebuild. Your own looks decide most of the number, layers never cost points, and nothing you saved is blocked.
{ const m = await import('./match.js'), mk = (id, cat, kind, color, x = {}) => ({ id, name: kind, cat, kind, color, fit: 1, vibe: 'casual', ...x }), day = 864e5;
  const tee = mk('t', 'Tops', 't-shirt', '#f2f2f0'), blk = mk('t2', 'Tops', 't-shirt', '#1b1a19'), flan = mk('f', 'Layers', 'flannel overshirt', '#6b1e2a', { pattern: 'allover' }), jack = mk('k', 'Layers', 'jacket', '#1b1a19'), jeans = mk('j', 'Bottoms', 'jeans', '#314b71'), tro = mk('p', 'Bottoms', 'trousers', '#7d7b78'), boots = mk('b', 'Shoes', 'boots', '#5b3424'), run = mk('r', 'Shoes', 'running shoes', '#f4f4f2', { vibe: 'athletic' });
  // the scale: a higher score is always a higher number, and the top is reachable
  assert.ok([0, 2, 4, 6, 8, 10].every((s, i, a) => !i || m.matchPct(s) > m.matchPct(a[i - 1]))); assert.ok(m.matchPct(9) >= 90); assert.equal(m.matchPct(null), 5); assert.equal(m.scoreWord(95), 'one of your best'); assert.equal(m.scoreWord(65), 'works');
  // the list in Why adds up to the number, and every row has a group
  m.setTaste({ rules: true }); const e = m.explain([tee, flan, jack, jeans, boots]); assert.ok(e.rows.every(r => ['base', 'color', 'fit', 'style', 'you'].includes(r[2]))); assert.ok(Math.abs(e.rows.reduce((s, r) => s + r[1], 0) - e.total) < 0.2); assert.equal(m.bestMode([tee, flan, jack, jeans, boots]).score, e.total);
  // looks like yours beat strangers, and a new piece like an old one counts too
  const own = [[tee, flan, jeans, boots], [blk, flan, jeans, boots], [tee, jack, jeans, boots], [blk, jack, jeans, boots], [tee, flan, jack, jeans, boots], [tee, jeans, boots]], base = { rules: true, liked: own.map(ps => ({ ids: ps.map(p => p.id), w: 1 })), looks: own };
  const twin = [mk('t9', 'Tops', 't-shirt', '#f2f2f0'), flan, jeans, boots], odd = [tee, jack, tro, run], sc = ps => m.bestMode(ps).score; m.setTaste({ rules: true }); const t0 = sc(twin), o0 = sc(odd); m.setTaste(base);
  assert.ok(sc(twin) - t0 > sc(odd) - o0 + 0.5, 'like your looks counts more than a stranger'); const you = ps => m.explain(ps).rows.filter(r => r[2] === 'you').reduce((s, r) => s + r[1], 0); for (const one of [flan, jack]) assert.ok(you([tee, flan, jack, jeans, boots]) >= you([tee, one, jeans, boots]) - 0.01, 'a second layer never makes it less you');
  // suggest more / less changes what comes up, never the score of a look you built
  assert.equal(sc([{ ...tee, rate: 1 }, flan, jeans, boots]), sc([tee, flan, jeans, boots])); assert.equal(sc([{ ...tee, rate: -1 }, flan, jeans, boots]), sc([tee, flan, jeans, boots]));
  // a look you saved or wore always gets a number
  const loud = [mk('l1', 'Tops', 't-shirt', '#c0392b'), mk('l2', 'Layers', 'jacket', '#3f7a52'), mk('l3', 'Bottoms', 'chinos', '#6a3fb5'), mk('l4', 'Shoes', 'sneakers', '#e9c548')]; m.setTaste({ rules: true }); assert.equal(m.bestMode(loud).score, null); m.setTaste({ rules: true, trusted: [loud.map(p => p.id)] }); assert.ok(m.bestMode(loud).score != null, 'saved looks are never blocked');
  // rule of 7: a logo tee, wide pants and suede count as statements; leather shoes don't
  assert.ok(m.isStatement(mk('a', 'Tops', 't-shirt', '#1b1a19', { pattern: 'logo' }))); assert.ok(m.isStatement(mk('a', 'Bottoms', 'jeans', '#314b71', { fit: 2 }))); assert.ok(m.isStatement(mk('a', 'Layers', 'jacket', '#6e5a48', { material: 'suede' }))); assert.ok(!m.isStatement(mk('a', 'Shoes', 'loafers', '#1b1a19', { material: 'leather' }))); assert.ok(!m.isStatement(tee));
  // too busy: only the part you named, half after 90 days; two shades of one color are one color
  const now = Date.UTC(2027, 5, 1), b = m.busyNow({ busyLog: [{ k: 'colors', at: now }, { k: 'prints', at: now - 90 * day }] }, now); assert.equal(b.busyOn.colors, 0.5); assert.equal(b.busyOn.prints, 0.25); assert.equal(b.busyOn.layers, 0); assert.equal(b.busyBias, 0); assert.ok(m.busyNow({ busyBias: 1.5 }, Date.UTC(2027, 2, 25)).busyBias < 0.8, 'old answers fade');
  const bold = [mk('q', 'Tops', 't-shirt', '#c0392b'), mk('q2', 'Layers', 'jacket', '#2f5fb5'), jeans, boots], cost = (ps, busyOn) => { m.setTaste({ rules: true, trusted: [ps.map(p => p.id)] }); const x = sc(ps); m.setTaste({ rules: true, trusted: [ps.map(p => p.id)], busyOn }); return x - sc(ps); };
  assert.ok(cost(bold, { colors: 1 }) > 0.4); assert.equal(cost(bold, { layers: 1 }), 0, 'one layer'); assert.equal(cost([tee, flan, jack, jeans, boots], { colors: 1 }), 0, 'layers only if you say layers'); assert.ok(cost([tee, flan, jack, jeans, boots], { layers: 1 }) > 0.4);
  assert.equal(cost([tee, mk('g1', 'Layers', 'overshirt', '#3f7a52'), mk('g2', 'Layers', 'jacket', '#356b47'), jeans, boots], { colors: 1 }), 0, 'two greens are one color');
  // a rule you often break costs less, never nothing
  const many = Array.from({ length: 24 }, (_, i) => i < 4 ? odd : own[i % 6]), soft = m.softRules(many), row = soft.find(([l]) => /^Sporty sneakers/.test(l)); assert.ok(row, 'softened'); assert.ok(row[1] >= 0.35 && row[1] < 1); assert.deepEqual(m.softRules(own), [], 'too few looks to say');
  m.setTaste({ rules: true }); const hard = sc(odd); m.setTaste({ rules: true, soft }); assert.ok(sc(odd) > hard); m.setTaste({});
  console.log('scoring v6.58 ok'); }
// v6.59: a graphic tee dressed up with trousers, and groups for favorites
{ const m = await import('./match.js'), { readFileSync } = await import('node:fs'); let n = 0; const P = (cat, kind, color, x = {}) => ({ id: 'h' + n++, name: x.name ?? kind, cat, kind, color, fit: 1, vibe: 'casual', ...x });
  const gt = P('Tops', 't-shirt', '#f4f4f2', { pattern: 'graphic' }), pt = P('Tops', 't-shirt', '#f4f4f2'), tro = P('Bottoms', 'trousers', '#5b3424'), jns = P('Bottoms', 'jeans', '#8fb0d6'), loaf = P('Shoes', 'loafers', '#5b3424'), j4 = P('Shoes', 'sneakers', '#eae3d2', { name: 'Jordan 4' }), peg = P('Shoes', 'running shoes', '#eeeeee');
  assert.ok(m.highLow([gt, tro, loaf]) && m.highLow([gt, tro, j4])); for (const x of [[pt, tro, loaf], [gt, jns, loaf], [gt, tro, peg]]) assert.ok(!m.highLow(x));
  m.setTaste({ rules: true }); const row = ps => m.style(ps).find(([, l]) => /^Graphic tee dressed up/.test(l)); assert.ok(row([gt, tro, loaf])[0] > 0); assert.equal(row([pt, tro, loaf]), undefined); m.setTaste({}); assert.equal(row([gt, tro, loaf]), undefined, 'the switch turns it off');
  // tees in one collection, trousers in another: only this mix may cross, and a full deck gets at least one
  const hue = ['#f4f4f2', '#1b1b1b', '#6b5442', '#3b4a38', '#8a8a86', '#d9c9a8', '#26324a'], A = [], B = [];
  hue.forEach((c, i) => { A.push(P('Tops', 't-shirt', c, { pattern: 'graphic' }), P('Bottoms', 'jeans', hue[(i + 3) % 7]), P('Shoes', 'sneakers', hue[(i + 5) % 7])); B.push(P('Tops', 'polo shirt', c), P('Bottoms', 'trousers', hue[(i + 2) % 7]), P('Shoes', 'loafers', hue[(i + 4) % 7])); });
  const colls = [A, B].map(l => l.map(p => p.id)), one = m.collSets(colls).one; m.setTaste({ rules: true }); let mixed = 0, decks = 0;
  for (let i = 1; i <= 6; i++) { const d = m.today([...A, ...B], { t: 20, n: 12, rand: m.seeded(i), colls }); decks++; mixed += d.some(o => m.highLow(o.items)); assert.ok(d.every(o => one(o.items) || m.highLow(o.items)), 'nothing else crosses'); }
  assert.ok(mixed >= decks - 1, `the mix comes up (${mixed} of ${decks})`); m.setTaste({});
  // groups live on the look: any case is the same group, an empty one is gone, junk in a backup is ignored
  const src = readFileSync(new URL('./index.html', import.meta.url), 'utf8'), a = src.indexOf('const groupsOf ='), b = src.indexOf('const favPs ='), c = src.indexOf('async function setGroup'), e = src.indexOf('// Takes a look out of Favorites');
  const S = { saved: [{ key: 'a' }, { key: 'b', groups: ['Work', 7, ''] }, { key: 'c', groups: 'junk' }] }, puts = [], g = new Function('S', 'put', src.slice(a, b) + src.slice(c, e) + 'return { groupsOf, inGroup, favGroups, setGroup };')(S, async (s, r) => puts.push(r.key));
  assert.deepEqual(g.favGroups(), ['Work']); await g.setGroup(['a', 'b'], 'work', true); assert.deepEqual(puts, ['a'], 'already in it: not saved again'); assert.equal(g.favGroups().length, 1);
  await g.setGroup(['a', 'b', 'c'], 'WORK', false); assert.deepEqual(g.favGroups(), []); assert.ok(!('groups' in S.saved[0]));
  console.log('groups and high-low v6.59 ok'); }
// v6.60: the 75-point QA pass, engine side
{ const m = await import('./match.js'); let n = 0; const P = (cat, kind, color, x = {}) => ({ id: 'q' + n++, name: x.name ?? kind, cat, kind, color, fit: 1, vibe: 'casual', ...x });
  const hue = ['#f4f4f2', '#1b1b1b', '#6b5442', '#3b4a38', '#8a8a86', '#d9c9a8', '#26324a'], bag = [];
  hue.forEach((c, i) => bag.push(P('Tops', 't-shirt', c), P('Tops', 'polo shirt', c), P('Bottoms', 'jeans', hue[(i + 3) % 7]), P('Bottoms', 'shorts', hue[(i + 2) % 7]), P('Bottoms', 'sweatpants', hue[(i + 4) % 7]), P('Bottoms', 'chinos', hue[(i + 1) % 7]),
    P('Shoes', 'boots', c), P('Shoes', 'sneakers', c), P('Shoes', 'loafers', c), P('Shoes', 'golf shoes', c), P('Layers', 'jacket', c), P('Layers', 'hoodie', c)));
  const deck = o => m.today(bag, { n: 12, rand: m.seeded(3), ...o }), all = (d, cat, re) => d.every(o => o.items.filter(p => p.cat === cat).every(p => re.test(p.kind)));
  m.setTaste({ rules: true });
  // dress codes: gym clothes at the gym, polos and golf shoes on the course
  const gym = deck({ t: 20, occasion: 'gym' }), golf = deck({ t: 20, occasion: 'golf' }); assert.ok(gym.length && golf.length);
  assert.ok(all(gym, 'Bottoms', /sweat|short/) && all(gym, 'Shoes', /sneaker/), 'gym'); assert.ok(all(golf, 'Tops', /polo/) && all(golf, 'Shoes', /golf/) && all(golf, 'Bottoms', /chino|short/), 'golf');
  // real heat: shorts come up, boots and jackets don't take over
  const hot = deck({ t: 32 }), has = (d, re) => d.filter(o => o.items.some(p => re.test(p.kind))).length; assert.ok(has(hot, /shorts/) >= hot.length / 3, 'shorts in the heat'); assert.equal(has(hot, /jacket|hoodie/), 0);
  // one style only, still dressed for the cold
  const cold = deck({ t: -3, style: 'classic' }); assert.ok(cold.length && cold.every(o => m.scoreOutfit(o.items, 'classic') != null && o.items.some(p => p.cat === 'Layers')), 'classic in the cold');
  // a layer, pants or shoes on 2 cards at most when you own plenty
  const uses = {}; for (const o of deck({ t: 10 })) for (const p of o.items) if (p.cat !== 'Accessories') uses[p.id] = (uses[p.id] ?? 0) + 1; assert.ok(Object.values(uses).filter(x => x > 2).length <= 1, 'nothing repeats all over the deck');
  // packing dresses for the weather there
  const trip = m.packTrip(bag, 4, { rand: m.seeded(2), t: 3 }); assert.ok(trip.fits.every(o => (o.items ?? o).some(p => p.cat === 'Layers')), 'layers on a cold trip');
  // the job of a piece, colors, and words inside words
  assert.ok(!m.rainy(P('Shoes', 'trainers', '#fff'))); assert.ok(m.rainy(P('Layers', 'rain jacket', '#1b1b1b'))); assert.equal(m.colorName('#4b5320'), 'olive'); assert.equal(m.colorName('#8b4513'), 'brown');
  // "you own no shorts yet" while they're in storage
  const put = P('Bottoms', 'shorts', '#1b1b1b', { stored: true }), r = m.buyValue([...bag.filter(p => p.kind !== 'shorts'), put], m.basicPiece('shorts', 'black')); assert.equal(r.newKind, false); assert.equal(r.twins.length, 1);
  // Suggested tested in parts ranks exactly like all at once
  const small = bag.slice(0, 24), c = m.basicCands(small), whole = m.nextBasics(small).map(x => [x.ghost.id, x.score, x.why]), parts = [0, 1, 2].flatMap(k => c.filter((_, i) => i % 3 === k).map(x => m.buyValue(small, x)));
  assert.deepEqual(m.rankBuys(parts).map(x => [x.ghost.id, x.score]).sort(), whole.map(x => x.slice(0, 2)).sort());
  // the fitting room shows the same number Build does
  for (const o of m.tryPiece(bag, P('Tops', 'sweater', '#6b2f3a')).examples) assert.equal(o.score, m.bestMode(o.items).score);
  // taste: softened rules are worked out with the new taste already in
  let seen = null; const pal = [bag[0], bag[2], bag[7]]; m.setTaste({ rules: true, trusted: [pal.map(p => p.id)], soft: () => { seen = m.bestMode(pal)?.score; return []; } }); assert.equal(seen, m.bestMode(pal)?.score); m.setTaste({});
  console.log('qa pass v6.60 ok'); }
