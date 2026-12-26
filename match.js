// Color + outfit matching. Pure functions, no DOM — tested by match.test.mjs.
import { ALIAS, COMBOS, JEANS, TROUSERS, CAMO, METAL } from './style.js';
export const CATS = ['Tops', 'Layers', 'Bottoms', 'Shoes', 'Accessories'];

export function hexToHsl(hex) {
  if (!/^#[0-9a-f]{6}$/i.test(hex ?? '')) return { h: 0, s: 0, l: 0.5 }; // a missing color reads as grey instead of crashing the screen
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
  if (!d) return { h: 0, s: 0, l };
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: h * 60, s, l };
}

// ponytail: hand-tuned "fashion neutral" ranges (navy, denim, khaki, olive count as neutral). Tweak here if items misread.
export function isNeutral(hex) { const m = isNeutral.memo ??= new Map(); let v = m.get(hex); if (v === undefined) m.set(hex, v = neutralRaw(hex)); return v; } // called thousands of times per Today
function neutralRaw(hex) {
  const { h, s, l } = hexToHsl(hex);
  return s < 0.18 || l < 0.13 || l > 0.9 || (l < 0.25 && s < 0.25) // last one: near-black, named black by colorName
    || (h >= 15 && h <= 50 && s < 0.5 && l < 0.85)      // tan, beige, brown, khaki
    || (h >= 190 && h <= 250 && (l < 0.3 || s < 0.45))  // navy, denim
    || (h >= 50 && h <= 100 && s < 0.35 && l < 0.45)    // olive
    || NEUTRAL_NAMES.has(colorName(hex));               // anything named beige, brown, camel, olive, navy, denim, grey, black or white is neutral, full stop
}
const NEUTRAL_NAMES = new Set(['black', 'grey', 'light grey', 'white', 'cream', 'navy', 'denim', 'beige', 'camel', 'brown', 'olive', 'taupe']); // a pale beige zip or red-brown loafers were "colors" before

// Hue bands as people name clothes: a blue-ish green jacket is green, not cyan.
const HUES = [[15, 'red'], [40, 'orange'], [65, 'yellow'], [85, 'lime'], [172, 'green'], [195, 'teal'], [250, 'blue'], [290, 'purple'], [325, 'magenta'], [345, 'pink'], [361, 'red']];
// What you can pick in the item sheet. Each one reads back as its own name (match.test.mjs checks).
export const SWATCHES = { black: '#1b1a19', grey: '#7d7b78', 'light grey': '#b9b7b3', white: '#f6f5f1', cream: '#ede4cf', navy: '#1e2a45', denim: '#4d6a8c', 'light blue': '#9cc3e6', blue: '#2f5fb5', teal: '#2a8085', green: '#3f7a52', forest: '#22402c', olive: '#5c5b33', sage: '#8aa877', beige: '#d8c7a6', camel: '#b2874e', brown: '#5b3e2a', taupe: '#8b7d6b', rust: '#a8522b', orange: '#e2782c', yellow: '#e9c548', red: '#c0392b', burgundy: '#6b1e2a', pink: '#e9a2b9', purple: '#6c4a90' };
// v5.87: accessories have their own materials (a chain was offered cotton and nylon). Jewelry is metal, belts leather, caps cotton or wool.
export const JEWEL = /chain|necklace|pendant|bracelet|\bring\b|earring|watch|grill|anklet|cuff/i;
export const METALS = ['silver', 'gold', 'rose gold', 'stainless steel'];
export const METAL_HEX = { silver: '#c4c7cc', gold: '#c9a54a', 'rose gold': '#c98f7a', 'stainless steel': '#9ea3a8' };
// v6.14: what each type is usually made of, most common first. The AI picks only among these (it put suede on tees, silk on running shoes
// and linen on boots when it could pick any of 11), and keeps the first unless another clearly wins. null = any material.
const KIND_MATS = [[/jean|denim|jort|chambray/i, ['denim']], [/leather jacket|moto/i, ['leather', 'suede']],
  [/sweatpant|jogger|hoodie|sweatshirt|crewneck|quarter ?zip|zip-?up/i, ['cotton', 'fleece']], [/track|windbreaker|coach|puffer|parka|anorak|rain|shell/i, ['nylon', 'fleece', 'cotton']],
  [/sweater|cardigan|knit|turtle ?neck|mock ?neck|sweater vest/i, ['knit', 'wool', 'cotton']], [/flannel|overshirt|shacket/i, ['cotton', 'wool', 'corduroy', 'denim']],
  [/jersey/i, ['nylon', 'knit', 'cotton']], [/polo/i, ['cotton', 'nylon', 'knit']], [/t-?shirt|\btees?\b|long ?sleeve|henley|thermal|tank|waffle/i, ['cotton', 'linen']],
  [/button|oxford|dress shirt|short sleeve shirt|camp|shirt/i, ['cotton', 'linen', 'corduroy', 'denim', 'silk']], [/cargo|utility|parachute/i, ['cotton', 'nylon']],
  [/overall|dungaree/i, ['denim', 'cotton', 'corduroy']], [/trouser|chino|slack|dress pant|pleat|pants/i, ['cotton', 'wool', 'linen', 'corduroy', 'nylon']], [/short/i, ['cotton', 'nylon', 'linen', 'fleece']],
  [/work jacket|chore|trucker|carhartt|detroit/i, ['cotton', 'denim', 'corduroy', 'nylon']], [/blazer|suit|coat|trench/i, ['wool', 'cotton', 'linen', 'corduroy']],
  [/bomber|jacket|vest/i, ['nylon', 'cotton', 'leather', 'suede', 'wool', 'corduroy', 'denim', 'fleece']],
  [/boot|timb|loafer|derby|oxford shoe|chelsea|dress shoe/i, ['leather', 'suede']], [/running|runner|trainer/i, ['nylon', 'knit', 'suede', 'leather']],
  [/sandal|slide|slipper|clog/i, ['leather', 'suede', 'nylon', 'fleece']], [/sneaker|shoe|dunk|jordan|vans|converse/i, ['leather', 'suede', 'cotton', 'nylon', 'knit']]];
export const matsForKind = kind => KIND_MATS.find(([re]) => re.test(kind ?? ''))?.[1] ?? null;
export const oddMaterial = p => p.cat !== 'Accessories' && p.material && matsForKind(`${p.kind ?? ''} ${p.cat === 'Shoes' ? 'shoe' : ''}`)?.includes(p.material) === false;
export const materialsFor = p => { if (p?.cat !== 'Accessories') return MATERIALS; const k = `${p.kind ?? ''} ${p.name ?? ''}`;
  if (/wallet chain|belt chain/i.test(k)) return [...METALS, 'leather'];
  if (JEWEL.test(k)) return [...METALS, 'pearl', 'beads', 'leather', 'rubber'];
  if (/belt/i.test(k)) return ['leather', 'suede', 'canvas', 'nylon', 'elastic'];
  if (/bag|backpack|tote|purse|pouch/i.test(k)) return ['leather', 'suede', 'nylon', 'canvas', 'denim'];
  if (/cap|hat|beanie|bucket|fitted/i.test(k)) return ['cotton', 'wool', 'nylon', 'corduroy', 'denim', 'suede', 'knit', 'mesh'];
  // v6.23: frames in real metals (gold, silver), so gold frames count as metal: they go with every color and pick the right metal next to your colors
  if (/glasses|shades|goggles|eyewear/i.test(k)) return [...METALS, 'acetate', 'plastic'];
  if (/scarf|bandana/i.test(k)) return ['cotton', 'silk', 'wool', 'knit'];
  return [...METALS, ...MATERIALS]; };
// A metal piece (silver chain, gold watch) goes with every color: never a color pop, never a clash. Set by its material or its name.
export const isMetal = p => p?.cat === 'Accessories' && (METALS.includes(p.material) || /\b(silver|gold|chrome|steel)\b/i.test(`${p.name ?? ''} ${p.kind ?? ''}`) && JEWEL.test(`${p.kind ?? ''} ${p.name ?? ''}`) && !['leather', 'beads', 'pearl', 'rubber'].includes(p.material));
export const metalOf = p => METALS.includes(p.material) ? p.material : /gold/i.test(`${p.name ?? ''} ${p.kind ?? ''}`) ? 'gold' : 'silver';
// Names you picked on a piece ("call it rust") win over the guess, so a color between two names can't flip and swing the rules.
const PINS = new Map();
export function colorName(hex) {
  const pin = PINS.get(hex); if (pin) return pin;
  const { h, s, l } = hexToHsl(hex);
  if (l < 0.13) return h >= 200 && h <= 250 && s >= 0.4 && l >= 0.09 ? 'navy' : 'black'; // a very dark but clearly blue polo is navy
  if (l < 0.25 && s < 0.25) { // dark and muted: a washed black tee is black (s ≈ 0.02), but dark olive or brown trousers keep their color
    if (s >= 0.1 && h >= 5 && h < 100) return h >= 45 ? "olive" : s >= 0.15 || l >= 0.2 ? "brown" : "black"; // a black hoodie in warm room light reads #322b28: barely warm is still black
    if (s >= 0.12 && h >= 100 && h < 170) return 'forest';
    return 'black';
  }
  if (h >= 35 && h <= 65 && s >= 0.25 && l >= 0.8 && l <= 0.95) return 'cream'; // off-white with a warm tint: lighter than beige, warmer than white
  // v6.13: a pale pink or pale blue shirt is as light as a white one. Judge the real tint (chroma, 0 to 1), since saturation balloons near white.
  // Your pink button-up photographs #f0e1e4 (0.059); your whites stay under 0.03 at pink hues and under 0.056 at blue ones (white sneakers in cool light).
  const ch = s * (1 - Math.abs(2 * l - 1)), pinkish = h >= 300 || h < 12;
  if (l > 0.75 && pinkish && ch >= 0.04) return 'pink';
  if (l > 0.9) return h >= 190 && h < 250 && ch >= 0.08 ? 'light blue' : 'white';
  // warm, barely-colored: olive cargos and cream pants photograph almost grey, but they're olive and cream (true greys sit near s 0.02)
  // v6.51: taupe, the grey-brown between grey and camel. A narrow band: darker is brown, lighter is beige, more color is camel or olive
  if (h >= 30 && h < 40 && s >= 0.07 && s < 0.16 && l >= 0.42 && l < 0.55) return 'taupe';
  if (s >= 0.07 && s < 0.18 && h >= 30 && h <= 65 && l > 0.2 && l < 0.85) return l >= 0.55 ? 'beige' : h >= 40 ? 'olive' : 'brown';
  if (s >= 0.09 && s < 0.18 && h >= 10 && h < 30 && l > 0.2 && l < 0.85) return l >= 0.55 ? 'beige' : 'brown'; // a muted brown (mocha hoodie, suede) photographs nearly grey; true greys sit under s 0.05
  if (s < 0.1 && l > 0.75) return 'white'; // white clothes shot on the floor come out l 0.77-0.83: 9 of 11 whites in the haul read light grey before
  if (s < 0.18) return l > 0.6 ? 'light grey' : 'grey';
  if (h >= 190 && h <= 250 && l < 0.3) return s >= 0.28 ? 'navy' : 'black'; // a black tee shot in cool light reads blue-ish, not navy
  if (h >= 190 && h <= 250 && s < 0.45) return 'denim';
  if (h >= 15 && h <= 50 && (s < 0.5 || (h >= 28 && h <= 45 && s < 0.6 && l >= 0.3 && l <= 0.62))) return l > 0.6 ? 'beige' : l > 0.42 ? 'camel' : 'brown'; // wheat Timbs and tan suede (s .5 to .6) are camel, not orange
  if (h >= 50 && h <= 100 && s < 0.35 && l < 0.45) return 'olive';
  // v6.60: dark army green read as lime, dark saddle brown as orange
  if (h >= 50 && h < 90 && l < 0.35) return 'olive';
  if ((h < 15 || h >= 345) && s < 0.45 && l < 0.42) return 'brown'; // dull dark red-brown (tan shoes in shadow) isn't burgundy
  if ((h < 15 || h >= 340) && l < 0.35) return 'burgundy';
  if (h >= 15 && h < 30 && l < 0.5 && s < 0.75) return 'rust'; // a bright orange cap (s 0.87) is orange, not rust
  if (h >= 15 && h <= 45 && l < 0.33) return 'brown';
  if (h >= 90 && h < 170 && l < 0.3) return 'forest';
  if (h >= 70 && h < 170 && s < 0.35 && l >= 0.45) return 'sage';
  if (h >= 195 && h < 250 && l > 0.65) return 'light blue';
  // v6.13: pastel pink (hue about 350) fell into red
  if ((h >= 345 || h < 15) && l > 0.72) return 'pink';
  return HUES.find(([end]) => h < end)[1];
}

export function hslToHex(h, s, l) {
  const f = n => { const k = (n + h / 30) % 12, a = s * Math.min(l, 1 - l); return Math.round((l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255).toString(16).padStart(2, '0'); };
  return '#' + f(0) + f(8) + f(4);
}

export const hueDist = (a, b) => { const d = Math.abs(a - b) % 360; return Math.min(d, 360 - d); };

// v6.40: camo counts as a neutral too (style notes: camo pants go with almost any color), so sage camo + a red flannel is one color, not two
const isCamo = p => /camo|realtree/i.test(printText(p));
const colored = ps => ps.filter(p => !isNeutral(p.color) && !isDenim(p) && !isMetal(p) && !isCamo(p)); // jeans in any wash, even light blue, go with everything
// color2: a second color covering 30%+ of a two-tone or colorblock piece counts on the wheel too (v5.73)
const hues = ps => [...colored(ps).map(p => hexToHsl(p.color).h), ...ps.filter(p => p.color2 && !isNeutral(p.color2) && !isDenim(p) && !isMetal(p)).map(p => hexToHsl(p.color2).h)];
// Prints that compete: a big graphic or an all-over pattern. A small chest logo doesn't count, and neither does a plain piece.
// p.pattern: 'solid' | 'logo' | 'graphic' | 'allover'; older pieces only have p.patterned (true = graphic).
// Your tag wins. Untagged: the name says it ("Camo sweats", "Aztec jacket", "Flannel shirt"); side stripes on joggers aren't an all-over pattern.
const ALLOVER = /camo|plaid|flannel|tartan|striped|stripes\b|checked|checkered|checkerboard|\bcheck (shirt|flannel|overshirt|jacket|pants|trousers|blazer|shacket)|gingham|houndstooth|paisley|floral|leopard|cheetah|zebra|snake|tie.?dye|polka|argyle|fair ?isle|aztec|ikat/i; // "Nike Check tee" is a logo, not a pattern
// v6.51: jewelry has no print. The AI called links and stones a small logo
export const patternOf = p => p.pattern === 'logo' && p.cat === 'Accessories' && JEWEL.test(`${p.kind ?? ''} ${p.name ?? ''}`) ? 'solid' : p.pattern ?? (ALLOVER.test(`${p.name ?? ''} ${p.kind ?? ''}`) ? 'allover' : p.patterned ? 'graphic' : 'solid');
// Which all-over pattern, picked on the piece (p.print). Without it the rules read the name, so "Aztec jacket" still counts.
export const PRINTS = ['camo', 'plaid', 'stripes', 'check', 'floral', 'animal', 'polka dot', 'other'];
// which print a piece has (camo, plaid…), from its tag or its name; '' when unknown
const printOf = p => p.print || (printText(p).match(/camo|realtree|plaid|check|gingham|stripe|floral|paisley|leopard|cheetah|zebra|tie.?dye|houndstooth|aztec|tartan/i)?.[0].toLowerCase().replace('realtree', 'camo').replace('tartan', 'plaid') ?? '');
const printText = p => `${p.kind ?? ''} ${p.name ?? ''} ${p.print ?? ''}`; // what the pattern rules read
// Prints are a clothes thing: a swoosh on a sneaker or a logo strap on a bag is detail, not a second print fighting the tee.
export const PRINTABLE = ['Tops', 'Layers', 'Bottoms'];
const printed = ps => ps.filter(p => PRINTABLE.includes(p.cat) && (patternOf(p) === 'graphic' || patternOf(p) === 'allover'));
// Two prints can work (2026-11-18 pattern reels): one has to read as a quiet, "neutral" print (camo, stripes, check, plaid, animal,
// polka dot) so the eye knows which to look at first, and the two share a color. Never three. It still scores a bit lower, so it's rare.
const QUIET_PRINT = /camo|stripe|check|gingham|houndstooth|plaid|flannel|leopard|cheetah|animal|polka|\bdots?\b/i;
const swatchesOf = p => [p.color, ...(p.accents ?? [])].filter(Boolean);
// Graphics layered on graphics are fine (a graphic tee under a graphic hoodie): only all-over patterns worn together are limited.
const patterns = ps => ps.filter(p => PRINTABLE.includes(p.cat) && patternOf(p) === 'allover');
const quietPrint = p => { const t = `${printText(p)} ${[].concat(p.tags ?? []).join(' ')}`; // a red buffalo plaid is loud, a grey one is quiet
  return QUIET_PRINT.test(t) && !(/plaid|flannel|check|gingham|tartan/i.test(t) && !isNeutral(p.color) && hexToHsl(p.color).s > 0.45); };
const BW = ['black', 'white', 'cream'];
const BLUES = ['navy', 'blue', 'light blue', 'denim'];
// v6.40: camo with one other print always works (plaid + camo is in your favorite fits)
export const printPair = ps => tiedPair(ps) || patterns(ps).length === 2 && patterns(ps).some(isCamo);
const tiedPair = ps => { const pr = patterns(ps); if (pr.length !== 2 || !pr.some(quietPrint)) return false;
  const bwPair = pr.every(p => BW.includes(colorName(p.color))); // nearly every print has some black or white in it: that only ties two black-and-white pieces
  return swatchesOf(pr[0]).some(a => swatchesOf(pr[1]).some(b => (colorDist(a, b) < 28 || colorName(a) === colorName(b) || BLUES.includes(colorName(a)) && BLUES.includes(colorName(b))) && (bwPair || !BW.includes(colorName(a))))); };
// How many loud things the style rules see: all your graphics count as one, a pattern pair that works counts as one, two loud patterns count as two.
const prints = ps => { const pats = patterns(ps).length; return Math.max(ps.some(p => PRINTABLE.includes(p.cat) && patternOf(p) === 'graphic') ? 1 : 0, pats === 2 && printPair(ps) ? 1 : pats); };
const vibe = (ps, v) => ps.filter(p => [].concat(p.vibe).includes(v)).length; // an item can carry several vibes
const mainVibe = (ps, v) => ps.filter(p => [].concat(p.vibe ?? [])[0] === v).length; // only the main vibe can rule a look out: "also works as" tags only add
const pairs = a => a.flatMap((x, i) => a.slice(i + 1).map(y => [x, y]));

// Best complementary pair: how far (degrees) it is from a perfect 180° split. Infinity if none.
const compOff = hs => Math.min(Infinity, ...pairs(hs).map(([a, b]) => Math.abs(hueDist(a, b) - 180)));

// ---------- proportions ----------
// fit: 0 slim / 1 regular / 2 baggy, named per category. Missing = regular. 3 = cropped (tops and layers): regular width, short length.
// Index = stored fit value. 0/1/2 drive the proportion rules (slim/regular/wide); 3 and 4 are named variants that score like 1.
export const FITS = { Tops: ['Fitted', 'Regular', 'Oversized', 'Cropped', 'Boxy', 'Relaxed'], Layers: ['Fitted', 'Regular', 'Oversized', 'Cropped', 'Boxy', 'Relaxed'], Bottoms: ['Slim', 'Straight', 'Wide / baggy', 'Relaxed (loose straight)', 'Flared', 'Tapered'],
  Shoes: ['Sleek (low profile)', 'Regular', 'Chunky (thick sole)'], default: ['Slim', 'Regular', 'Baggy'] };
export const FIT_ORDER = { Bottoms: [0, 5, 1, 3, 2, 4], Tops: [0, 1, 5, 2, 4, 3], Layers: [0, 1, 5, 2, 4, 3] }; // how the picker lists them: slim → wide, then the special cuts
// Rule value: cropped / relaxed / flared / tapered score like regular; boxy tops score like oversized (wide).
const fit = p => { const f = p?.fit ?? 1; return f === 3 || f === 5 ? 1 : f === 4 ? (p.cat === 'Tops' || p.cat === 'Layers' ? 2 : 1) : f; };
const cropped = p => p?.fit === 3 && (p.cat === 'Tops' || p.cat === 'Layers');

// Layering ladder (style notes): tank < tee/polo/shirt < knit/hoodie < jacket/overshirt < coat. Order matters: "flannel overshirt" is a jacket, not a shirt.
const LEVELS = [[/sweater vest|knit vest/i, 2], [/coat|puffer|parka|trench/i, 4], [/jacket|blazer|overshirt|flannel|vest|bomber|windbreaker|cardigan/i, 3], [/sweater|hoodie|knit|crewneck|sweatshirt|zip/i, 2], [/tank/i, 0]];
// v6.60: a tee or polo is one, whatever else its name says ("crewneck tee", "zip polo", "Harvest festival tee")
export const level = p => p.cat === 'Tops' && /\btees?\b|t-?shirt|polo/i.test(p.kind ?? '') ? 1 : LEVELS.find(([re]) => re.test(`${p.kind ?? ''} ${p.name ?? ''}`))?.[1] ?? (p.cat === 'Layers' ? 3 : 1);

// Silhouette rules: volume should balance top vs bottom, and shoes should carry the weight of the pants.
// Works on half-built outfits too (the builder ranks picks before you have all three): a rule only fires when its pieces are there.
export function proportion(ps) {
  const get = c => ps.find(p => p.cat === c);
  const by = bySlot(ps), top = by.Tops, layer = by.Layers, outer = by.Outer, bottom = get('Bottoms'), shoes = get('Shoes'); // tee, then a shirt or knit, then the jacket: a flannel between a tee and a jacket is a layer, not a second jacket
  const legs = !!bottom && !/short/i.test(bottom.kind || bottom.name); // shorts show the leg, so pant-width rules don't apply
  const shoeFit = p => knownFit(p) ?? (/sneaker|trainer|court|superstar|skate/i.test(`${p.kind ?? ''} ${p.name ?? ''}`) ? Math.max(1, fit(p)) : fit(p)); // the AI calls lots of sneakers sleek; Vans and court shoes are regular
  const up = top || layer ? Math.max(top ? fit(top) : 0, layer ? fit(layer) : 0) : null, down = bottom ? fit(bottom) : null, feet = shoes ? shoeFit(shoes) : null;
  const notes = [], add = (s, note) => notes.push([s, note]);
  const lvl = layerLevel;
  if (layer && top && lvl(layer) < lvl(top)) add(-2, `A ${layer.kind || 'layer'} doesn't go over a ${top.kind || 'heavier top'}`);
  if (layer && top && lvl(layer) === lvl(top) && lvl(top) >= 2) add(-2, lvl(top) === 2 ? 'Two knits or hoodies stacked is too bulky' : 'Two jackets at once, drop one');
  // v6.12: a tie needs a collar to sit in. A tie with a turtleneck, tee or hoodie is a miss, not a look.
  const tie = ps.find(p => p.cat === 'Accessories' && /\b(neck|bow ?)?tie\b(?!.?dye)/i.test(`${p.kind ?? ''} ${p.name ?? ''}`));
  if (tie && !ps.some(p => (p.cat === 'Tops' || p.cat === 'Layers') && /button|dress shirt|oxford|collar|poplin|chambray|denim shirt|flannel|work shirt/i.test(`${p.kind ?? ''} ${p.name ?? ''}`))) add(-2, 'A tie needs a collared shirt under it');
  // a flannel or overshirt under a jacket is the tee + flannel + jacket look (v5.77), not two jackets; so is a denim jacket under a work or flight jacket (v5.85). Two knits stacked is still too bulky.
  if (outer && layer && lvl(outer) === lvl(layer) && lvl(layer) >= 2 && !goesUnder(layer, outer) && !(shirtish(layer) && !shirtish(outer)) && !(denimJ(layer) && !denimJ(outer) && !shirtish(outer))) add(-2, lvl(layer) === 2 ? 'Two knits or hoodies stacked is too bulky' : 'Two jackets at once, drop one');
  // shirt on shirt: a button-up under a flannel or overshirt (two collars, two sets of long sleeves). A tee goes under a flannel instead.
  const shirts = ps.filter(shirtish);
  if (shirts.length > 1 && !(shirts.length === 2 && (goesUnder(shirts[0], shirts[1]) || goesUnder(shirts[1], shirts[0])))) add(TASTE.shirtStack ? -0.8 : -2, 'Two collared shirts stacked, put a tee under the flannel instead'); // shirtStack: you said rarely is fine (Settings)
  // a nudge, not a ban. Not for loafers or boots: under wide pants that's a look you wear (v5.85)
  if (legs && down === 2 && feet === 0 && !solidShoe(shoes)) add(-1, 'Sleek shoes can get lost under wide pants');
  if (legs && down === 0 && feet === 2) add(-1.5, 'Chunky shoes overpower slim pants');
  if (legs && down === 2 && feet === 2) add(1, 'Wide pants anchored by chunky shoes');
  if (down === 0 && feet === 0) add(0.8, 'Slim line carried down to sleek shoes');
  if (up === 2 && down === 0) add(0.8, 'Volume up top, clean and slim below');
  if (up === 0 && down === 2) add(0.8, 'Fitted top balances wide-leg pants');
  if (cropped(top) && !layer && down >= 1) add(0.8, down === 2 ? 'Cropped top shows off wide-leg pants' : 'Cropped top keeps the legs looking long');
  // all-baggy: chunky shoes, boots or leather shoes ground it; only a sleek sneaker leaves it floating (v5.85: it marked down 6 of your 20 favorite fits)
  if (up === 2 && down === 2 && feet != null) { if (feet === 2) add(0.3, 'Full oversized fit, grounded by chunky shoes'); else if (feet === 0 && !solidShoe(shoes)) add(-1, 'All-baggy needs a chunky shoe to ground it'); }
  notes.sort((a, b) => Math.abs(b[0]) - Math.abs(a[0]));
  return { score: notes.reduce((t, [s]) => t + s, 0), veto: notes.some(([s]) => s <= -2), note: notes[0]?.[1] ?? 'Balanced, regular proportions', up, down, list: notes };
}

// ---------- color wheel ----------
export const HARMONIES = {
  complementary: { label: 'Opposites', offsets: [0, 180] },
  formula: { label: 'Color pop', offsets: [0, 180] },
  analogous: { label: 'Tonal', offsets: [-30, 0, 30] },
  split: { label: 'Split', offsets: [0, 150, 210] },
  triadic: { label: 'Bold trio', offsets: [0, 120, 240] },
  square: { label: 'Four-way', offsets: [0, 90, 180, 270] },
  mono: { label: 'One color', offsets: [0, 0, 0] },
};
export function harmony(h, s, l, key) {
  return HARMONIES[key].offsets.map((o, i) => {
    const ll = key === 'mono' ? Math.min(0.88, Math.max(0.15, l + (i - 1) * 0.22)) : l;
    return { h: (h + o + 360) % 360, s, l: ll, hex: hslToHex((h + o + 360) % 360, s, ll), base: o === 0 && (key !== 'mono' || i === 1) };
  });
}
// Closet pieces that sit on a wheel color (neutrals excluded — they go with everything).
export const nearHue = (items, h, tol = 20) => items.filter(i => !isNeutral(i.color) && hueDist(hexToHsl(i.color).h, h) <= tol);

// Each mode returns a score (higher = better) or null to reject the outfit.
export const MODES = {
  classic: {
    label: 'Classic', blurb: 'Neutral foundation, one accent max, nothing loud.',
    score(ps) {
      const c = colored(ps).length;
      if (c > 1 || prints(ps) > 1 || mainVibe(ps.filter(p => ['Tops', 'Layers', 'Bottoms'].includes(p.cat)), 'athletic')) return null; // gym clothes, not a cap or sneakers
      const { up, down } = proportion(ps);
      return (up === 2 && down === 2 ? -1.5 : 0) + 3 - c + vibe(ps, 'formal') * 0.5 + vibe(ps, 'casual') * 0.3 - prints(ps) - vibe(ps, 'streetwear') * 0.5;
    },
  },
  combos: {
    label: 'Combos', blurb: 'Color combos from your style notes.',
    score(ps) {
      const c = combo(ps);
      if (!c || prints(ps) > 1) return null;
      const ok = new Set([...c.slots.flat(), ...ACHRO]);
      if (names(ps).some(n => !ok.has(n))) return null; // every other piece stays black, white or grey
      return 2.2 + c.slots.length * 0.3;
    },
  },
  street: {
    label: 'Streetwear', blurb: 'Sneakers, layers, one statement piece.',
    score(ps) {
      const shoes = ps.find(p => p.cat === 'Shoes');
      // v5.99: a top tagged dressy (a white tee the AI called formal) no longer rules streetwear out; dressy pants, a blazer or dress shoes still do
      if (mainVibe(ps.filter(p => p.cat !== 'Tops' && !(p.cat === 'Accessories' && JEWEL.test(`${p.kind ?? ''} ${p.name ?? ''}`))), 'formal') || shoes && !/sneaker|boot|trainer|dunk|jordan|running|runner|clog/i.test(`${shoes.name} ${shoes.kind}`)) return null;
      if (colored(ps.filter(p => p.cat !== 'Accessories')).length >= 3) return null; // three bold colors in the clothes is a costume, not a statement (a red cap is fine)
      const pr = prints(ps);
      const { up, down } = proportion(ps);
      return (up === 2 || down === 2 ? 0.5 : 0) + vibe(ps, 'streetwear') * 1.5 + vibe(ps, 'athletic') * 0.4 + (ps.some(p => p.cat === 'Layers') ? 0.5 : 0)
        + (ps.some(p => p.cat === 'Accessories') ? 0.4 : 0) + (pr === 1 ? 0.6 : pr > 1 ? -1.5 : 0) - Math.max(0, colored(ps).length - 2);
    },
  },
  formula: {
    label: 'Color pop', blurb: 'Two neutral basics, one color, plus its opposite.', hidden: true, // v6.40: Opposites covers it
    score(ps) {
      const hs = hues(ps), off = compOff(hs);
      if (hs.length !== 2 || off > 35 || ps.length - 2 < 2) return null;
      return 3 - off / 35 - prints(ps) * 0.5;
    },
  },
  complementary: {
    label: 'Opposites', blurb: 'Two colors from opposite sides of the color wheel.',
    score(ps) {
      // v5.99 (v6.00: 50°, real peach sits near 30°): orange, peach or rust with a muted or dark teal/green (peach sweats + teal puffer) reads as opposites up to 50° off;
      // everything else, red + green included, still needs to be within 30°
      const cs = colored(ps).map(p => hexToHsl(p.color)), warm = cs.filter(c => c.h >= 15 && c.h <= 50), quiet = cs.filter(c => c.h > 120 && c.h < 200 && (c.s < 0.45 || c.l < 0.35));
      const hs = hues(ps), near = Math.min(Infinity, ...warm.flatMap(a => quiet.map(b => Math.abs(hueDist(a.h, b.h) - 180)))), [off, tol] = compOff(hs) > 30 && near <= 50 ? [near, 50] : [compOff(hs), 30];
      if (hs.length < 2 || off > tol) return null;
      return 2.5 - off / tol - Math.max(0, hs.length - 3) - (prints(ps) > 1 ? 1.5 : 0);
    },
  },
  analogous: {
    label: 'Tonal', blurb: 'Colors that sit next to each other. Smooth and easy.',
    score(ps) {
      const hs = hues(ps), spread = Math.max(0, ...pairs(hs).map(([a, b]) => hueDist(a, b)));
      if (hs.length < 2 || spread > 50) return null;
      return 2 + hs.length * 0.3 - spread / 50 - (prints(ps) > 1 ? 1.5 : 0);
    },
  },
  triadic: {
    label: 'Bold trio', blurb: 'Three colors spread evenly around the wheel. Loud.', hidden: true, // v6.40: made 0 looks from your closet
    score(ps) {
      const hs = hues(ps);
      if (hs.length < 3) return null;
      const off = Math.min(...pairs(hs).flatMap(([a, b]) => hs.filter(c => c !== a && c !== b)
        .map(c => Math.max(...[[a, b], [b, c], [a, c]].map(([x, y]) => Math.abs(hueDist(x, y) - 120))))));
      if (off > 25) return null;
      return 2.5 - off / 25 - (prints(ps) > 1 ? 1.5 : 0);
    },
  },
  palette: {
    label: 'My palette', blurb: 'Pieces that sit on your color wheel picks.', hidden: true,
    score(ps, { palette = [] }) {
      const hs = hues(ps);
      if (!hs.length || !hs.every(h => palette.some(p => hueDist(h, p) <= 25))) return null;
      return 1 + palette.filter(p => hs.some(h => hueDist(h, p) <= 25)).length - (prints(ps) > 1 ? 1.5 : 0);
    },
  },
  inspo: {
    label: 'Inspo', blurb: 'Your closet in the colors of that pic.', hidden: true,
    // Works for all-neutral inspo too (black/grey/cream fits), which the hue-based palette mode can't.
    score(ps, { inspo = [] }) {
      if (!inspo.length) return null;
      const d = ps.map(p => Math.min(...inspo.map(c => colorDist(p.color, c))));
      if (Math.max(...d) > 110) return null;
      const covered = inspo.filter(c => ps.some(p => colorDist(p.color, c) < 110)).length;
      return 2 + covered * 0.4 - d.reduce((a, b) => a + b, 0) / d.length / 60 - (prints(ps) > 1 ? 1 : 0);
    },
  },
};

// Perceptual-ish RGB distance ("redmean"). 0 = same color, ~765 = black vs white; black vs navy ≈ 80.
export function colorDist(a, b) {
  // a piece with no color reads as grey instead of crashing the score
  const p = h => (/^#[0-9a-f]{6}$/i.test(h ?? '') ? h : '#808080').slice(1).match(/../g).map(x => parseInt(x, 16));
  const [r1, g1, b1] = p(a), [r2, g2, b2] = p(b), rm = (r1 + r2) / 2;
  return Math.sqrt((2 + rm / 256) * (r1 - r2) ** 2 + 4 * (g1 - g2) ** 2 + (2 + (255 - rm) / 256) * (b1 - b2) ** 2);
}

// ---------- your style notes (style.js) ----------
const alt = w => (ALIAS[w.trim()] ?? w.trim()).split('|');
const BOOK = COMBOS.map(c => { const [cs, label] = c.split(':'); return { text: cs.trim(), label: label.trim(), slots: cs.split('+').map(alt) }; });
const CLOTHES = ['Tops', 'Layers', 'Bottoms', 'Shoes'], ACHRO = ['black', 'white', 'cream', 'grey', 'light grey'];
const names = ps => ps.filter(p => CLOTHES.includes(p.cat)).map(p => colorName(p.color));
// Each slot needs its own piece (navy + navy combo can't be met by one navy tee).
const fits = (slots, ns, used = []) => !slots.length || ns.some((n, i) => !used.includes(i) && slots[0].includes(n) && fits(slots.slice(1), ns, [...used, i]));
// Biggest combo from the book this outfit wears. One-color combos = top, bottoms (and layer) all that color; shoes don't count.
export function combo(ps) {
  const ns = names(ps), body = ps.filter(p => CLOTHES.includes(p.cat) && p.cat !== 'Shoes').map(p => colorName(p.color));
  const loud = colored(ps.filter(p => CLOTHES.includes(p.cat))).map(p => colorName(p.color)); // a combo has to explain every real color you wear
  let best = null, top = 0;
  for (const c of BOOK) {
    if (!loud.every(n => c.slots.some(sl => sl.includes(n)))) continue;
    if (!(c.slots.length === 1 ? body.length >= 2 && body.every(n => c.slots[0].includes(n)) : fits(c.slots, ns))) continue;
    // head-to-toe one color is the whole statement; ties go to the combo worn on the body, then to exact color words (grey over "taupe")
    const r = (c.slots.length === 1 ? 2.6 : c.slots.length + (fits(c.slots, body) ? 0.5 : 0)) - c.slots.flat().length * 0.01 + c.slots.filter(sl => ns.includes(sl[0])).length * 0.005; // ties go to the combo worn on the body, not the one leaning on white sneakers
    if (r > top) { best = c; top = r; }
  }
  return best;
}
// v6.56: overalls are bottoms with a bib and straps: no belt, a thin top under them, a jacket or overshirt over them
export const isOveralls = p => p.cat === 'Bottoms' && /\boveralls?\b|dungaree/i.test(`${p.kind ?? ''} ${p.name ?? ''}`);
export const isDenim = p => /jean|denim|jort/i.test(`${p.kind ?? ''} ${p.name ?? ''}`);
const WASH = ({ s, l }) => l > 0.85 ? 0 : l > 0.6 ? 1 : l > 0.4 ? 2 : l > 0.22 ? 3 : s < 0.15 ? 5 : 4; // white, light, mid, dark, raw, black
const cap = s => s[0].toUpperCase() + s.slice(1);
// ---------- dressiness: 0 sporty/lounge, 1 everyday, 2 dressy. From the type and name; p.dress overrides. ----------
// Flannels, work shirts and knits are everyday (v5.73): a flannel button-up scored like a blazer and pushed Work looks too dressy.
// A plain button-up or polo stays dressy. Checked in order: the casual shirts first.
// v6.13: work pants (Dickies 874, carpenters) are everyday too. Typed as chinos they scored dressy, and a hoodie over them read as "two dress codes".
const DRESS = [[/flannel|plaid|denim shirt|chambray|overshirt|shacket|camp shirt|work shirt|western|hawaiian|bowling|sweater|knit|cardigan|dickies|\b874\b|work ?pants?|carpenter|double ?knee|painter|\boveralls?\b|dungaree/i, 1],
  [/blazer|suit|dress shirt|oxford|derby|loafer|slacks|trouser|pleated|chelsea|trench|overcoat|button|polo|chino|turtle ?neck|mock ?neck|\bcoat\b/i, 2],
  [/hoodie|sweat|jogger|track|tank|jersey|basketball|gym|slide|slipper|sandal|flip|foam|runner|athletic|compression/i, 0]];
export const dress = p => p.dress ?? DRESS.find(([re]) => re.test(`${p.kind ?? ''} ${p.name ?? ''}`))?.[1] ?? ({ formal: 2, athletic: 0 }[[].concat(p.vibe ?? [])[0]] ?? 1);
export const MATERIALS = ['cotton', 'denim', 'leather', 'suede', 'knit', 'wool', 'linen', 'nylon', 'fleece', 'corduroy', 'silk'];
const TEXTURED = ['denim', 'leather', 'suede', 'knit', 'wool', 'corduroy', 'linen'];
// v6.58: no material tag? The type says it (a tee is cotton), so 27 untagged pieces stop missing the texture rules. Your tag always wins.
const KIND_MAT = [[/fleece|sherpa/i, 'fleece'], [/sweater|cardigan|knit/i, 'knit'], [/leather/i, 'leather'], [/jersey|windbreaker|track/i, 'nylon'], [/cord/i, 'corduroy'], [/t-?shirt|\btee\b|tank|hoodie|sweatshirt|crewneck|flannel|shirt|polo|sweats?\b|sweatpants|jogger/i, 'cotton']];
const material = p => p.material ?? (isDenim(p) ? 'denim' : CLOTHES.includes(p.cat) && p.cat !== 'Shoes' ? KIND_MAT.find(([re]) => re.test(`${p.kind ?? ''}`))?.[1] ?? null : null);
// Rough share of the outfit each piece covers, for the 60/30/10 color rule. A top under a layer mostly hides.
const AREA = { Layers: 0.35, Tops: 0.3, Bottoms: 0.35, Shoes: 0.1, Accessories: 0.05 };

// Small nudges from the notes: [score, note] list, strongest first.
export function style(ps) {
  const out = [], c = combo(ps), b = ps.find(p => p.cat === 'Bottoms');
  const cl = ps.filter(p => CLOTHES.includes(p.cat)), top = ps.find(p => p.cat === 'Tops'), layer = ps.find(p => p.cat === 'Layers'), shoes = ps.find(p => p.cat === 'Shoes');
  // dressy vs sporty: one odd piece is tension (button-up with track pants); several on each side just clash
  const lv = cl.map(dress), hi = lv.filter(v => v === 2).length, lo = lv.filter(v => v === 0).length;
  // v5.87: a sporty top or layer over dress pants (your blue athletic hoodie with dress pants and boots) is two dress codes, not tension.
  // Up top together (a track jacket over a dress shirt, your favorite) is still fine, and so is the other way (a button-up with track pants).
    // v6.40: only a real gym piece (tagged athletic) splits it. A crewneck, zip hoodie, tank or track jacket over trousers is in 5 of your saved looks.
  const gym = p => dress(p) === 0 && [].concat(p.vibe ?? []).includes('athletic') && !/track|windbreaker|tank/i.test(`${p.kind ?? ''} ${p.name ?? ''}`);
  const upper = cl.filter(p => p.cat === 'Tops' || p.cat === 'Layers'), split = b && dress(b) === 2 && upper.some(gym) && !highLow(cl);
  if (split) out.push([-1, `A sporty ${upper.find(gym).kind || 'top'} with dress pants, two dress codes`]);
  else if (cl.length >= 3 && hi && lo) out.push(hi === 1 || lo === 1 ? [0.3, hi === 1 ? 'One dressy piece makes it interesting' : 'One sporty piece keeps it relaxed'] : [-1, 'Too many dressy and sporty pieces fighting']);
  // dress shoes under cargos, sweats or shorts read like a costume (Build put patent loafers on cargos, 2026-11-19). Boots and sneakers are fine.
  // v5.85: brown or burgundy loafers (not patent) with cargos are a workwear high-low you wear (Carhartt, olive cargos, tassel loafers)
  const earthLoafer = shoes && b && !/patent|dress shoe|monk/i.test(`${shoes.kind ?? ''} ${shoes.name ?? ''}`) && ['brown', 'burgundy', 'tan', 'camel', 'rust', 'chocolate', 'taupe'].includes(colorName(shoes.color)) && /cargo|carpenter/i.test(`${b.kind ?? ''} ${b.name ?? ''}`);
  if (shoes && b && !earthLoafer && /loafer|derby|oxford|dress shoe|patent|monk/i.test(`${shoes.kind ?? ''} ${shoes.name ?? ''}`) && /cargo|sweat|jogger|track|short|parachute/i.test(`${b.kind ?? ''} ${b.name ?? ''}`))
    out.push([-1.5, `${cap(shoes.kind || 'dress shoes')} are too dressy for ${b.kind || 'these pants'}`]);
  if (top && dress(top) === 2 && shoes && dress(shoes) === 2) out.push([0.5, `${cap(top.kind || 'dressy top')} with ${shoes.kind || 'dress shoes'}, same polish`]);
  if (top && dress(top) === 2 && layer && dress(layer) === 2) out.push([0.4, `A sharp ${layer.kind || 'layer'} over a dressy top`]);
  // textures: two different materials add depth; leather on leather is a lot
  // v6.40: texture from what you notice: leather sneakers and nylon jerseys made these fire on half your looks. Shoes count in suede, nylon as a jacket.
  const seen = cl.filter(p => p.cat !== 'Shoes' || material(p) === 'suede'), tex = p => material(p) === 'nylon' && p.cat !== 'Layers' ? null : material(p);
  const mats = [...new Set(seen.map(tex).filter(Boolean))];
  const PAIRS = [[['suede', 'denim'], 'Suede and denim, casual sophistication'], [['corduroy', 'wool'], 'Corduroy and wool, relaxed heritage'], [['nylon', 'cotton'], 'Nylon and cotton, technical ease'],
    [['leather', 'cotton'], 'Leather against matte cotton, bold restraint'], [['leather', 'knit'], 'Leather against a matte knit, bold restraint'], [['leather', 'wool'], 'Leather against matte wool, bold restraint']]; // @erikxei textures
  const pair = PAIRS.find(([[a, b]]) => mats.includes(a) && mats.includes(b));
  if (pair) out.push([0.4, pair[1]]); else if (mats.length >= 2 && mats.some(m => TEXTURED.includes(m))) out.push([0.3, `${cap(mats[0])} with ${mats[1]}, texture mix`]);
  if (seen.filter(p => material(p) === 'leather').length >= 2) out.push([-0.4, 'Leather on leather is a lot']);
  // 60/30/10: one color leads; two loud colors at the same size fight
  if (cl.length >= 3) {
    const share = {}, tot = ps.reduce((t, p) => t + (p.cat === 'Tops' && layer ? 0.12 : AREA[p.cat] ?? 0), 0);
    for (const p of colored(ps)) { const n = colorName(p.color); share[n] = (share[n] ?? 0) + (p.cat === 'Tops' && layer ? 0.12 : AREA[p.cat] ?? 0) / tot; }
    const big = Object.values(share).filter(v => v >= 0.25).length, fam = Object.entries(share);
    if (big >= 2) out.push([-0.4, 'Two loud colors the same size, let one lead', 'c']);
    else if (fam.length === 1 && fam[0][1] <= 0.15) out.push([0.3, `${cap(fam[0][0])} as the small pop, the 10 in 60/30/10`, 'c']);
    // v5.96 (@andrewpolo_, team logos): the loudest color as the centerpiece up top, quiet colors (neutrals, denim) around and below it
    else if (fam.length === 1 && fam[0][1] >= 0.25) { const loud = colored(cl); if (loud.length && loud.every(p => p.cat === 'Tops' || p.cat === 'Layers') && hexToHsl(loud[0].color).s >= 0.35)
      out.push([0.3, `${cap(fam[0][0])} ${loud.at(-1).kind || 'top'} is the centerpiece, quiet colors around it`, 'c']); }
  }
  // v5.87: a matching set (camo shirt with camo pants, same print and color) reads as one piece, not two prints
  const pats = patterns(ps), set = pats.length === 2 && colorDist(pats[0].color, pats[1].color) < 45 && printOf(pats[0]) === printOf(pats[1]);
  if (set) out.push([0.4, `Matching ${printOf(pats[0]) || 'print'} set, worn as one`]);
  else if (pats.length >= 2) out.push(TASTE.rules ? mixRule(ps, pats) : tiedPair(ps) ? [-0.5, 'Two patterns, one color ties them'] : printPair(ps) ? [-0.5, `Camo plays the neutral, the ${printOf(pats.find(p => !isCamo(p))) || 'other print'} leads`] : [-0.8, 'Two loud patterns fight for attention']);
  // v5.87 from your favorite fits: the cap repeats a color from the outfit (blue cap with a chambray shirt, red cap with a red tee)
  const hat = ps.find(p => isHat(p) && !isNeutral(p.color)), hs = hat && hexToHsl(hat.color);
  const twin = hat && cl.find(p => { const q = hexToHsl(p.color); return !isNeutral(p.color) && q.s >= 0.2 && hs.s >= 0.2 && hueDist(q.h, hs.h) <= 20; });
  if (twin && !echoes(ps).some(e => e.p === hat)) out.push([0.5, `${cap(colorName(hat.color))} cap picks up the ${twin.kind || twin.cat.toLowerCase()}`, 'c']);
  // shoes in the pants' tone (wheat Timbs with tan carpenters, tan boots with brown trousers). Black, white and grey are too common to count.
  if (shoes && b && !isDenim(b) && !['black', 'white', 'grey', 'light grey', 'cream'].includes(colorName(shoes.color)) && !['black', 'white', 'grey', 'light grey'].includes(colorName(b.color))) {
    const sh = hexToHsl(shoes.color), bh = hexToHsl(b.color);
    if (hueDist(sh.h, bh.h) <= 25 && sh.s >= 0.15 && bh.s >= 0.15) out.push([0.4, `${cap(colorName(shoes.color))} shoes carry the ${colorName(b.color)} of the pants down`, 'c']); }
  // v5.95 light and dark (@andrewpolo_): read the top half, pants and shoes as light, mid or dark. Light up top with dark pants (oatmeal
  // knit over black trousers) was the only version before. Now the named ones: the sandwich (the shoes repeat the top's color or
  // lightness, the pants break it), dark dark light / light light dark (one piece against two), all dark or all light with mixed
  // textures, a light shirt under a dark layer. Your looks: a light/dark sandwich in about 1 of 5. Jeans keep their own light/dark rule below.
  const vis = layer ?? top, band = p => { const l = hexToHsl(p.color).l; return l > 0.62 ? 'L' : l < 0.3 ? 'D' : 'M'; }, word = { L: 'light', D: 'dark' };
  let value = null;
  if (vis && b && shoes) {
    const [u, m, f] = [vis, b, shoes].map(band), cn = colorName(vis.color), mats = new Set(cl.map(material).filter(Boolean));
    const accs = ps.filter(p => p.cat === 'Accessories' && (isHat(p) || isBag(p)));
    if (layer && top && colorName(top.color) === colorName(shoes.color) && colorName(layer.color) === colorName(b.color) && colorName(top.color) !== colorName(b.color))
      value = [0.4, `Shoes repeat the ${top.kind || 'top'}, the ${layer.kind || 'layer'} matches the pants`];
    else if (cn === colorName(shoes.color) && cn !== colorName(b.color) && !isDenim(shoes)) value = [0.4, `${cap(cn)} ${vis.kind || 'top'} and shoes sandwich the ${colorName(b.color)} ${b.kind || 'pants'}`];
    else if (!isDenim(b) && u === f && u !== 'M' && m !== 'M' && m !== u) value = [0.4, `${cap(word[u])}, ${word[m]}, ${word[f]}: the sandwich`];
    else if (u === 'D' && m === 'D' && f === 'D') value = mats.size >= 2 ? [0.3, 'All dark, the textures do the work'] : null;
    else if (u === 'L' && m === 'L' && f === 'L') { const dk = accs.find(p => band(p) === 'D');
      value = dk ? [0.3, `All light, a dark ${isBag(dk) ? 'bag' : 'cap'} anchors it`] : mats.size >= 2 ? [0.3, 'All light, the textures break it up'] : null; }
    else if (!isDenim(b) && ![u, m, f].includes('M')) { const odd = [u, m, f].find((x, _, a) => a.filter(y => y === x).length === 1), two = odd === 'L' ? 'D' : 'L';
      value = [0.3, `${cap(word[two])}, ${word[two]}, ${word[odd]}: one ${word[odd]} piece ${odd === 'L' ? 'breaks it up' : 'anchors it'}`]; }
    if (!value && layer && top && band(top) === 'L' && band(layer) === 'D' && m === 'D') value = [0.2, `A light ${top.kind || 'shirt'} under a dark ${layer.kind || 'layer'} breaks it up`];
  }
  if (value) out.push([...value, 'c']);
  else if (vis && b && !isDenim(b) && Math.abs(hexToHsl(vis.color).l - hexToHsl(b.color).l) >= 0.45) out.push([0.3, hexToHsl(vis.color).l > hexToHsl(b.color).l ? 'Light up top, dark below, a clean split' : 'Dark up top, light below, a clean split', 'c']);
  // jewelry and necklines: a chain shows on a tee, tank or open collar; it disappears under a hood or turtleneck
  // v6.41: a zip-up hoodie is worn open, so the chain sits on the tee under it
  const openZip = p => /zip-?up|full ?zip|zip hoodie/i.test(`${p.kind} ${p.name}`);
  const chain = ps.find(p => p.cat === 'Accessories' && /chain|necklace|pendant/i.test(`${p.kind} ${p.name}`) && !waistChain(p)), neck = layer && /hoodie|turtleneck|zip/i.test(`${layer.kind} ${layer.name}`) && !openZip(layer) ? layer : top;
  if (chain && neck) /turtleneck|hoodie/i.test(`${neck.kind} ${neck.name}`) ? out.push([-0.2, 'A chain gets lost under a high neck']) : /tee|t-shirt|tank|button|polo|jersey/i.test(`${neck.kind} ${neck.name}`) && out.push([0.2, `Chain over ${/button|polo/i.test(neck.kind) ? 'an open collar' : 'a crewneck'}`]);
  // belts: blend in, or repeat a color from the fit (shoes, bag, cap)
  const belt = ps.find(p => p.cat === 'Accessories' && /belt/i.test(`${p.kind} ${p.name}`));
  const bs = TASTE.rules && belt && shoes && [belt, shoes].map(leatherTone);
  if (belt && b && isOveralls(b)) { if (isBelt(belt)) out.push([-0.6, 'Overalls have straps, skip the belt']); }
  else if (bs && bs[0] && bs[1]) out.push(bs[0] === bs[1] ? [0.4, `${cap(bs[0])} belt with ${bs[1]} shoes`] : [-0.5, `A ${bs[1]} belt would match the shoes`]);
  else if (belt) { const n = colorName(belt.color), rep = ps.find(p => p !== belt && p.cat !== 'Bottoms' && colorName(p.color) === n); if (rep) out.push([0.3, `Belt repeats the ${n} in the ${rep.kind || rep.cat.toLowerCase()}`]); }
  // v6.40: a quarter zip over a polo or button-up, collar out
  if (layer && top && /quarter ?zip|half ?zip/i.test(`${layer.kind ?? ''} ${layer.name ?? ''}`) && /polo|button|oxford|collar/i.test(`${top.kind ?? ''} ${top.name ?? ''}`)) out.push([0.3, 'Quarter zip over a collar, collar out']);
  // layering: short over long (a cropped jacket over a regular top)
  if (layer && top && layer.fit === 3 && top.fit !== 3) out.push([0.3, 'Short over long, the layering rule']);
  // shorts: boots are a hard look, clean sneakers or loafers work
  if (b && /short/i.test(`${b.kind} ${b.name}`) && shoes) /boot/i.test(`${shoes.kind} ${shoes.name}`) ? out.push([-0.6, 'Boots with shorts is a hard look']) : /sneaker|loafer|sandal|slide/i.test(`${shoes.kind} ${shoes.name}`) && out.push([0.2, `Shorts with ${shoes.kind || 'clean shoes'}`]);
  // your hair (Me): match it or contrast it near the face
  const HAIR = { blonde: ['purple', 'black', 'navy'], red: ['forest', 'green', 'olive', 'blue', 'navy'], brown: ['blue', 'light blue', 'navy', 'denim', 'teal'], black: ['white', 'cream', 'light grey', 'beige', 'light blue', 'pink', 'yellow'], grey: ['navy', 'burgundy', 'black'] };
  const faceCol = ps.filter(p => p.cat === 'Tops' || p.cat === 'Layers' || isHat(p)).map(p => colorName(p.color));
  if (TASTE.hair && !TASTE.good.length && !TASTE.avoid.length && faceCol.some(n => HAIR[TASTE.hair]?.includes(n))) out.push([0.25, `Plays off your ${TASTE.hair} hair`]);
  // your palette (Me): colors that suit you near the face, colors you avoid
  const face = ps.filter(p => p.cat === 'Tops' || p.cat === 'Layers' || isHat(p)).map(p => colorName(p.color));
  if (face.some(n => TASTE.avoid.includes(n))) out.push([-0.6, "A color you said doesn't suit you, near your face", 'c']);
  else if (face.some(n => TASTE.good.includes(n))) out.push([0.3, 'A color that suits you, up top', 'c']);
  if (c) out.push([0.4, `${cap(c.text)} · ${c.label}`, 'c']);
  const row = b && (/camo/i.test(printText(b)) ? CAMO : (isDenim(b) ? JEANS : TROUSERS)[colorName(b.color)]);
  const hit = row && ps.find(p => (p.cat === 'Tops' || p.cat === 'Layers') && row[1].split('+').some(w => alt(w).includes(colorName(p.color))));
  if (hit) out.push([0.4, `${row[0]} with ${colorName(hit.color)}, a go-to pairing`, 'c']);
  // camo up top works like camo pants: the same colors go with it (only when the pants didn't already say so)
  const camoUp = !hit && ps.find(p => (p.cat === 'Layers' || p.cat === 'Tops') && /camo/i.test(printText(p)));
  const camoHit = camoUp && ps.find(p => p !== camoUp && CLOTHES.includes(p.cat) && p.cat !== 'Shoes' && CAMO[1].split('+').some(w => alt(w).includes(colorName(p.color))));
  if (camoHit) out.push([0.3, `Camo with ${colorName(camoHit.color)}`, 'c']);
  // smart streetwear (@biancatomash): real tailoring (blazer, vest, trousers, loafers, a tie) kept casual by a tee, cap or jeans. Not a sweater over a tee.
  const tl = re => ps.filter(p => re.test(`${p.kind ?? ''} ${p.name ?? ''}`)).length; // a blazer, vest or tie alone is tailoring; trousers alone with a tee is just a fit
  const tailored = tl(/blazer|\bvest\b|waistcoat|\bsuit\b|\btie\b(?!.?dye)/i) || tl(/trouser|pleated|slacks|loafer|derby/i) >= 2;
  const polish = out.some(([, n]) => /same polish|over a dressy top/.test(n));
  if (tailored && !polish && !lo && cl.length >= 3 && ps.some(p => /\btees?\b|t-?shirt|baseball cap|\bcap\b|\bjeans?\b/i.test(`${p.kind ?? ''} ${p.name ?? ''}`))) out.push([0.3, 'Smart streetwear: dressy pieces kept casual']);
  // jeans and the top: dark jeans want a light top, light jeans a dark one, mid wash a neutral (reel DYnTEJWvKxK). Only when the jeans list above didn't already match.
  const up = layer ?? top;
  if (!hit && b && isDenim(b) && up) { const jl = hexToHsl(b.color).l, tl = hexToHsl(up.color).l;
    if (jl < 0.3 && tl > 0.65) out.push([0.3, 'Dark jeans, light top', 'c']); else if (jl > 0.55 && tl < 0.35) out.push([0.3, 'Light jeans, dark top', 'c']); else if (jl >= 0.3 && jl <= 0.55 && isNeutral(up.color)) out.push([0.2, 'Mid wash jeans, neutral top', 'c']); }
  // metal tone: silver near cool and dark colors, gold near warm ones, judged on the piece it sits on. A bonus only: gold on a black tee is a staple.
  const metal = ps.find(isMetal), mt = metal && (/gold/.test(metalOf(metal)) ? 'gold' : 'silver');
  const near = metal && (/chain|necklace|pendant/i.test(`${metal.name} ${metal.kind}`) && !waistChain(metal) ? neck ?? up : up);
  if (near && METAL[mt].includes(colorName(near.color))) out.push([0.2, `${cap(mt)} with ${colorName(near.color)}, the right metal`]);
  // v6.44: a chain, ring and watch all in one metal read as a set (rings and watches count now that Build holds five accessories)
  const metals = ps.filter(isMetal); if (metals.length >= 2 && new Set(metals.map(p => /gold/.test(metalOf(p)) ? 'gold' : 'silver')).size === 1) out.push([0.2, `All ${mt}: the metals match`]);
  const d = ps.filter(p => (p.cat === 'Bottoms' || p.cat === 'Layers' || p.cat === 'Tops') && isDenim(p));
  if (d.length >= 2) { // double denim: far apart or an exact match. One shade off reads as a miss.
    const gap = Math.abs(WASH(hexToHsl(d[0].color)) - WASH(hexToHsl(d[1].color)));
    // a denim shirt or denim jacket under a work or flight jacket barely shows
    const ot = bySlot(ps).Outer ?? (ps.filter(q => q.cat === 'Layers').length === 1 ? ps.find(q => q.cat === 'Layers') : null);
    const covered = d.some(p => p.cat !== 'Bottoms' && ps.some(q => q.cat === 'Layers' && q !== p && !isDenim(q) && (layerLevel(q) > layerLevel(p) || q === ot)));
    out.push(gap >= 2 ? [0.6, 'Denim washes far apart, clearly on purpose'] : colorDist(d[0].color, d[1].color) < 30 ? [0.6, 'Same denim head to toe, a matching set']
      : covered ? [0.2, 'Denim shirt under a jacket, a quiet layer']
      // v5.87: a denim shirt (not a jacket) with jeans in a clearly different wash is a look you wear (western shirt, light baggy jeans)
      : d.some(p => p.cat === 'Tops' || p.cat === 'Layers' && /shirt/i.test(`${p.kind ?? ''} ${p.name ?? ''}`)) && colorDist(d[0].color, d[1].color) >= 100 ? [0.3, 'Denim shirt and jeans in two washes']
      : [-1.5, gap ? 'Denim washes one shade apart look like a near miss' : 'Almost-matching denim looks like a mistake']);
  }
  if (TASTE.rules) styleRules(ps, out);
  return out.sort((x, y) => Math.abs(y[0]) - Math.abs(x[0]));
}

// ---------- your style rules (v6.53) ----------
// From 411 of your pins. On or off in Settings (TASTE.rules). Every one is a small nudge: what you saved, wore or marked a hit still wins.
// The list you read in Settings is STYLE_RULES in style.js.
const WARM_FACE = ['cream', 'beige', 'camel', 'brown', 'taupe', 'rust'], EARTHY = [...WARM_FACE, 'olive', 'sage', 'forest'];
const leatherTone = p => { const n = colorName(p.color); return n === 'black' ? 'black' : ['brown', 'camel', 'beige', 'taupe', 'rust', 'burgundy'].includes(n) ? 'brown' : null; };
const TROUSER = /trouser|pleated|slacks|dress ?pants?/i, GYM_SHOE = /foam|air ?max|runner|running|basketball|trainer|new balance|ultra ?boost|pegasus/i, COURT_SHOE = /air ?force|\baf-?1|dunk|jordan|\baj ?\d/i;
// v6.59: court sneakers (Jordans, Dunks, Air Force 1s) are fine under trousers, even when tagged running shoes. Only real runners cost points.
const runShoe = p => p.dress !== 2 && !COURT_SHOE.test(kn(p)) && GYM_SHOE.test(kn(p));
const graphicTee = p => p.cat === 'Tops' && /\bt-?shirt|\btee\b/i.test(kn(p)) && ['graphic', 'logo'].includes(patternOf(p)), dressPants = p => p.cat === 'Bottoms' && TROUSER.test(kn(p)) && dress(p) >= 1;
// v6.59: street on top, dressy below: a graphic tee with trousers, and no running shoes
export const highLow = ps => ps.some(graphicTee) && ps.some(dressPants) && !ps.some(p => p.cat === 'Shoes' && runShoe(p));
const HIGH_NECK = /turtle|mock ?neck|hoodie/i;
// grid prints (plaid, stripes) or organic ones (camo, floral); null when the print is unknown
const printType = p => /plaid|flannel|check|gingham|tartan|stripe|houndstooth|argyle/i.test(printText(p)) ? 'grid' : /camo|realtree|floral|flower|paisley|leopard|cheetah|zebra|snake|animal|tie.?dye|polka/i.test(printText(p)) ? 'organic' : null;
// two patterns: they share a color, one is a grid and one is organic, and something plain sits between them
function mixRule(ps, pats) {
  if (pats.length > 2) return [-0.9, 'Three patterns, keep two at most'];
  if (!printPair(ps)) return [-0.9, 'Two patterns need a color in common'];
  const [a, b] = pats.map(printType); if (a && a === b) return [-0.7, `Two ${a === 'grid' ? 'grids' : 'organic prints'}, mix one of each`];
  const by = bySlot(ps), line = ['Outer', 'Layers', 'Tops', 'Bottoms'].map(k => by[k]).filter(Boolean), [i, j] = pats.map(p => line.indexOf(p)).sort((x, y) => x - y);
  return j - i > 1 ? [-0.2, 'Two patterns with a plain piece between them'] : [-0.7, 'Put a plain piece between the two patterns'];
}
export const capShape = p => p.capShape ?? (/snapback|fitted|trucker/i.test(kn(p)) ? 'structured' : /beanie|\bdad\b|bucket/i.test(kn(p)) ? 'soft' : null);
// a basic is 1 point, a statement is 2; 7 to 10 reads finished (@valentin_essembl). v6.58: a statement is a print, a bold color, a logo up top,
// a cropped or wide shape, or a texture you can see (leather, suede, corduroy, wool, fleece). Leather shoes and accessories are basics.
export const isStatement = p => ['allover', 'graphic'].includes(patternOf(p)) || colored([p]).length > 0 || (p.cat === 'Tops' || p.cat === 'Layers') && (patternOf(p) === 'logo' || cropped(p)) || p.cat === 'Bottoms' && fit(p) === 2 && !/short/i.test(kn(p))
  || (p.cat === 'Shoes' ? material(p) === 'suede' : CLOTHES.includes(p.cat) && ['leather', 'suede', 'corduroy', 'fleece', 'wool'].includes(material(p)));
export const rule7 = ps => ps.reduce((n, p) => n + (isStatement(p) ? 2 : 1), 0);
function styleRules(ps, out) {
  const get = c => ps.find(p => p.cat === c), b = get('Bottoms'), shoes = get('Shoes'), cl = ps.filter(p => CLOTHES.includes(p.cat)), up = cl.filter(p => p.cat === 'Tops' || p.cat === 'Layers');
  // black near the face wants cream, camel or brown up top too. Below the waist it's fine.
  const dark = up.filter(p => colorName(p.color) === 'black');
  if (dark.length && !up.some(p => WARM_FACE.includes(colorName(p.color)))) out.push([dark.some(p => p.cat === 'Tops') ? -0.4 : -0.2, 'Cream, camel or brown up top would warm the black', 'c']);
  // two or three earth tones, one accent at most
  const names = new Set(cl.filter(p => !isDenim(p)).map(p => colorName(p.color))), earth = [...names].filter(n => EARTHY.includes(n)).length, accents = new Set(colored(cl).map(p => colorName(p.color)).filter(n => !EARTHY.includes(n))).size;
  if (accents > 1) { if (!out.some(([, n]) => /^Two loud colors/.test(n))) out.push([-0.4, 'More than one accent color, keep one', 'c']); }
  else if (earth === 2 || earth === 3) out.push([0.3, accents ? 'Earth tones with one accent' : 'Earth tones that sit together', 'c']);
  const hat = ps.find(isHat), sh = hat && capShape(hat);
  if (hat && cl.length > 2 && cl.reduce((t, p) => t + dress(p), 0) / cl.length >= 1.5) out.push([-0.4, 'Dressy enough to skip the cap']);
  else if (sh === 'structured') out.push([-0.5, 'A soft cap would be quieter']);
  else if (sh === 'soft' && isNeutral(hat.color)) out.push([0.3, 'Soft, low-key cap']);
  if (shoes && b && dress(b) === 2 && TROUSER.test(kn(b)) && runShoe(shoes)) out.push([-1, 'Sporty sneakers under dress trousers, try loafers or boots']);
  if (highLow(ps)) out.push([0.6, 'Graphic tee dressed up with trousers']);
  const top = bySlot(ps).Tops, lay = ps.filter(p => p.cat === 'Layers');
  const pts = rule7(ps); if (pts >= 7 && pts <= 10) out.push([0.5, `Rule of 7: ${pts} points`]); else if (pts > 10) out.push([-0.3, 'Over 10 points, a lot going on']);
  if (b && isOveralls(b)) {
    if (top && lay.some(p => /hoodie|sweater(?! vest)|sweatshirt|crewneck|(quarter|half)[ -]?zip|pullover/i.test(kn(p)))) out.push([-0.6, 'Bulky with a bib, try a jacket or overshirt']);
    else if (lay.some(p => /jacket|overshirt|flannel|shacket|coat/i.test(kn(p)))) out.push([0.3, 'An open layer over the bib']);
    if (top && !openShirt(top) && /\btees?\b|t-?shirt|thermal|henley|tank|long ?sleeve/i.test(kn(top))) out.push([0.4, 'A thin top under the bib']);
  }
  // your two uniforms
  if (top && b && shoes) {
    if (isDenim(b) && hexToHsl(b.color).l > 0.45 && ['white', 'cream'].includes(colorName(top.color)) && /tee|t-?shirt/i.test(kn(top)) && lay.some(p => denimJ(p) || /work|chore|duck|barn|detroit|carhartt/i.test(kn(p))) && /boot|derby|derbies/i.test(kn(shoes))) out.push([0.5, 'Your day uniform']);
    else if (TROUSER.test(kn(b)) && colorName(b.color) === 'black' && openShirt(top) && /loafer/i.test(kn(shoes))) out.push([0.5, 'Your night uniform']);
  }
}
// How to wear it: shirts go into trousers, tees stay out over jeans. null = nothing to say.
export const tuckTip = ps => { const { Tops: top } = bySlot(ps), b = ps.find(p => p.cat === 'Bottoms'); if (!TASTE.rules || !top || !b || cropped(top)) return null;
  return openShirt(top) && (TROUSER.test(kn(b)) || /chino/i.test(kn(b))) ? 'tuck the shirt in' : /tee|t-?shirt/i.test(kn(top)) && /jean/i.test(kn(b)) ? 'leave the tee untucked' : null; };
// A silver chain where the neck is open and the belt that matches the shoes. acc: what can be worn. skip: leave the chain off this one.
// ok: a last check on the whole look (one collection). judge(pieces): its score, or null. A style that turns the pair down gets one of them.
// Returns { ps, r } or null when there's nothing to add.
function finishWith(ps, acc, used, judge, skip = false, ok = () => true) {
  const add = [], put = list => { const p = list.filter(p => !(p.rate < 0) && ok([...ps, ...add, p])).sort((x, y) => (used.get(x.id) ?? 0) - (used.get(y.id) ?? 0))[0]; if (p) add.push(p); };
  const { Tops: top, Layers: lay } = bySlot(ps), b = ps.find(p => p.cat === 'Bottoms'), shoes = ps.find(p => p.cat === 'Shoes'), neck = p => /chain|necklace/i.test(kn(p)) && !waistChain(p) && !isBelt(p);
  if (!skip && top && !HIGH_NECK.test(kn(top)) && !(lay && /hoodie|turtle/i.test(kn(lay))) && !ps.some(p => neck(p) || /\btie\b(?!.?dye)/i.test(kn(p)))) put(acc.filter(p => p.cat === 'Accessories' && neck(p) && !/gold/i.test(`${metalOf(p) ?? ''} ${p.name}`)));
  if (b && shoes && leatherTone(shoes) && !ps.some(isBelt) && !isOveralls(b) && !/sweat|jogger|track|short|legging/i.test(kn(b))) put(acc.filter(p => isBelt(p) && leatherTone(p) === leatherTone(shoes)));
  for (const l of add.length > 1 ? [add, [add[0]], [add[1]]] : add.length ? [add] : []) { const r = judge([...ps, ...l]); if (r?.score != null) { for (const p of l) used.set(p.id, (used.get(p.id) ?? 0) + 1); return { ps: [...ps, ...l], r }; } }
  return null;
}

// One fix for a fit that feels off (builder hint). null = nothing to add.
export function fixTip(ps) {
  const warn = style(ps).find(([v]) => v < 0); if (warn) return warn[1]; // a rule the look breaks (two prints, leather on leather)
  const hs = new Set(colored(ps).map(p => colorName(p.color)));
  if (hs.size >= 3) return 'Busy? Keep one main color, let the rest go neutral';
  if (!hs.size && !prints(ps) && !ps.some(p => p.cat === 'Accessories')) return 'Plain? Add a cap, a chain or one pop of color';
  if (!ps.some(p => p.cat === 'Accessories')) return 'Details make the fit: add a hat, chain or bag';
  return null;
}

// ---------- your taste: learned from favorites, wears and "not for me" ----------
// Pairs of pieces you keep putting together score higher; pairs from looks you rejected score lower; a rejected look never comes back.
// ponytail: module-level state set by the app (setTaste) so every scorer sees it without threading opts through. Fine for one user.
let TASTE = { pair: new Map(), nope: new Set(), good: [], avoid: [], hair: null, cpair: new Map(), tpair: new Map(), never: new Set(), colorNo: new Set(), dressBias: 0, busyBias: 0, trusted: new Set(), shapes: new Set(), soft: new Map(), looks: [], near: new Map(), lane: null, busy: { colors: 0, prints: 0, layers: 0, acc: 0 } };
// liked/worn/nope: lists of piece-id arrays. good/avoid: color names. hair: black|brown|blonde|red|grey. likedColors: color-name lists of looks you saved or wore.
// v5.73: an entry is a list of ids, or { ids, w } with its own weight (old wears fade, worn-from-Today counts less: the app sets w).
// likedKinds: the same looks as type:color tokens ("hoodie:black"), so taste carries over to a new or replacement piece.
// trusted: looks you wore twice or marked a hit; no rule can block them. shapes: the fit shape of hits that worked because of the fit.
// pins: [hex, name] pairs you picked on a piece.
const W = x => Array.isArray(x) ? [x, 1] : [x.ids ?? [], x.w ?? 1];
export function setTaste({ liked = [], worn = [], nope = [], good = [], avoid = [], hair = null, likedColors = [], likedKinds = [], never = [], colorNo = [], dressBias = 0, busyBias = 0, shirtStack = false, skipped = [], trusted = [], shapes = [], pins = [], stacks = [], noStacks = [], colls = [], rules = false, looks = [], soft = null, busyOn = {}, lane = null } = {}) {
  // soft can be a function (v6.60): it scores your looks, so it has to run after the new taste is in, not with the old one
  PINS.clear(); for (const [h, n] of pins) PINS.set(h, n); isNeutral.memo?.clear();
  const pair = new Map(), bump = (ids, w) => { for (const [a, b] of pairs([...ids].sort())) pair.set(a + '|' + b, (pair.get(a + '|' + b) ?? 0) + w); };
  // v5.91: what you wore is the strongest evidence there is (0.5 → 0.8 of a saved look)
  liked.forEach(x => { const [ids, w] = W(x); bump(ids, w); }); worn.forEach(x => { const [ids, w] = W(x); bump(ids, 0.8 * w); });
  // v5.91: pieces you put in the same collection go together a little. A small collection says more than a big one (golf vs streetwear).
  for (const ids of colls) if (ids?.length > 1) { const w = Math.min(0.25, 8 / ids.length); for (const [a, b] of pairs([...new Set(ids)].sort())) pair.set(a + '|' + b, (pair.get(a + '|' + b) ?? 0) + w); } nope.forEach(ids => bump(ids, -1)); skipped.forEach(ids => bump(ids, -0.25)); // swiped past: a nudge, not a no
  const cpair = new Map(), tpair = new Map(); // color pairs you keep choosing (black + olive), and type:color pairs (black hoodie + olive cargos)
  for (const x of likedColors) { const [ns, w] = W(x); for (const [a, b] of pairs([...new Set(ns)].sort())) cpair.set(a + '|' + b, (cpair.get(a + '|' + b) ?? 0) + w); }
  for (const x of likedKinds) { const [ks, w] = W(x); for (const [a, b] of pairs([...new Set(ks)].sort())) tpair.set(a + '|' + b, (tpair.get(a + '|' + b) ?? 0) + w); }
  TASTE = { pair, nope: new Set(nope.map(ids => [...ids].sort().join())), good, avoid, hair, cpair, tpair, never: new Set(never.map(p => [...p].sort().join('|'))), colorNo: new Set(colorNo.map(p => [...p].sort().join('|'))), dressBias, busyBias, shirtStack, rules, soft: new Map(typeof soft === 'function' ? [] : soft ?? []), lane, looks: looks.map(l => l.filter(p => CLOTHES.includes(p.cat)).map(p => [p.cat, p.kind, colorName(p.color), p.id])).filter(l => l.length > 2), near: new Map(),
    busy: Object.fromEntries(['colors', 'prints', 'layers', 'acc'].map(k => [k, Math.min(1.5, (k === 'layers' ? 0 : busyBias) + (busyOn[k] ?? 0))])),
    trusted: new Set(trusted.map(ids => [...ids].sort().join())), shapes: new Set(shapes), stacks: new Set(stacks), noStacks: new Set(noStacks) };
  if (typeof soft === 'function') TASTE.soft = new Map(soft());
}
// A look's type:color tokens for likedKinds (clothes only).
export const kindTokens = ps => ps.filter(p => CLOTHES.includes(p.cat)).map(p => `${roleOf(p)}:${tone(p)}`);
// A look's fit shape: top width, pant width, shoe weight (for hits that worked because of the fit).
export const shapeOf = ps => { const { up, down } = proportion(ps), sh = ps.find(p => p.cat === 'Shoes'); return `${up ?? '-'}${down ?? '-'}${sh ? knownFit(sh) ?? fit(sh) : '-'}`; };
// v6.58: how close a look is to the 5 looks of yours it resembles most, by piece, type and color (0 to 1), so a new piece like your old ones counts too.
// The best sign there is: with your look hidden, it beats what you turned down 90% of the time. The color rules manage 45%.
// Each piece is compared to every look once and kept, so scoring thousands of looks stays quick.
const nearTo = p => { const k = `${p.id}|${p.kind}|${p.color}`; let v = TASTE.near.get(k); if (v) return v; const n = colorName(p.color); v = new Float32Array(TASTE.looks.length);
  TASTE.looks.forEach((l, i) => { let b = 0; for (const [cat, kind, col, id] of l) if (cat === p.cat) b = Math.max(b, id === p.id ? 1 : kind === p.kind ? (col === n ? 0.75 : 0.4) : col === n ? 0.3 : 0); v[i] = b; });
  TASTE.near.set(k, v); return v; };
function nearness(cl) { const L = TASTE.looks; if (L.length < 5 || !cl.length) return 0; const vs = cl.map(nearTo), top = [0, 0, 0, 0, 0];
  for (let i = 0; i < L.length; i++) { let s = 0; for (const v of vs) s += v[i]; s /= Math.max(cl.length, L[i].length); if (s > top[4]) { let j = 4; while (j && top[j - 1] < s) { top[j] = top[j - 1]; j--; } top[j] = s; } }
  return top.reduce((a, b) => a + b, 0) / 5; }
// v6.58: a rule you break often in your own looks counts for less, never for nothing (sneakers under trousers: 8% of your looks, half the cost).
// ponytail: share of your looks only; compare with what you turned down if a rule ever feels too soft
export function softRules(looks) { if (looks.length < 20) return []; const keep = TASTE, n = new Map(); TASTE = { ...TASTE, rules: true };
  try { for (const ps of looks) for (const [v, l] of style(ps)) if (v < 0) n.set(l, (n.get(l) ?? 0) + 1); } finally { TASTE = keep; }
  return [...n].filter(([, k]) => k > 2).map(([l, k]) => [l, Math.max(0.35, 1 - 6 * k / looks.length)]); }
// v6.05: taste in parts, so Why? can name each cause (a dress-bias penalty isn't "looks you passed on")
const tasteParts = (ps, noDress = false) => {
  const ids = ps.map(p => p.id).sort(); if (TASTE.nope.has(ids.join())) return null; // a whole look you said no to
  if (pairs(ids).some(([a, b]) => TASTE.never.has(a + '|' + b))) return null; // you said these two don't go
  const cn = [...new Set(ps.filter(p => p.cat !== 'Accessories').map(p => colorName(p.color)))].sort();
  const colorPen = pairs(cn).some(([a, b]) => TASTE.colorNo.has(a + '|' + b)) ? -2 : 0; // you said these colors don't work together
  const cl = ps.filter(p => CLOTHES.includes(p.cat)), dressPen = TASTE.dressBias && cl.length && !noDress ? -Math.abs(cl.reduce((t, p) => t + dress(p), 0) / cl.length - (1 + TASTE.dressBias)) * 0.8 : 0; // too dressy / too sporty
  // v6.58: the share of its pairs you've really put together (each pair tops out at 1), not the sum: the sum hit its cap on every look you own.
  // An accessory pair counts half: your go-to cap has been worn with everything, so it shouldn't lift every look it's in.
  const acc = new Set(ps.filter(p => p.cat === 'Accessories').map(p => p.id));
  const share = ids => { let t = 0, tw = 0; for (const [a, b] of pairs(ids)) { const w = acc.has(a) && acc.has(b) ? 0 : acc.has(a) || acc.has(b) ? 0.15 : 1; t += w * Math.max(-1, Math.min(1, TASTE.pair.get(a + '|' + b) ?? 0)); tw += w; } return t / (tw || 1); };
  // two layers: judged with both on and with either one off, best counts, so adding depth never makes a look less "you"
  const lay = ps.filter(p => p.cat === 'Layers'), tops = lay.length > 1 ? [null, ...lay] : [null];
  const together = Math.max(...tops.map(l => share(l ? ids.filter(x => x !== l.id) : ids)));
  const kt = pairs([...new Set(kindTokens(ps))].sort()).reduce((s, [a, b]) => s + (TASTE.tpair.get(a + '|' + b) ?? 0), 0);
  const shape = TASTE.shapes.size && complete(ps) && TASTE.shapes.has(shapeOf(ps)) ? 0.3 : 0;
  const cs = pairs([...new Set(ps.filter(p => p.cat !== 'Accessories').map(p => colorName(p.color)))].sort()).reduce((s, [a, b]) => s + (TASTE.cpair.get(a + '|' + b) ?? 0), 0);
  // "too busy" (Not for me): loud things that compete cost a little: a second bold color, prints next to it, a loud cap on top of that.
  // v6.57: a print alone and two layers over a top never count. v6.58: it asks what was too much, so each answer only touches that part;
  // layers count only if you say layers. Quiet accessories never count.
  const B = TASTE.busy, hue = p => hexToHsl(p.color).h, bold = colored(cl).filter((p, i, l) => !l.slice(0, i).some(q => hueDist(hue(q), hue(p)) <= 12)), hues = Math.max(0, bold.length - 1), pr = hues ? prints(ps) : Math.max(0, prints(ps) - 1), nLay = ps.filter(p => p.cat === 'Layers').length, loudAcc = colored(ps.filter(p => p.cat === 'Accessories')).length;
  const busyPen = -0.5 * (B.colors * hues + B.prints * pr + B.layers * Math.max(0, nLay - 1) + B.acc * (hues + pr >= 2 ? loudAcc : Math.max(0, loudAcc - 1)) + (B.colors && !B.layers ? B.colors * Math.max(0, nLay - 2) : 0));
  // v5.91: your evidence can outweigh the style rules (cap ±1.5 → ±2.5): rules are guardrails, your looks are the taste
  // v6.05: color-pair and type-pair taste capped at ±0.6 both ways (30 Pair check nos weighed 2.5x what 30 yeses earned)
  const cap = x => Math.max(-0.6, Math.min(0.6, x * 0.1));
  return { ev: Math.max(-1.5, 1.8 * together + 0.5 * (cap(cs) + cap(kt)) + shape), near: Math.max(0, Math.max(...tops.map(l => nearness(l ? cl.filter(p => p !== l) : cl))) - 0.25) * 5, colorPen, dressPen, busyPen };
};
const taste = (ps, noDress = false) => { const r = tasteParts(ps, noDress); return r && r.ev + r.near + r.colorPen + r.dressPen + r.busyPen; };


// Known sneakers have a known shape: the AI's fit guess shouldn't call Air Force 1s sleek. null = not a model we know.
const SHOE_FITS = [[/yeezy ?(500|700)|foam|bapesta|triple ?s|platform|chunky|runner|timberland|\btimbs?\b|work ?boot|6 ?inch/i, 2], [/air ?force|af1|dunk|jordan ?1|aj1|350|vans|converse|chuck/i, 1], [/loafer|oxford|derby|chelsea|samba|gazelle|spezial|ballet/i, 0]];
const BRAND_FITS = [[/essentials|fear of god|\bfog\b|gallery dept|balenciaga|vetements|represent|cole buxton|entire studios/i, 2]]; // tops these brands cut oversized
export const knownFit = p => p.cat === 'Shoes' ? SHOE_FITS.find(([re]) => re.test(`${p.name ?? ''}`))?.[1] ?? null
  : (p.cat === 'Tops' || p.cat === 'Layers') && p.fit !== 3 ? BRAND_FITS.find(([re]) => re.test(`${p.brand ?? ''} ${p.name ?? ''}`))?.[1] ?? null : null;

// Suggest it less / more (piece page): rate -1 = special occasion only (boots for a wedding), +1 = pieces you're trying to wear.
const pull = ps => ps.reduce((t, p) => t + (p.rate > 0 ? 0.6 : p.rate < 0 ? -2.5 : 0), 0);
// v6.58: one place adds a look up, so the number and "why it works" can't disagree. Rows are [label, value, group].
// Good points count half (nearly every look had 3 or 4, so they said little), and so do small warnings; real warnings count in full, and your own looks weigh the most.
// opts.memo (v6.60): bestMode asks about the same look once per style; what doesn't depend on the style is worked out once
function tally(ps, mode, opts = {}) {
  const M = opts.memo ?? {};
  // A cap or shoes repeating a color from the print up top belongs to that print's palette, so the color rule judges the fit without them.
  const ech = M.ech ??= echoes(ps), raw = MODES[mode].score(ps, opts) ?? (ech.length ? MODES[mode].score(ps.filter(p => !ech.some(e => e.p === p)), opts) : null);
  // a look you saved or wore (v6.58, it took two wears or a hit): your evidence beats the rules, in every style
  const trust = M.trust ??= TASTE.trusted.has(ps.map(p => p.id).sort().join());
  if (raw == null && !trust) return null;
  const tp = M.tp !== undefined ? M.tp : (M.tp = tasteParts(ps, opts.noDress)); if (tp == null) return null; // you said "not for me" to this exact look
  const pr = M.pr ??= proportion(ps); if (pr.veto && !trust) return null; // one deal-breaker outweighs any number of good points
  const rows = [], add = (l, v, g) => { if (v) rows.push([l, v, g]); }, st = M.st ??= style(ps), nAcc = ps.filter(p => p.cat === 'Accessories').length;
  add('A full outfit that passes your rules', 1.6, 'base');
  add(`Color rule: ${MODES[mode].label}`, Math.max(-1.5, Math.min(3, raw ?? 1.5)) * 0.4, 'color'); // most looks get full points here, so it counts 1.2 at most (it was 3)
  // one color idea pays once: the best one counts, the next one half, the rest nothing ("red + black" and "red as the small pop" are the same idea)
  let ideas = 0; for (const e of ech.slice(0, 2)) { add(`${e.p.name} picks up the ${colorName(e.p.color)} in the ${e.from.name}`, 0.35, 'color'); ideas = 1; }
  const good = st.filter(([v, , g]) => v > 0 && g !== 'c'), room = 0.5 * Math.min(1, 1.6 / (good.reduce((s, [v]) => s + v, 0) || 1));
  for (const [v, l, g] of st) if (v < 0) add(l, v * (v > -0.3 ? 0.5 : 1) * (TASTE.soft.get(l) ?? 1), g === 'c' ? 'color' : 'style'); else if (g !== 'c') add(l, v * room, 'style'); else if (ideas < 2) add(l, v * (ideas++ ? 0.25 : 0.5), 'color');
  for (const [v, l] of pr.list) add(l, v > 0 ? v * 0.5 : v, 'fit');
  add(`Finished with ${nAcc} accessor${nAcc === 1 ? 'y' : 'ies'}`, nAcc ? nAcc > 1 ? 0.23 : 0.15 : 0, 'style'); // a hat or chain finishes the look; a second adds less (v5.87)
  add(`Right for a ${MODES[mode].label.toLowerCase()} capsule`, TASTE.lane === mode ? 0.3 : 0, 'style');
  add(tp.ev > 0 ? 'You wear these together' : 'Close to looks you passed on', tp.ev, 'you'); add('Like outfits you saved or wore', tp.near, 'you');
  add("Colors you said don't go together", tp.colorPen, 'color'); add(`${TASTE.dressBias > 0 ? 'More casual' : 'Dressier'} than you like`, tp.dressPen, 'you'); add('Bold pieces competing, and you asked for calmer looks', tp.busyPen, 'color');
  // depth is what your best looks have (you said so), and a new look with nothing wrong isn't punished for being new
  add('Layered right: a top and two layers', ps.filter(p => p.cat === 'Layers').length > 1 && stackOk(ps) ? 0.4 : 0, 'style');
  add('Nothing to fix', rows.some(r => r[1] <= -0.3) ? 0 : 0.8, 'style');
  return { rows, total: rows.reduce((s, r) => s + r[1], 0), ech, st, pr, mine: tp.ev + tp.near >= 1.8 };
}
// Returns { score, note } or null. Color mode decides if it's allowed; proportions can veto or boost.
export function scoreOutfit(ps, mode, opts = {}) {
  const r = tally(ps, mode, opts); if (!r) return null;
  const e = r.ech[0], good = r.st.find(([v, n]) => v > 0 && !/^Rule of 7/.test(n)); // the caption says what works; warnings go to the builder's tip (fixTip)
  const note = e ? `${e.p.name} picks up the ${colorName(e.p.color)} in the ${e.from.name}` : good ? good[1] : r.pr.list.find(([v]) => v > 0)?.[1] ?? 'Balanced, regular proportions'; // never pitches a look with its flaw
  return { score: r.total, warn: r.pr.score < 0, note: r.mine && !e ? `${note} · like looks you've saved` : note };
}

// Graphic/print colors: an item's `accents` are the colors in it besides its base color (the red logo on a black tee).
// A hat, bag/chain or shoes in one of those colors (not a neutral — those go with anything) ties the fit together.
export function echoes(ps) {
  const src = ps.filter(p => (p.cat === 'Tops' || p.cat === 'Layers') && p.accents?.length), out = [];
  for (const p of ps) {
    if ((p.cat !== 'Accessories' && p.cat !== 'Shoes') || isNeutral(p.color) || isMetal(p)) continue;
    const from = src.find(s => s.accents.some(a => !isNeutral(a) && sameHue(a, p.color))); // a grey wash or white text isn't a color to pick up
    if (from) out.push({ p, from });
  }
  return out;
}

// Close in color AND in hue: in dark colors the RGB distance alone calls brown and forest green "the same".
const sameHue = (a, b) => { const x = hexToHsl(a), y = hexToHsl(b); return colorDist(a, b) < 80 && x.s >= 0.25 && y.s >= 0.25 && hueDist(x.h, y.h) <= 25; };

// Base color + up to 3 accents from a piece's colors ([{hex, share}], biggest first): far enough from the base and from each other.
// A darker or lighter version of the main color (the shadowed side of a green jacket) is not a second color.
export const isShade = (a, b) => { const x = hexToHsl(a), y = hexToHsl(b); return x.s >= 0.2 && y.s >= 0.2 && hueDist(x.h, y.h) <= 25; };
export function accentsOf(palette, base, min = 0.03) {
  const out = [];
  for (const c of palette) if (c.share >= min && colorDist(c.hex, base) > 90 && !isShade(c.hex, base) && out.every(a => colorDist(a, c.hex) > 70)) out.push(c.hex);
  return out.slice(0, 3);
}

// Accessories split into two slots so a fit can carry a hat AND a chain or bag.
export const isHat = p => p.cat === 'Accessories' && /cap|hat|beanie|fitted|bucket/i.test(`${p.name} ${p.kind}`);
// Belts get their own spot, so a fit can be cap + chain + belt. Build offers it; suggestions add one only now and then.
// v6.20: a belt or wallet chain hangs off the belt loops, so it's an accessory you wear WITH a belt (it took the belt's spot, and "+ accessory" never listed it).
// A chain belt (a belt made of chain) is still a belt.
// (name and type checked apart: "chain belt" + "chain belt" joined reads "belt chain")
const WAIST_CHAIN = /wallet chain|belt chain|pants? chain|jean chain|key chain/i, waistChain = p => WAIST_CHAIN.test(p.name ?? '') || WAIST_CHAIN.test(p.kind ?? '');
export const isBelt = p => p.cat === 'Accessories' && /belt/i.test(`${p.name} ${p.kind}`) && !waistChain(p);
export const SLOTS = {
  Tops: p => p.cat === 'Tops', Layers: p => p.cat === 'Layers', Bottoms: p => p.cat === 'Bottoms', Shoes: p => p.cat === 'Shoes',
  Hat: isHat, Belt: isBelt, Accessory: p => p.cat === 'Accessories' && !isHat(p) && !isBelt(p),
};
// Accessories past the first: Extra, then Extra2 to Extra4 (a hat and a belt have their own slots)
export const EXTRA_SLOTS = ['Extra', 'Extra2', 'Extra3', 'Extra4'];
export const slotOf = p => Object.keys(SLOTS).find(k => SLOTS[k](p));

// Flat-lay boxes for a 100 × 125 card: { slot: [left%, top%, width%, height%] }, never overlapping.
// Stacked the way it's worn: hat on top, layer + top, chain or bag beside the torso, pants, shoes at the bottom.
// Pieces get as much room as the card allows (big and even beats true-to-scale), but a cap still stays smaller than a tee.
export function flatLayout(slots) {
  const has = x => slots.includes(x), hat = has('Hat'), acc = has('Accessory'), belt = has('Belt'), extra = EXTRA_SLOTS.some(has), layer = has('Layers'), outer = layer && has('Outer');
  const y0 = hat ? 20 : 3, th = hat ? 38 : 50, side = acc || belt || extra ? 22 : 0, tw = 100 - side - 4, box = {};
  if (hat) box.Hat = [38, 1, 24, 18];
  // jacket, flannel, tee: outermost on the left and in front (the card stacks them), each overlapping the next, so three pieces
  // aren't squeezed into thirds (v5.87)
  // v6.05: three on top overlap more, so a long sleeve, tee and jacket read as one stack, not three pieces side by side
  if (outer) { box.Outer = [2, y0, tw * 0.54, th]; box.Layers = [2 + tw * 0.24, y0 + 2, tw * 0.48, th - 4]; box.Tops = [2 + tw * 0.48, y0 + 4, tw * 0.52, th - 8]; }
  else if (layer) { box.Layers = [2, y0, tw * 0.52, th]; box.Tops = [2 + tw * 0.52, y0 + 2, tw * 0.48, th - 4]; }
  else box.Tops = [2 + tw * 0.1, y0, tw * 0.8, th];
  // v6.43: the side column stacks chain or bag, belt, then more accessories (rings, watch, bracelet), shrinking to fit above the card's bottom
  const col = ['Accessory', 'Belt', ...EXTRA_SLOTS].filter(has), hs = col.map(k => k === 'Accessory' ? 24 : 18), fit = Math.min(1, (123 - y0 - 6 - 2 * (col.length - 1)) / hs.reduce((a, b) => a + b, 0));
  let cy = y0 + 6; col.forEach((k, i) => { box[k] = [100 - side, cy, side - 2, hs[i] * fit]; cy += hs[i] * fit + 2; });
  const by = y0 + th + 2; box.Bottoms = [26, by, 48, 100 - by]; box.Shoes = [24, 101, 52, 21]; // shoes big enough to read
  return Object.fromEntries(Object.entries(box).filter(([k]) => slots.includes(k)).map(([k, [x, y, w, h]]) => [k, [x, y / 1.25, w, h / 1.25].map(v => +v.toFixed(2))]));
}

// A look's pieces by slot. Two layers (tee + flannel + jacket): the lighter one is Layers, the heavier one Outer.
// A button-up worn open over a tee is a layer: tee + denim shirt + jacket = Tops, Layers, Outer.
// a shirt worn open is a shirt, whatever its name says (flannel)
// v6.46: a thermal or waffle is a base layer, even named crewneck, so a tee or shirt can go over it
const layerLevel = p => openShirt(p) || underTop(p) ? 1 : level(p);
// a collared shirt, whether it's saved as a top (button-up) or a layer (flannel overshirt, shacket). Jackets, vests and knits aren't.
const shirtish = p => openShirt(p) || p.cat === 'Layers' && /flannel|overshirt|shacket|\bshirt\b/i.test(p.kind || p.name || '') && !/jacket|vest/i.test(p.kind || '');
// a denim jacket goes under a heavier jacket (tee, Levi's trucker, Carhartt or flight jacket: your favorite fits, 2026-11-29)
const denimJ = p => p.cat === 'Layers' && /denim jacket|jean jacket|trucker/i.test(`${p.kind ?? ''} ${p.name ?? ''}`) && !/cord/i.test(`${p.name ?? ''} ${p.material ?? ''}`);
// leather shoes and boots carry wide pants fine (loafers or brown boots under wide jeans: 6 of your 20 favorite fits)
const solidShoe = p => /loafer|derby|oxford|boot|chelsea|clog|mule|timb/i.test(`${p.kind ?? ''} ${p.name ?? ''}`);
// v6.53: where a piece can go in a stack, your pick on its page (p.layerRole). Without one it's a guess from the type, and the rules below decide.
export const LAYER_ROLES = ['under', 'middle', 'outside'];
export const layerRoles = p => p.layerRole?.length ? p.layerRole : p.cat === 'Tops' ? (openShirt(p) ? (overType(p) ? LAYER_ROLES : ['under', 'middle']) : ['under']) : shirtish(p) || denimJ(p) ? ['middle', 'outside'] : level(p) <= 2 ? ['middle'] : ['outside'];
// your pick as yes or no; null = you haven't said
const says = (p, r) => p.layerRole?.length ? p.layerRole.includes(r) : null;
// a denim jacket or denim shirt goes under a flannel or chore coat (your style rules), and so does whatever you tagged that way
const denimUnder = (m, o) => !!TASTE.rules && isDenim(m) && (openShirt(m) || denimJ(m)) && o.cat === 'Layers' && !isDenim(o) && level(o) >= 3 && !NOT_OUTER.test(kn(o));
const goesUnder = (m, o) => denimUnder(m, o) || !!((says(m, 'under') || says(m, 'middle')) && says(o, 'outside'));
export const openShirt = p => p.cat === 'Tops' && /button|denim shirt|chambray|oxford|camp shirt|bowling|work shirt|western|overshirt|flannel/i.test(`${p.kind ?? ''} ${p.name ?? ''}`);
// v5.97: a thermal, waffle, henley or long sleeve goes under a tee (tee over a thermal), so two plain tops can stack
export const underTop = p => p.cat === 'Tops' && /thermal|waffle|long ?sleeve|henley|turtle ?neck|mock ?neck|base ?layer/i.test(`${p.kind ?? ''} ${p.name ?? ''}`);
export const stacksOver = (p, q) => p.cat === 'Tops' && q.cat === 'Tops' && p !== q && (openShirt(p) ? !openShirt(q) : !openShirt(q) && underTop(q) && !underTop(p));
export function bySlot(ps, outerId = null, acc2Id = null) {
  // the tee goes under a shirt, the thermal under the tee
  const tops = ps.filter(p => p.cat === 'Tops').sort((a, b) => openShirt(a) - openShirt(b) || underTop(b) - underTop(a) || level(a) - level(b));
  const by = {}, ls = [...tops.slice(1), ...ps.filter(p => p.cat === 'Layers')];
  for (const p of ps) { const sl = slotOf(p); if (sl && sl !== 'Layers' && !(sl === 'Tops' && p !== tops[0])) by[sl] ??= p; }
  // same level: the jacket goes on top of the flannel (v5.77)
  const out = ls.length > 1 ? ls.find(p => p.id === outerId) ?? [...ls].sort((a, b) => layerLevel(b) - layerLevel(a) || (shirtish(a) + denimJ(a)) - (shirtish(b) + denimJ(b)))[0] : null;
  if (ls.length) by.Layers = ls.find(p => p !== out); if (out) by.Outer = out;
  if (!by.Tops && by.Layers && !by.Outer && level(by.Layers) <= 2) { by.Tops = by.Layers; delete by.Layers; } // a hoodie on its own is the top
  const accs = ps.filter(p => slotOf(p) === 'Accessory'); // a chain AND a bag: the second one is Extra
  // v6.43: a third, fourth, fifth (rings, watch, bracelet) go in Extra2 to Extra4, in the order you added them
  if (accs.length > 1) { by.Extra = accs.find(p => p.id === acc2Id) ?? accs.at(-1); const rest = accs.filter(p => p !== by.Extra); by.Accessory = rest[0]; rest.slice(1, EXTRA_SLOTS.length).forEach((p, i) => { by[EXTRA_SLOTS[i + 1]] = p; }); }
  return by;
}
// A wearable look: something on top, bottoms, shoes. Hoodies, sweaters and quarter zips live in Layers but still count as the top
// of a look you saved without a tee (Today pairs them with one).
export const isTopish = p => p.cat === 'Tops' || p.cat === 'Layers' && level(p) <= 2;
export const complete = ps => ps.some(isTopish) && ps.some(p => p.cat === 'Bottoms') && ps.some(p => p.cat === 'Shoes');
// Builder: try every piece that fits `slot` in the current outfit, best first. score null = breaks every style rule.
export function rankSwaps(items, outfit, slot, modes = Object.keys(MODES).filter(k => !MODES[k].hidden), { rest = outfit.filter(p => !SLOTS[slot](p)), fits = SLOTS[slot], ctx = null } = {}) {
  // v6.52 ctx: { colls, looks } so the order also follows your collections, how you layer and what you've worn (the score shown stays the style score)
  const cands = items.filter(fits), sets = ctx && collSets(ctx.colls), coll = sets?.one?.(rest) ? sets : null, v = ctx ? voter(ctx.looks ?? [])(rest, cands) : null;
  const extra = (ps, item) => !ctx || !rest.length ? pull([item]) : pull([item]) + nudges(ps, { coll }) + 2 * (v.get(item) ?? 0) - (coll && !coll.one(ps) ? 2 : 0) - (stackOk(ps) ? 0 : 2);
  return cands.map(item => {
    const ps = [...rest, item];
    let best = null;
    for (const m of modes) { /* half-built outfits score too: only the rules whose pieces are there count */ const r = scoreOutfit(ps, m); if (r && (!best || r.score > best.score)) best = { ...r, mode: m }; }
    if (!best && !rest.length) return { item, score: -9, mode: null, note: null }; // nothing else picked: nothing to clash with (it just ranks last)
    return { item, rank: best ? best.score + extra(ps, item) : null, score: best?.score ?? null, mode: best?.mode, note: best?.note ?? (proportion(ps).veto ? proportion(ps).note : null) }; // a clash says why when it's the shape
  }).sort((a, b) => (b.rank ?? b.score ?? -99) - (a.rank ?? a.score ?? -99));
}

// Best style for a whole outfit (builder header). null = no style rule accepts it.
// why: false skips the reason a look fails, the slow part when thousands of looks are only being counted
export function bestMode(ps, modes = Object.keys(MODES).filter(k => !MODES[k].hidden), { why = true } = {}) {
  if (!complete(ps)) return null;
  let best = null; const memo = {};
  for (const m of modes) { const r = scoreOutfit(ps, m, { memo }); if (r && (!best || r.score > best.score)) best = { ...r, mode: m }; }
  return best ?? { score: null, note: why ? whyNot(ps).note : null };
}

// k-means on [r,g,b] samples → the main colors (share ≥ min), biggest first. Seeds spread by brightness so it's deterministic.
export function extractPalette(px, k = 5, min = 0.06) {
  if (!px.length) return [];
  const sorted = [...px].sort((a, b) => a[0] + a[1] + a[2] - (b[0] + b[1] + b[2]));
  let cs = Array.from({ length: k }, (_, i) => sorted[Math.floor((i + 0.5) * sorted.length / k)]), counts = [];
  for (let it = 0; it < 12; it++) {
    const sum = cs.map(() => [0, 0, 0, 0]);
    for (const p of px) {
      let bi = 0, bd = Infinity;
      cs.forEach((c, i) => { const d = (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2; if (d < bd) { bd = d; bi = i; } });
      const s = sum[bi]; s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; s[3]++;
    }
    cs = sum.map((s, i) => s[3] ? [s[0] / s[3], s[1] / s[3], s[2] / s[3]] : cs[i]);
    counts = sum.map(s => s[3]);
  }
  const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
  const out = [];
  cs.map((c, i) => ({ hex: hex(c), share: counts[i] / px.length })).sort((a, b) => b.share - a.share)
    .forEach(c => { const twin = out.find(o => colorDist(o.hex, c.hex) < 45); if (twin) twin.share += c.share; else out.push(c); }); // merge near-duplicates
  return out.filter(c => c.share >= min);
}

// ponytail: random sampling, not exhaustive search. Fine for a few hundred items; enumerate if results get repetitive.
const isBag = p => p.cat === 'Accessories' && /\bbag|backpack|tote|purse|satchel|pouch/i.test(`${p.kind ?? ''} ${p.name ?? ''}`);
export function generate(items, mode, { anchor, fixed = [], palette, inspo, n = 12, tries = 1500, rand = Math.random, layerOdds = 0.5, layer2Odds = 0, maxUse = null, alone = false, noDress = false, stack3 = false, lift = () => 0 } = {}) {
  const by = Object.fromEntries(Object.keys(SLOTS).map(s => [s, items.filter(SLOTS[s])]));
  if (alone) by.Tops = items.filter(isTopish); // "wear hoodies alone": a hoodie or sweater can be the top
  const pinned = [anchor, ...fixed].filter(Boolean), forced = new Set(pinned.map(slotOf)), extra = [];
  // two picked pieces in one slot (a tee and an open shirt, a chain and a bag): the first fills it, the others go in every look too
  for (const p of pinned) { const sl = slotOf(p); if (by[sl]?.length === 1 && pinned.includes(by[sl][0])) extra.push(p); else by[sl] = [p]; }
  if (!by.Tops.length || !by.Bottoms.length || !by.Shoes.length) return [];
  const pick = a => a[Math.floor(rand() * a.length)], opts = { palette, inspo, noDress };
  const seen = new Map(), blocked = new Map();
  for (let t = 0; t < tries; t++) {
    const ps = [pick(by.Tops), pick(by.Bottoms), pick(by.Shoes), ...extra];
    // never the same piece twice, and one bag at most (a crossbody and a waist bag together came up 4 times in 120 cards)
    const add = (slot, odds) => { const bag = ps.some(isBag), left = by[slot].filter(p => !ps.includes(p) && !(bag && isBag(p))); if (left.length && (forced.has(slot) || rand() < odds)) ps.push(pick(left)); };
    // layer2Odds: a second layer on cold days (tee, hoodie, jacket)
    add('Layers', layerOdds);
    // stack3 (Today, v5.84): a second layer only where it makes the one 3-layer look you wear (tee, flannel, jacket); random ones were thrown away
    if (layer2Odds && ps.some(p => p.cat === 'Layers')) { const l1 = ps.find(p => p.cat === 'Layers');
      if (!stack3) add('Layers', layer2Odds);
      else if (!notBase(ps[0]) && rand() < layer2Odds) { const left = by.Layers.filter(p => p !== l1 && (mayStack(l1, p) || mayStack(p, l1))); if (left.length) ps.push(pick(left)); } } // v5.87: a cap and a bag on almost every card read samey. A cap often, a chain or bag about a third of the time, and a belt mostly
    // where the waist shows (a tank, a button-up, trousers or jeans), as in your favorite fits.
    const waist = /tank|button|oxford|chambray|denim shirt|polo/i.test(`${ps[0].kind ?? ''} ${ps[0].name ?? ''}`) || cropped(ps[0]) || /trouser|jean|chino|slacks/i.test(`${ps[1].kind ?? ''}`);
    add('Hat', TASTE.rules ? 0.4 : 0.7); add('Accessory', TASTE.rules ? 0.15 : 0.4); add('Accessory', 0.05); if (forced.has('Belt') || !isOveralls(ps[1])) add('Belt', TASTE.rules ? 0 : waist ? 0.22 : 0.03);
    const key = ps.map(p => p.id).sort().join();
    if (seen.has(key)) continue;
    const r = scoreOutfit(ps, mode, opts);
    if (r) seen.set(key, { key, items: ps, note: r.note, warn: r.warn, score: r.score + pull(ps) + lift(ps) + rand() * 0.3 });
    else if (MODES[mode].score(ps, opts) != null) { // color rule passed, so the shape is what blocked it
      const pr = proportion(ps); if (pr.veto) blocked.set(pr.note, (blocked.get(pr.note) ?? 0) + 1);
    }
  }
  // v5.73: random tries cover a sliver of a big closet. Polish the 3 best with one-piece swaps (pants, shoes, layer), 12 tries a slot.
  // ponytail: sampled swaps, not every piece (every piece made Today 2.5x slower on 240 pieces)
  if (tries >= 1000) { const tried = new Set(seen.keys());
    for (const o of [...seen.values()].sort((a, b) => b.score - a.score).slice(0, 3)) for (const slot of ['Bottoms', 'Shoes', 'Layers']) {
      const cur = !forced.has(slot) && o.items.find(SLOTS[slot]); if (!cur) continue;
      for (let k = 0; k < Math.min(12, by[slot].length); k++) { const p = pick(by[slot]); if (o.items.includes(p)) continue; const ps = o.items.map(x => x === cur ? p : x), key = ps.map(x => x.id).sort().join(); if (tried.has(key)) continue; tried.add(key);
        const r = scoreOutfit(ps, mode, opts); if (r) seen.set(key, { key, items: ps, note: r.note, warn: r.warn, score: r.score + pull(ps) + lift(ps) + rand() * 0.3 }); } } }
  // Greedy pick with a reuse penalty, so one great pair of cargos doesn't star in every idea.
  const left = [...seen.values()], used = new Map(), out = [];
  const cap = maxUse ?? Math.max(2, Math.ceil(n / 4)); // no piece in more than ~a quarter of the ideas (the same cap + chain in every fit)
  const reuse = o => o.items.reduce((t, p) => { const u = used.get(p.id) ?? 0; return t + u + (u >= (p.rate < 0 ? 1 : cap) ? 5 : 0); }, 0); // "less" pieces: one idea at most
  while (out.length < n && left.length) {
    let bi = 0;
    for (let i = 1; i < left.length; i++) if (left[i].score - 0.45 * reuse(left[i]) > left[bi].score - 0.45 * reuse(left[bi])) bi = i;
    const o = left.splice(bi, 1)[0]; out.push(o);
    for (const p of o.items) used.set(p.id, (used.get(p.id) ?? 0) + 1);
  }
  out.blocked = [...blocked].sort((a, b) => b[1] - a[1])[0]?.[0]; // most common deal-breaker, to explain empty results
  return out;
}

// ---------- "see what you can make" + today's picks ----------
const VISIBLE = () => Object.keys(MODES).filter(k => !MODES[k].hidden);
// Best outfits across every style, varied: caps how often one piece (other than the anchor) can show up, so a deck isn't
// twelve looks around the same pants and cap. A second, looser pass fills up if the closet is too small for the caps.
function varied(list, n, base = { Tops: 2, Layers: 2, Bottoms: 2, Shoes: 2, Accessories: 2 }, closet = null) {
  const used = new Map(), out = [], sorted = list.sort((a, b) => b.score - a.score);
  // scarce kinds may repeat more (3 layers on a cold day can't cover 12 cards once each); plentiful ones stay at the base cap
  // need = how many of that kind n outfits use (a hat and a chain each = 2 accessories per card), own = how many different ones exist
  const of = (o, cat) => o.items.filter(p => p.cat === cat && p !== o.anchor);
  // own: what you actually have (closet), not what the candidates happen to show; candidates lean on a few strong pieces and made the cap balloon
  const own = cat => (closet ? closet.filter(p => p.cat === cat).length : new Set(list.flatMap(o => of(o, cat).map(p => p.id))).size) || 1, need = cat => n * list.reduce((t, o) => t + of(o, cat).length, 0) / (list.length || 1);
  const caps = Object.fromEntries(Object.entries(base).map(([c, v]) => [c, Math.max(v, Math.ceil(need(c) / own(c)))]));
  // second pass: one more pants/shoes each. A layer stays at its cap (it's what you notice), and so does a top capped at 1 (Today's "a new top every card")
  const loose = Object.fromEntries(Object.entries(caps).map(([c, v]) => [c, c === 'Layers' || c === 'Tops' && base.Tops === 1 ? v : v + 1]));
  // the last pass (closet too small for half a set) lifts every cap but a layer's: one jacket on 10 of 12 cards reads as broken (v5.86)
  const last = { Layers: caps.Layers + 1 };
  for (const pass of [0, 1, 2]) { const cap = pass === 0 ? caps : pass === 1 ? loose : out.length < n / 2 ? last : undefined; if (cap === undefined) break; for (const o of sorted) { // last pass (no caps) only when the closet is too small for half a set
    if (out.length === n) return out;
    if (out.includes(o)) continue;
    const main = o.items.filter(p => p !== o.anchor);
    // "less" pieces: one card at most. v6.46: unless it's your only one of its kind (golf shoes in a golf capsule), or the deck stops at one card
    if (cap && main.some(p => (used.get(p.id) ?? 0) >= (p.rate < 0 && own(p.cat) > 1 ? 1 : cap[p.cat] ?? (cap === last ? Infinity : 2)))) continue;
    if (cap === caps && out.some(x => main.filter(p => p.cat !== 'Accessories' && x.items.includes(p)).length >= 2)) continue; // same jacket AND same shoes as an earlier card: too close
    out.push(o); main.forEach(p => used.set(p.id, (used.get(p.id) ?? 0) + 1));
  } } // the uncapped pass only runs when the closet is too small for half a set
  return out;
}
const collect = (items, opts, modes = VISIBLE(), per = 10) => {
  const best = new Map();
  for (const m of modes) for (const o of generate(items, m, { n: per, ...opts })) if ((best.get(o.key)?.score ?? -99) < o.score) best.set(o.key, { ...o, mode: m, anchor: opts.anchor });
  return [...best.values()];
};
// v6.15: around one piece, styles take turns (classic, tonal, color pop, streetwear... not 5 classics), and a look made of the same kinds
// as one already shown (polo + trousers + sneakers again, just other colors) waits until every new mix has had a turn.
// Then the usual piece caps so one pair of pants can't fill the list. opts.tries: fewer random tries for quick checks.
export const madeWith = (items, anchor, n = 5, opts = {}) => {
  const all = collect(items, { anchor, ...opts }, VISIBLE(), Math.max(10, n * 2)).sort((a, b) => b.score - a.score), main = o => o.items.filter(p => p !== anchor && p.cat !== 'Accessories');
  const kinds = o => main(o).map(p => `${p.cat}:${p.kind}`).sort().join(), lanes = Object.values(Object.groupBy(all, o => o.mode)), seen = new Set(), used = new Map(), out = [];
  // first pass: a new mix of kinds, no piece on more than 2 cards, a "less" piece on 1; second pass: whatever's left, best first
  const ok = o => !seen.has(kinds(o)) && main(o).every(p => (used.get(p.id) ?? 0) < (p.rate < 0 ? 1 : 2));
  for (const fresh of [true, false]) for (let more = true; more && out.length < n;) { more = false;
    for (const l of lanes) { const i = l.findIndex(o => !fresh || ok(o)); if (i < 0) continue; const [o] = l.splice(i, 1); seen.add(kinds(o)); main(o).forEach(p => used.set(p.id, (used.get(p.id) ?? 0) + 1)); out.push(o); more = true; if (out.length === n) break; } }
  return out;
};
// Rules library (Inspo › Rules): a wide pool of looks from your closet, plus looks built around each all-over pattern
// (pattern pairs score lower, so they'd hardly show up otherwise). Then every rule a look follows, as its reason lines.
export const lookPool = items => { const out = new Map(); for (const o of collect(items, { rand: seeded() }, VISIBLE(), 60)) out.set(o.key, o);
  for (const p of items.filter(p => PRINTABLE.includes(p.cat) && patternOf(p) === 'allover')) for (const o of collect(items, { anchor: p, rand: seeded() }, VISIBLE(), 12)) out.set(o.key, o);
  return [...out.values()]; };
export const lookRules = o => [o.note, ...proportion(o.items).list.map(n => n[1]), ...style(o.items).map(n => n[1])].filter(Boolean);
// The highest-scoring outfits you can make from these pieces (Favorites › Best). Same score as Build's match ring, kept varied
// so one great pair of pants can't fill the whole list. Fixed seed: the list only changes when your pieces do.
// Combos library (Inspo › Combos): the combo book, and looks that wear one combo exactly: each of its colors on its own piece,
// every other piece black, white or grey (or an accessory). One-color combos: top, bottoms and layer all in that color.
export const comboBook = () => BOOK;
export function comboLooks(items, text, n = 6) {
  const c = BOOK.find(b => b.text === text); if (!c) return [];
  const want = new Set(c.slots.flat()), body = ps => ps.filter(p => CLOTHES.includes(p.cat) && p.cat !== 'Shoes').map(p => colorName(p.color));
  const pool = items.filter(p => p.cat === 'Accessories' || want.has(colorName(p.color)) || ACHRO.includes(colorName(p.color)));
  const wears = o => (c.slots.length === 1 ? body(o.items).length >= 2 && body(o.items).every(x => c.slots[0].includes(x)) : fits(c.slots, names(o.items)))
    && o.items.filter(p => CLOTHES.includes(p.cat) && !ACHRO.includes(colorName(p.color))).every(p => want.has(colorName(p.color)));
  return varied(collect(pool, { rand: seeded() }, VISIBLE(), 40).filter(wears), n, { Tops: 2, Layers: 2, Bottoms: 2, Shoes: 3, Accessories: 3 }, pool).sort((a, b) => b.score - a.score);
}
// one pattern-on-pattern look at most; v6.05: and one look per outer piece + pants (two "black jacket + beige chinos" read as the same look)
export const topLooks = (items, n = 20) => { let pp = 0; const seen = new Set(), sig = o => ['Layers', 'Bottoms'].map(c => (o.items.find(p => p.cat === c) ?? o.items.find(p => p.cat === 'Tops'))?.id).join();
  return varied(collect(items, { rand: seeded() }, VISIBLE(), 40), n + 10, { Tops: 2, Layers: 3, Bottoms: 3, Shoes: 4, Accessories: 4 }, items)
  .sort((a, b) => b.score - a.score).filter(o => (patterns(o.items).length < 2 || !pp++) && !seen.has(sig(o)) && seen.add(sig(o))).slice(0, n)
  // v6.58: shown with the same number as Build (the list was picked with a little luck and "suggest more" mixed in)
  .map(o => ({ ...o, ...bestMode(o.items) })).sort((a, b) => b.score - a.score); };
// Builder's "see outfit possibilities": complete looks that keep every piece you've already picked.
export const possibilities = (items, picked, n = 6, c = {}) => looksFor(items, picked, { ...c, n }).looks;

// ---------- warmth (v5.73) ----------
// How warm a piece is: tank 0.5, tee 1, shirt or polo 1.5, flannel 2, hoodie or knit 2.5, jacket 3, coat 5. Tops and layers add up.
// vests first: a puffer vest keeps the core warm but not the arms, so it's a jacket's warmth, not a coat's
const WARM = [[/sweater vest|knit vest/i, 2], [/\bvest\b|gilet/i, 3], [/puffer|parka|down jacket|overcoat|\b(?:pea)?coat\b|shearling|sherpa/i, 5], [/polo|tank/i, null], [/jacket|bomber|blazer|windbreaker|anorak|trench|leather|\bvest\b/i, 3],
  [/hoodie|sweater|knit|fleece|sweatshirt|crewneck|cardigan|quarter zip|zip-up|turtle ?neck|mock ?neck/i, 2.5], [/(wool|quilted|lined).*(overshirt|shacket)/i, 2.5], [/flannel|overshirt|shacket/i, 2], [/button|oxford|long ?sleeve|denim shirt|chambray/i, 1.5]];
export const warmth = p => { if (p.warmth != null) return p.warmth; if (p.cat !== 'Tops' && p.cat !== 'Layers') return 0;
  const k = `${/wool|fleece|sherpa|corduroy/i.test(`${p.material ?? ''} ${p.name ?? ''}`) ? 'wool ' : ''}${p.kind ?? ''} ${p.name ?? ''}`, hit = WARM.find(([re]) => re.test(k)); return hit ? hit[1] ?? (/tank/i.test(k) ? 0.5 : 1.5) : p.cat === 'Layers' ? 3 : 1; };
export const lookWarmth = ps => ps.reduce((t, p) => t + warmth(p), 0);
// What a feels-like temperature asks for: [least, most] warmth. 5°: tee + hoodie + jacket or tee + coat. 25°: a tee, maybe a shirt open over it.
export const warmthFor = t => t == null ? [0, Infinity] : [t >= 18 ? 0 : t >= 12 ? 2.5 : t >= 5 ? 3.5 : t >= 0 ? 5.5 : 6.5, t >= 27 ? 1.5 : t >= 24 ? 2.5 : t >= 18 ? 4.5 : t >= 12 ? 6.5 : Infinity];
// v6.60: real heat (27° and up): shorts first, boots and heavy pants last
const heat = ps => ps.reduce((x, p) => { const k = `${p.kind ?? ''} ${p.name ?? ''} ${p.material ?? ''}`; return x + (p.cat === 'Bottoms' ? /\bshorts\b|\bjorts\b/i.test(k) ? 1.2 : /leather|wool|corduroy|sweat|flannel/i.test(k) ? -0.8 : 0 : p.cat === 'Shoes' && /\bboots?\b|timb/i.test(k) ? -0.6 : 0); }, 0);

// What the weather rules out. t = feels-like °C, null = unknown (nothing ruled out). rain: no suede.
// season: 'cold' (Nov-Mar) keeps shorts, tanks and sandals out unless it's really hot today; 'warm' (May-Sep) keeps heavy coats out unless it's really cold.
export function forWeather(items, t, rain = false, season = null) {
  if (rain) items = items.filter(p => p.material !== 'suede' && !/suede/i.test(p.name ?? ''));
  const k = p => `${p.kind ?? ''} ${p.name ?? ''}`;
  if (season === 'cold' && !(t >= 24)) items = items.filter(p => !/\bshorts\b|\bjorts\b|tank|sandal|slipper|flip/i.test(k(p)));
  if (season === 'warm' && !(t != null && t < 12)) items = items.filter(p => !/\bcoat\b|overcoat|puffer|parka|down jacket/i.test(k(p)));
  if (t == null) return items;
  if (t >= 24) return items.filter(p => warmth(p) <= (t >= 27 ? 1.5 : 2) && !/beanie/i.test(k(p))); // by warmth, not by name (v5.73): a knit polo and work boots are fine on a hot day
  if (t < 12) return items.filter(p => !/\bshorts\b|\bjorts\b|tank|sandal|slipper|flip/i.test(k(p)));
  return items.filter(p => !/puffer|parka/i.test(k(p)));
}
// Pieces that suit rain: a hood or shell up top, boots below. Rainy days lean toward looks that have them.
export const rainy = p => /hood|\brain|\bshell\b(?! ?toe)|parka|windbreaker|anorak|puffer|trench/i.test(`${p.kind ?? ''} ${p.name ?? ''}`) || p.cat === 'Shoes' && /boot/i.test(`${p.kind ?? ''} ${p.name ?? ''}`);
// Today: n varied outfits from every style, a little random so each visit (or Shuffle) is different. Cold days want a layer.
// Occasions: how dressed up (0-2) and which vibe fits. A look scores by how close it lands.
export const OCCASIONS = { work: { label: 'Work', dress: 2 }, date: { label: 'Date', dress: 1.5 }, club: { label: 'Club', dress: 1, vibe: 'streetwear' }, errands: { label: 'Errands', dress: 0.8 }, gym: { label: 'Gym', dress: 0, vibe: 'athletic' }, event: { label: 'Event', dress: 2 },
  golf: { label: 'Golf', dress: 1.2, want: /golf/i }, game: { label: 'Game day', dress: 0.6, vibe: 'streetwear', want: /jersey/i } };
// level: how dressy that occasion is for you (Me › Settings: what Work means), else the default
export const occasionFit = (ps, occ, level = null) => { const o = OCCASIONS[occ]; if (!o) return 0; const cl = ps.filter(p => CLOTHES.includes(p.cat)), avg = cl.reduce((t, p) => t + dress(p), 0) / cl.length;
  return -Math.abs(avg - (level ?? o.dress)) * 1.5 + (o.vibe ? vibe(ps, o.vibe) * 0.3 : 0) + (o.want ? Math.min(1.6, ps.filter(p => o.want.test(`${p.kind ?? ''} ${p.name ?? ''}`)).length * 0.8) : 0); };
// v6.60: the gym and the golf course have real dress codes, and a small score push lost to your usual style (12 of 96 gym looks were gym clothes).
// So the pool is narrowed first, one kind of piece at a time; a kind you own nothing right for stays open.
const OCC_ONLY = {
  gym: { Tops: p => dress(p) < 2 && !/button|oxford|flannel|denim|henley|sweater/i.test(kn(p)), Bottoms: p => /sweat|jogger|track|\bshorts\b|legging|athletic|basketball/i.test(kn(p)) && !/jean|denim/i.test(kn(p)),
    Shoes: p => !/boot|loafer|derb|oxford|dress|slipper|slide|sandal|golf|clog/i.test(kn(p)) && (runShoe(p) || /sneaker|court/i.test(kn(p))), Layers: p => /hoodie|sweatshirt|track|windbreaker|fleece|(quarter|half)[ -]?zip/i.test(kn(p)), Accessories: p => isHat(p) },
  golf: { Tops: p => /polo|golf|mock ?neck/i.test(kn(p)), Bottoms: p => !/jean|denim|sweat|jogger|track|cargo|leather|camo|carpenter|\boveralls?\b/i.test(kn(p)),
    Shoes: [p => /golf/i.test(kn(p)), p => /sneaker|runner|running/i.test(kn(p))], Layers: p => /golf|(quarter|half)[ -]?zip|vest|sweater|windbreaker|cardigan/i.test(kn(p)), Accessories: p => isHat(p) || isBelt(p) } };
const dressCode = (items, occ, keep = null) => { const o = OCC_ONLY[occ]; if (!o) return items;
  return Object.entries(o).reduce((l, [cat, ts]) => { for (const f of [].concat(ts)) if (cat === 'Layers' || cat === 'Accessories' || l.some(p => p.cat === cat && f(p))) return l.filter(p => p.cat !== cat || f(p) || p.id === keep); return l; }, items); };
const likeness = (ps, like) => { if (!like?.length) return 0; const cn = p => colorName(p.color), lc = new Set(like.filter(p => p.cat !== 'Accessories').map(cn)), lk = new Set(like.map(p => p.kind));
  return Math.min(1.2, ps.filter(p => p.cat !== 'Accessories' && lc.has(cn(p))).length * 0.25 + ps.filter(p => lk.has(p.kind)).length * 0.15); };
// occDress: how dressy the occasion is for you. recent: keys of looks worn in the last 2 weeks (not again yet).
// Rain: white or canvas shoes and light pants lose a little. Warmth: looks too light for the cold drop out (when enough others are warm enough).
const wetBad = p => p.cat === 'Shoes' && (['white', 'cream'].includes(colorName(p.color)) || /canvas|converse|chuck|vans|suede/i.test(`${p.kind ?? ''} ${p.name ?? ''} ${p.material ?? ''}`)) ? 0.5
  : p.cat === 'Bottoms' && hexToHsl(p.color).l > 0.75 ? 0.4 : 0;
// Shirts that go open over a tee: denim, chambray, flannel, work shirts. A plain button-up isn't that kind of shirt (your note, 2026-11-18).
const overType = p => /denim|chambray|flannel|plaid|overshirt|shacket|work shirt|western|camp shirt|bowling|corduroy/i.test(`${p.kind ?? ''} ${p.name ?? ''} ${p.material ?? ''}`);
// v5.77: three on top only the ways you wear it. v5.84 (your notes, 2026-11-29): narrower, since your own looks almost never stack three,
// and when they do it's tee, flannel, jacket. So: a plain tee, then a flannel or overshirt, then a jacket or coat. No jersey or collared
// shirt as the base, no hoodie or knit in the middle (a denim jacket is fine there, v5.85) (a hoodie with a shirt over it), no track jacket, windbreaker or blazer on top,
// one color at most across the three. Two on top: no jersey or button-up under a flannel (two shirts, a jersey in a flannel).
const notBase = p => openShirt(p) || /polo|button|oxford|collar|turtle|mock ?neck|jersey/i.test(kn(p));
const midOk = (m, o) => shirtish(m) || denimJ(m) && !denimJ(o);
const NOT_OUTER = /blazer|track|windbreaker|anorak/i, outerOk = p => p.cat === 'Layers' && !shirtish(p) && level(p) >= 3 && !NOT_OUTER.test(kn(p));
const mayStack = (m, o) => says(m, 'middle') !== false && says(o, 'outside') !== false && (denimUnder(m, o) || (says(m, 'middle') || midOk(m, o)) && (says(o, 'outside') || outerOk(o)));
// v5.87: your own layering wins over the rules. stacks: what you saved or wore with 2+ on top (by type, inside out); noStacks: what you
// marked "layers wrong". A stack's signature is its types from the tee out: "t-shirt>flannel overshirt>jacket".
export const stackSig = ps => { const up = ps.filter(p => p.cat === 'Tops' || p.cat === 'Layers'); if (up.length < 2) return null;
  const { Tops: b, Layers: m, Outer: o } = bySlot(ps); return [b, m, o].filter(Boolean).map(p => (p.kind || p.cat).toLowerCase()).join('>'); };
export const stackOk = ps => { const sig = stackSig(ps); if (sig && TASTE.noStacks?.has(sig)) return false; if (sig && TASTE.stacks?.has(sig)) return true; return stackRule(ps); };
const stackRule = ps => { const up = ps.filter(p => p.cat === 'Tops' || p.cat === 'Layers'), base = up.find(p => p.cat === 'Tops');
  if (up.length === 2) { const l = up.find(p => p.cat === 'Layers');
    if (base && l && (says(base, 'under') === false || says(l, 'middle') === false && says(l, 'outside') === false)) return false;
    if (base && l && goesUnder(base, l)) return true; }
  if (up.length === 2) return !(base && /jersey/i.test(kn(base)) || base && openShirt(base)) || !up.some(p => p !== base && shirtish(p));
  if (up.length < 3) return true;
  const { Tops: b, Layers: m, Outer: o } = bySlot(ps);
  return up.length === 3 && !!(b && m && o) && (says(b, 'under') ?? !notBase(b)) && mayStack(m, o)
    && new Set(colored(up).map(p => colorName(p.color))).size <= 1; };
// v5.77 moods, more in v5.79. calm: one color at most, no all-over print. bold: a strong color, a print, or an opposite-colors look.
// tonal: one color family. cozy: something soft (knit, hoodie, fleece, sweats). sharp: dressier than usual. sporty: athletic pieces.
export const MOODS = { calm: 'calm', bold: 'stand out', tonal: 'tonal', cozy: 'cozy', sharp: 'sharp', sporty: 'sporty' };
const EARTH = ['olive', 'sage', 'beige', 'camel', 'brown', 'forest', 'khaki', 'tan', 'taupe', 'cream', 'navy', 'denim'];
const kn = p => `${p.kind ?? ''} ${p.name ?? ''}`;
const MOOD_TEST = {
  calm: (cl, o) => new Set(colored(cl).map(p => colorName(p.color))).size <= 1 && !patterns(cl).length,
  // earthy colors read calm even when they're colors; a loud print or two prints together stand out
  bold: (cl, o) => colored(cl).some(p => !EARTH.includes(colorName(p.color))) || patterns(cl).some(p => !quietPrint(p)) || patterns(cl).length >= 2 || ['complementary', 'triadic'].includes(o.mode),
  tonal: (cl, o) => { const hs = colored(cl).map(p => hexToHsl(p.color).h); return o.mode === 'analogous' || hs.length >= 2 && pairs(hs).every(([a, b]) => hueDist(a, b) <= 35); },
  cozy: cl => cl.some(p => /hoodie|sweater|knit|fleece|sherpa|sweatshirt|crewneck|cardigan|sweatpants|joggers|sweats/i.test(kn(p))),
  sharp: cl => cl.reduce((t, p) => t + dress(p), 0) / (cl.length || 1) >= 1.3,
  sporty: cl => cl.filter(p => [].concat(p.vibe ?? []).includes('athletic') || /track|jersey|running|trainer|athletic|gym/i.test(kn(p))).length >= 2,
};
const clothes = o => o.items.filter(p => p.cat !== 'Accessories');
const moodFit = (o, mood) => !MOOD_TEST[mood] ? 0 : MOOD_TEST[mood](clothes(o), o) ? 1.5 : -1.2;
// The mood a look reads as, for its card: the first that fits, most specific first. null = none in particular.
export const moodOf = o => ['sporty', 'sharp', 'tonal', 'bold', 'cozy', 'calm'].find(m => MOOD_TEST[m](clothes(o), o)) ?? null;
// v5.77: no piece of clothing on two cards in a row (the same jacket back to back). Best effort: a later card moves up.
const spread = d => { for (let k = 1; k < d.length; k++) { const near = o => o.items.some(p => p.cat !== 'Accessories' && d[k - 1].items.includes(p));
  if (!near(d[k])) continue; const j = d.findIndex((o, i) => i > k && !near(o)); if (j > 0) [d[k], d[j]] = [d[j], d[k]]; } return d; };
// ---------- v6.52: what goes with this (piece page, builder, Fill the rest) ----------
// Your collections as a check. homes: the collections that hold all of these pieces (null = none of them is in any, so they fit anywhere).
// one: true when the pieces fit inside one collection; null when you have no collections.
export const collSets = colls => { const sets = (colls ?? []).map(ids => new Set(ids)).filter(c => c.size), any = new Set(sets.flatMap(c => [...c]));
  const homes = ps => { const q = ps.filter(p => any.has(p.id)); return q.length ? sets.filter(c => q.every(p => c.has(p.id))) : null; };
  return { sets, any, homes, one: sets.length ? ps => homes(ps)?.length !== 0 : null }; };
// Sporty with dressy (track pants under a blazer): 34% of the piece page's looks did it, 14% of yours. Fine when you've put those two together.
export const dressClash = ps => !highLow(ps) && pairs(ps.filter(p => CLOTHES.includes(p.cat))).some(([a, b]) => Math.abs(dress(a) - dress(b)) >= 2 && !((TASTE.pair.get([a.id, b.id].sort().join('|')) ?? 0) >= 0.3));
// What every suggestion weighs besides the style score, so Today, the piece page and the builder agree.
// A small collection says more than a big one: 43 workwear pieces were picked to go together, 208 streetwear ones weren't.
export function nudges(ps, { t = null, rain = false, wind = false, occasion = null, occDress = null, coat = false, coll = null } = {}) {
  const [lo, hi] = warmthFor(t), w = lookWarmth(ps), homes = coll?.homes(ps);
  return occasionFit(ps, occasion, occDress) + (rain || wind ? Math.min(1, ps.filter(rainy).length * 0.5) : 0) - (rain ? ps.reduce((x, p) => x + wetBad(p), 0) : 0)
    + (w < lo ? -(lo - w) : w > hi ? -0.7 * (w - hi) : 0) + (coat && ps.some(p => warmth(p) >= 5) ? 0.6 : 0) + (t >= 27 ? (t >= 30 ? 3 : 2) * heat(ps) : 0)
    - (TASTE.rules && OCCASIONS[occasion]?.vibe !== 'streetwear' && ps.some(p => p.cat === 'Tops' && patternOf(p) === 'graphic') ? 0.5 : 0)
    - (dressClash(ps) ? 1.2 : 0) + (homes?.length ? Math.min(0.5, 20 / Math.min(...homes.map(c => c.size))) : 0);
}
// How alike two pieces are, 0 to 1: the job, the color, the fit, the print.
export const alike = (a, b) => a.id === b.id ? 1 : 0.45 * (roleOf(a) === roleOf(b)) + 0.35 * Math.max(0, 1 - dE(a.color, b.color) / 25) + 0.1 * ((a.fit ?? 1) === (b.fit ?? 1)) + 0.1 * (patternOf(a) === patternOf(b));
// Half your clothes are in no look yet, so they borrow from the closest piece that is: each look you saved or wore votes for candidates
// like the piece it used, more when the rest of it is like what you have on. On your own looks this took the top 5 from 43% right to 50%.
// SIM is kept between calls (the builder asks for every slot); an edited piece gets a new key
const SIM = new Map(), simKey = p => p.id + p.color + p.kind + p.name + p.fit + p.pattern;
function voter(looks) { const sim = (a, b) => { const k = simKey(a) + '|' + simKey(b); let v = SIM.get(k); if (v === undefined) { if (SIM.size > 2e5) SIM.clear(); SIM.set(k, v = alike(a, b) ** 4); } return v; };
  const by = looks.map(ps => ps.filter(p => CLOTHES.includes(p.cat)));
  return (rest, cands) => { const cat = cands[0]?.cat, on = rest.filter(p => CLOTHES.includes(p.cat)); if (!looks.length || !on.length || !CLOTHES.includes(cat)) return new Map();
    const near = by.map(o => { const q = o.find(p => p.cat === cat); return q && [q, (on.reduce((t, p) => t + Math.max(0, ...o.filter(x => x.cat === p.cat).map(x => sim(p, x))), 0) / on.length)]; }).filter(x => x && x[1] > 0.05);
    const v = cands.map(p => near.reduce((t, [q, w]) => t + w * sim(p, q), 0)), top = Math.max(...v, 1e-9); return new Map(cands.map((p, i) => [p, v[i] / top])); }; }
// Whole looks around the pieces you give it, best first, plus the best partners for each empty slot. No luck involved: the same pieces give
// the same list, until you shuffle (seed). It ranks partners for the piece first, builds out from the best ones, and picks the cap and chain last.
// c: n, t, rain, wind, season, occasion, occDress (as on Today) · colls: your collections · looks: saved and worn looks, as pieces ·
// skip: worn lately (tops and light layers rest) · rest: resting ids · layerShare: how often your looks have a layer · seed: 0 = the best list ·
// had: looks already shown (as pieces), so "more" adds new ones · only: just the partners
export function looksFor(items, fixed, c = {}) {
  const { n = 12, t = null, rain = false, season = null, skip = [], rest = [], looks = [], seed = 0, layerShare = null, alone = false, had = [], only = false } = c;
  const real = new Map([...items, ...fixed].map(p => [p.id, p])), rand = seeded(seed + 1), on = new Set(fixed.map(p => p.id)), opts = { noDress: !!OCCASIONS[c.occasion] };
  if (OCCASIONS[c.occasion]?.dress >= 1.5) items = items.map(p => p.rate < 0 ? { ...p, rate: 0 } : p);
  if (TASTE.rules && c.occasion === 'date') items = items.filter(p => !isHat(p));
  const pool = forWeather(items, t, rain, season).filter(p => !on.has(p.id) && !rest.includes(p.id) && !(skip.includes(p.id) && (p.cat === 'Tops' || p.cat === 'Layers' && warmth(p) < 3)));
  // pieces you picked that share no collection: that's your call, so the collection check steps aside
  const sets = collSets(c.colls), coll = sets.one?.(fixed) ? sets : null, ctx = { ...c, coll, coat: t != null && t < 5 && pool.some(p => warmth(p) >= 5) };
  const modes = VISIBLE(), vote = voter(looks), noise = seed ? () => rand() * 1.5 : () => 0;
  const judge = (ps, ms = modes) => { let b = null; for (const m of ms) { const r = scoreOutfit(ps, m, opts), s = r && r.score + pull(ps); if (r && (!b || s > b.score)) b = { score: s, note: r.note, warn: r.warn, mode: m }; } return b; };
  const inOne = ps => !coll || coll.one(ps);
  // no warmth yet: the layer may still come
  const early = ps => nudges(ps, { ...ctx, t: null, coat: false });
  const need = ['Tops', 'Bottoms', 'Layers', 'Shoes'].filter(s => !fixed.some(SLOTS[s])), short = {}, partners = {};
  for (const s of need) { const cands = pool.filter(p => (s === 'Tops' && alone ? isTopish(p) : SLOTS[s](p)) && inOne([...fixed, p])), v = vote(fixed, cands);
    const l = cands.map(p => { const ps = [...fixed, p], r = judge(ps); return r && stackOk(ps) && { p, s: r.score + early(ps) + 2 * (v.get(p) ?? 0) }; }).filter(Boolean).sort((a, b) => b.s - a.s);
    partners[s] = l.slice(0, 5).map(x => real.get(x.p.id));
    // the best 10, then the best of each kind not in there yet, so every look isn't jeans and a tee. Shuffle deals from further down.
    const k = seed ? l.map(x => ({ ...x, s: x.s + noise() })).sort((a, b) => b.s - a.s) : l, top = k.slice(0, 10), kinds = new Set(top.map(x => roleOf(x.p)));
    for (const x of k.slice(10)) if (top.length < 15 && !kinds.has(roleOf(x.p))) { kinds.add(roleOf(x.p)); top.push(x); }
    for (const x of k.slice(10)) if (top.length < 15 && !top.includes(x)) top.push(x);
    short[s] = top.map(x => x.p); }
  if (only) return { looks: [], partners };
  const cold = t != null && t < 12 && short.Layers?.length;
  let states = [{ ps: fixed, v: 0, s: 0 }];
  for (const s of need) { const next = [];
    for (const st of states) { const v = vote(st.ps, short[s]);
      for (const p of s === 'Layers' && !cold ? [null, ...short[s]] : short[s]) { if (p && st.ps.includes(p)) continue;
        const ps = p ? [...st.ps, p] : st.ps, r = inOne(ps) && stackOk(ps) && judge(ps); if (!r) continue;
        const vv = st.v + (p ? v.get(p) ?? 0 : 0.5); next.push({ ps, v: vv, r, s: r.score + vv + early(ps), p }); } }
    // a cold day can take three on top, only the way you wear it (a tee, a flannel, a jacket)
    if (s === 'Layers' && cold) for (const st of [...next].sort((a, b) => b.s - a.s).slice(0, 40)) { const l1 = st.p, base = st.ps.find(p => p.cat === 'Tops'); if (!base || !l1 || notBase(base)) continue;
      const l2 = pool.filter(p => p.cat === 'Layers' && p !== l1 && (mayStack(l1, p) || mayStack(p, l1))).slice(0, 12).map(p => { const ps = [...st.ps, p], r = inOne(ps) && stackOk(ps) && judge(ps); return r && { ps, v: st.v, r, s: r.score + st.v + early(ps), p: l1 }; }).filter(Boolean).sort((a, b) => b.s - a.s)[0];
      if (l2) next.push(l2); }
    // warmth counts once the layers are on. No piece holds more than a fifth of the places, so one great pair of pants can't crowd out the rest.
    if (s === 'Layers' || s === 'Shoes') for (const x of next) x.s += nudges(x.ps, ctx) - early(x.ps);
    const keep = s === need.at(-1) ? Math.max(120, n * 5) + had.length * 8 : 50 + had.length * 2, held = new Map(); next.sort((a, b) => b.s - a.s);
    const out = []; for (const x of next) { if (out.length >= keep) break; const m = x.ps.filter(p => !on.has(p.id)); if (m.some(p => (held.get(p) ?? 0) >= keep / 5)) continue; m.forEach(p => held.set(p, (held.get(p) ?? 0) + 1)); out.push(x); } states = out; }
  states = states.filter(x => complete(x.ps)); if (!states.length) return { looks: [], partners };
  if (!need.length) states = states.map(x => { const r = judge(x.ps); return r && { ...x, r, s: r.score }; }).filter(Boolean);
  // The first 3 are simply the best. After that, new kinds of looks and other styles get a turn. A piece costs more each time it comes back,
  // and stops at `cap` looks, so one warm coat or one pair of pants can't be in all of them.
  const core = ps => ps.filter(p => p.cat !== 'Accessories').map(p => p.id).sort().join(), shown = new Set(had.map(core)), times = new Map(); for (const ps of had) for (const p of ps) times.set(p.id, (times.get(p.id) ?? 0) + 1);
  if (need.length) states = states.filter(x => !shown.has(core(x.ps)));
  // every piece is already picked: the looks differ by cap and chain
  else states = Array.from({ length: n }, () => states[0]).filter(Boolean);
  for (const x of need.length ? states : []) x.s += noise() - 0.25 * x.ps.reduce((a, p) => a + (on.has(p.id) ? 0 : times.get(p.id) ?? 0), 0);
  const main = x => x.ps.filter(p => !on.has(p.id)), mix = x => main(x).map(p => roleOf(p)).sort().join(), has = x => x.ps.some(p => p.cat === 'Layers');
  const pp = x => patterns(x.ps).length >= 2, fixedPP = patterns(fixed).length >= 2, wantBare = !has({ ps: fixed }) && layerShare != null && !(t >= 18);
  const choose = (list, cap) => { const out = [], left = list.slice(), used = new Map(), mixes = new Map(), lanes = new Map(), uses = p => used.get(p.id) ?? 0; let prints2 = 0, bare = 0;
    while (out.length < n && left.length) { let bi = -1, bs = -Infinity;
      for (let i = 0; i < left.length; i++) { const x = left[i], m = main(x);
        if (pp(x) && !fixedPP && prints2 >= Math.ceil((out.length + 1) / 12) || m.some(p => uses(p) >= (p.rate < 0 ? 1 : cap))) continue;
        const near = out.some(o => m.filter(p => o.ps.includes(p)).length >= Math.min(2, m.length)) ? 1.5 : 0;
        const s = x.s - near - m.reduce((a, p) => a + 0.6 * uses(p), 0) - (out.length >= 3 ? 0.4 * (mixes.get(mix(x)) ?? 0) + 0.12 * (lanes.get(x.r.mode) ?? 0) : 0) - (wantBare && !has(x) && bare + 1 > (out.length + 1) * (1 - layerShare) + 0.5 ? 3 : 0);
        if (s > bs) { bs = s; bi = i; } }
      if (bi < 0) break;
      const [x] = left.splice(bi, 1); out.push(x); if (pp(x)) prints2++; if (!has(x)) bare++; mixes.set(mix(x), (mixes.get(mix(x)) ?? 0) + 1); lanes.set(x.r.mode, (lanes.get(x.r.mode) ?? 0) + 1); for (const p of main(x)) used.set(p.id, uses(p) + 1); }
    return out; };
  // warm enough first, stepping down (as Today does) until the list fills; then the cap loosens; no limits only when there's hardly anything
  const [lo] = warmthFor(t), warm = d => lo ? states.filter(x => lookWarmth(x.ps) >= lo - d) : states, cap = Math.max(2, Math.ceil(n / 4)); let out = [];
  for (const [d, k] of [...(lo ? [0, 0.5, 1.5, 2.5] : [0]).map(d => [d, cap]), [2.5, cap * 2], [99, Infinity]]) { if (out.length >= n || k === Infinity && out.length >= Math.min(6, n)) break; const o = choose(warm(d), k); if (o.length > out.length) out = o; }
  // the cap and the chain go on last: whatever lifts this look most, resting the ones already used. A second one goes on about half the looks, as in yours.
  const acc = pool.filter(p => p.cat === 'Accessories'), worn = new Map(), wore = p => worn.get(p.id) ?? 0;
  const looksOut = out.map((x, i) => { let ps = x.ps, r = x.r;
    if (TASTE.rules) { const f = finishWith(ps, acc, worn, q => judge(q, [r.mode]) ?? judge(q), i % 4 === 3, inOne); if (f) ({ ps, r } = f); }
    for (const f of TASTE.rules ? (i % 2 ? [] : [isHat]) : [isHat, ...(i % 2 ? [] : [SLOTS.Accessory])]) { if (ps.some(f)) continue;
      const b = acc.filter(p => f(p) && inOne([...ps, p]) && !(p.rate < 0 && wore(p))).map(p => { const q = judge([...ps, p], [r.mode]); return q && { p, q, s: q.score - 0.35 * wore(p) }; }).filter(Boolean).sort((a, b) => b.s - a.s)[0];
      if (b && b.q.score > r.score - 0.01) { ps = [...ps, b.p]; r = b.q; worn.set(b.p.id, wore(b.p) + 1); } }
    return { key: ps.map(p => p.id).sort().join(), items: ps.map(p => real.get(p.id)), mode: r.mode, note: r.note, warn: r.warn, score: r.score }; });
  return { looks: looksOut.filter((o, i, a) => a.findIndex(x => x.key === o.key) === i), partners };
}
// One question worth asking about a piece: how dressy it is, or what it's made of, only when the answer would change what goes with it
// (2 or more of its top 5 partners in some slot). null = nothing to ask.
export function askAbout(items, it, c = {}) {
  if (!CLOTHES.includes(it.cat)) return null;
  const top = p => looksFor(items.filter(x => x.id !== it.id), [p], { ...c, only: true }).partners, base = top(it);
  const moves = x => { const now = top({ ...it, ...x }); return Math.max(...Object.keys(base).map(s => base[s].filter(p => !now[s]?.includes(p)).length)); };
  if (it.dress == null && !it.askNo?.includes('dress') && !DRESS.some(([re]) => re.test(kn(it))) && [0, 1, 2].some(v => v !== dress(it) && moves({ dress: v }) >= 2)) return { field: 'dress' };
  const mats = !it.material && !isDenim(it) && !it.askNo?.includes('material') ? (matsForKind(kn(it)) ?? []).slice(0, 5) : [];
  return mats.length > 1 && mats.some(m => moves({ material: m }) >= 2) ? { field: 'material', options: mats } : null;
}
// A piece with few looks: the one basic you don't own that adds the most looks by itself. The 2 most used per slot get tried alone,
// since a coat that only works with shoes you don't have either is no help. { name, n: looks added } or null.
export function openUp(items, it, c = {}) {
  const ghosts = Object.entries(BASICS).filter(([, [cat]]) => cat !== it.cat && cat !== 'Accessories').flatMap(([type, [, , , colors]]) => colors.slice(0, 4).map(col => basicPiece(type, col))).filter(g => !items.some(i => sameJob(i, g) && tone(i) === tone(g)));
  const n = new Map(); for (const o of looksFor([...items, ...ghosts], [it], { ...c, n: 24 }).looks) for (const p of o.items) if (String(p.id).startsWith('buy:')) n.set(p, (n.get(p) ?? 0) + 1);
  const top = [...n].sort((a, b) => b[1] - a[1]), count = l => looksFor(l, [it], { ...c, n: 12 }).looks.length, now = count(items);
  const b = ['Tops', 'Bottoms', 'Layers', 'Shoes'].flatMap(cat => top.filter(([p]) => p.cat === cat).slice(0, 2)).map(([p]) => ({ name: p.name, n: count([...items, p]) - now })).sort((a, b) => b.n - a.n)[0];
  return b?.n > 0 ? b : null;
}

export function today(items, { t = null, rain = false, season = null, twoShirts = false, patternDay = null, occasion = null, occDress = null, n = 5, rand = Math.random, skip = [], recent = null, like = null, alone = false, wind = false, fresh = null, mood = null, favs = null, pin = null, colls = null, shown = null, style: only = null } = {}) {
  // style (v6.60): one style only (classic, streetwear...), still dressed for the weather, the mood and the day
  const modes = only ? [only] : VISIBLE(); if (only) favs = favs?.filter(ps => scoreOutfit(ps, only) != null);
  // wind: a windy day leans toward a layer and a shell. fresh: ids you haven't worn in weeks, nudged up so the whole closet gets used
  // skip: what you wore lately (the app sends 4 days). Tops and light layers rest; jackets, coats, pants and shoes can repeat.
  if (OCCASIONS[occasion]?.dress >= 1.5) items = items.map(p => p.rate < 0 ? { ...p, rate: 0 } : p); // dressing up: pieces saved for special occasions come back
  if (TASTE.rules && occasion === 'date') items = items.filter(p => !isHat(p) || p.id === pin?.id);
  const wx = dressCode(forWeather(items, t, rain, season), occasion, pin?.id).filter(p => !(skip.includes(p.id) && (p.cat === 'Tops' || p.cat === 'Layers' && warmth(p) < 3)));
  // shown (v5.84): tops and layers from the decks you shuffled past today sit out, while enough are left (a pinned piece never does)
  const unseen = shown?.size ? wx.filter(p => !(shown.has(p.id) && (p.cat === 'Tops' || p.cat === 'Layers') && p.id !== pin?.id)) : wx;
  const pool = unseen.filter(p => p.cat === 'Tops').length >= n && unseen.filter(p => p.cat === 'Layers').length >= Math.min(6, wx.filter(p => p.cat === 'Layers').length) ? unseen : wx, cold = t != null && t < 12 && pool.some(p => p.cat === 'Layers');
  const [lo, hi] = warmthFor(t), coat = t != null && t < 5 && pool.some(p => warmth(p) >= 5);
  // pin (v5.79): a piece you said you're wearing today; every card is built around it (if the weather allows it)
  const anchor = pin && pool.find(p => p.id === pin.id);
  // v6.53: pieces you've never worn come up first, and caps on about half the cards (they went from 74% to 32% of your pins)
  const lift = ps => Math.min(1.2, ps.filter(p => p.cat !== 'Accessories' && !p.wears).length * 0.4) - (ps.some(isHat) ? 0.6 : 0);
  // v6.60: on a hot day the pull has to be in the search itself: your saved looks are mostly fall and winter, so shorts never made the shortlist
  const hot = t >= 27, hotLift = ps => (TASTE.rules ? lift(ps) : 0) + (t >= 30 ? 3 : 2) * heat(ps);
  const gen = { ...(hot ? { lift: hotLift } : TASTE.rules ? { lift } : {}), stack3: true, rand, maxUse: 3, alone, noDress: !!OCCASIONS[occasion], layerOdds: cold ? 1 : wind && !(t >= 20) ? 0.85 : t != null && t >= 24 ? 0.15 : 0.5, layer2Odds: t == null ? 0 : t < 5 ? 0.6 : t < 12 ? 0.25 : 0 };
  const fine = o => (!cold || o.items.some(p => p.cat === 'Layers')) && !recent?.has(o.key) && stackOk(o.items) && (!anchor || o.items.includes(anchor));
  // v5.83 colls: your collections (lists of ids), when Today runs on all clothes. A collection is pieces you'd wear together, and decks
  // built across them mixed worlds (a blazer with camo cargos): only 34% of cards stayed inside one. Now every card comes from one of them,
  // searched one collection at a time (tries scaled to its size, so it costs about what one search of everything did). A piece in no
  // collection fits any. Too few looks inside them (a tiny closet, a pinned piece in none): the old search of everything.
  const coll = collSets(colls), { sets, any, one: inOne } = coll;
  // v6.59: the one mix that may cross collections: the tee or the trousers can come from another one, everything else stays together
  const mixOk = ps => !inOne || inOne(ps) || !!TASTE.rules && highLow(ps) && [graphicTee, dressPants].some(f => inOne(ps.filter(p => !f(p))));
  let list = [];
  if (inOne) { const seen = new Set(), loose = pool.filter(p => !any.has(p.id));
    for (const c of sets) { const sub = pool.filter(p => c.has(p.id) || !any.has(p.id) && p !== anchor);
      if (anchor && !c.has(anchor.id) && any.has(anchor.id) || sub.length - loose.length < 6) continue;
      for (const o of collect(sub, { ...gen, anchor, tries: Math.max(250, Math.round(800 * sub.length / pool.length)) }, modes, 6)) if (!seen.has(o.key) && fine(o)) { seen.add(o.key); list.push(o); } }
    if (list.length < n * 2) list = []; }
  if (!list.length) list = collect(pool, { ...gen, anchor }, modes, 60).filter(fine);
  // below 5° a coat is a nudge, not a must (v5.76): your one coat was in all 12 cards; tee + hoodie + jacket is warm enough too
  // v6.52: weather, occasion, dressiness and collection size are weighed the same way on the piece page and in the builder
  const weigh = ps => nudges(ps, { t, rain, wind, occasion, occDress, coat, coll });
  // shown (v5.84): clothes on the decks you shuffled past today. 69% of a shuffled deck was clothes you'd just seen, so Shuffle felt
  // like the same outfits again; each one seen costs a little now, so new pieces come up first.
  const seenPen = o => shown?.size ? Math.min(2.4, o.items.filter(p => p.cat !== 'Accessories' && shown.has(p.id)).length * 0.6) : 0;
  // pattern on pattern: about one day in three, one look that day. Picked before the deck (v5.86): cutting them after left 6 of 12 cards
  // in casual on cold days, where most flannel looks have a second print.
  let twoPrints = (patternDay ?? rand() < 0.35) ? 0 : 1; { const pp = o => patterns(o.items).length >= 2, keep = new Set(list.filter(pp).sort((a, b) => b.score - a.score).slice(0, twoPrints ? 0 : 1)); list = list.filter(o => !pp(o) || keep.has(o)); }
  const scored = list.map(o => ({ ...o, score: o.score + weigh(o.items) + likeness(o.items, like) + moodFit(o, mood) + (fresh ? Math.min(0.6, o.items.filter(p => fresh.has(p.id)).length * 0.3) : 0) + rand() * 0.5 - seenPen(o) }));
  // warm enough (v5.73): below 12° enough warmth stacked up. v5.86: the deck is built at the warmest level that fills it, stepping down toward
  // almost warm enough. Fewer stacks count since v5.84 (no hoodie under a jacket), and in casual at 2° the warm-enough looks were nearly all
  // one green puffer: it took 10 of 12 cards, or the deck stopped at 6. weigh() still ranks the warmer looks first inside a level.
  // a new top every card; pants, shoes, a layer, the same cap or chain at most twice each (a layer on at most 2: varied() lifts it when you own few)
  let res = [];
  // never more than 2.5 short of warm enough (a tee and hoodie at -5° is wrong even to fill a deck); no limit only when nothing else exists
  for (const d of lo ? [0, 0.5, 1.5, 2.5] : [Infinity]) { const l = scored.filter(o => lookWarmth(o.items) >= lo - d); if (!l.length) continue;
    const r = varied(l, n, { Tops: 1, Layers: 2, Bottoms: 2, Shoes: 2, Accessories: 2 }, pool); if (r.length > res.length) res = r; if (res.length >= n) break; }
  if (!res.length) res = varied(scored, n, { Tops: 1, Layers: 2, Bottoms: 2, Shoes: 2, Accessories: 2 }, pool);
  // Two shirts: now and then a button-up goes open over the tee (tee + denim shirt + jacket). Never on hot days, each shirt once.
  if (twoShirts && !(t >= 22)) { const used = new Set(); // only if you turned it on: at most one card per deck gets a button-up open over the tee
    for (const o of res) { if (used.size || rand() > 0.3 || o.items.some(openShirt) || o.items.filter(p => p.cat === 'Layers').length > 1 || !o.items.some(p => p.cat === 'Tops')) continue;
      const best = pool.filter(p => openShirt(p) && overType(p) && !used.has(p.id) && stackOk([...o.items, p])).map(p => ({ p, r: scoreOutfit([...o.items, p], o.mode) })).filter(x => x.r && x.r.score >= o.score - 1.5).sort((a, b) => b.r.score - a.r.score)[0];
      if (best) { used.add(best.p.id); Object.assign(o, { items: [...o.items, best.p], score: best.r.score, note: best.r.note, warn: best.r.warn }); o.key = o.items.map(p => p.id).sort().join(); } } }
  for (let k = res.length - 1; k >= 0; k--) if (patterns(res[k].items).length >= 2 && twoPrints++) res.splice(k, 1); // pattern on pattern: about one day in three, one look that day
  // v5.77: two cards riff on your favorites: the top half you saved (warm enough, nothing resting), new pants and shoes. Cards 2 and 6.
  // v5.91: proven looks first. Most people re-wear 15-25 outfits they trust, and Today was 10 new guesses and 2 riffs. Up to 3 saved looks
  // come back as they are when today allows them: every piece weather-fit and not resting, not worn in 2 weeks, warm enough, inside one
  // collection, the way you layer. v5.92: the first card is always a new idea (the user wants a fresh pick up top), so saved looks land at cards 3, 7 and 11.
  const proven = [];
  if (!anchor && favs?.length && res.length >= 6) { const ok = new Set(pool.map(p => p.id)), taken = new Set();
    const cand = favs.filter(ps => complete(ps) && ps.every(p => ok.has(p.id)) && !recent?.has(ps.map(p => p.id).sort().join()) && stackOk(ps) && lookWarmth(ps) >= lo - 1.5 && lookWarmth(ps) <= hi + 1 && mixOk(ps) && taste(ps) != null)
      .map(ps => ({ ps, s: (scoreOutfit(ps, bestMode(ps)?.mode ?? 'classic')?.score ?? 2) + weigh(ps) + moodFit({ items: ps }, mood) + rand() * 1.2 })).sort((a, b) => b.s - a.s);
    for (const c of cand) { if (proven.length === 3) break; const top = c.ps.find(p => p.cat === 'Tops'); if (taken.has(top?.id)) continue; taken.add(top?.id); proven.push(c.ps); } }
  if (!anchor && favs?.length && res.length >= 4) { const ok = new Set(pool.map(p => p.id)), upper = ps => ps.filter(p => p.cat === 'Tops' || p.cat === 'Layers'), seen = new Set(res.map(o => o.key)), done = [];
    const cand = favs.map(ps => [rand(), ps]).sort((a, b) => a[0] - b[0]).map(x => x[1]).filter(ps => upper(ps).length && new Set(upper(ps).map(slotOf)).size === upper(ps).length && upper(ps).every(p => ok.has(p.id)) && lookWarmth(upper(ps)) >= lo && lookWarmth(upper(ps)) <= hi + 1 && stackOk(ps));
    for (const ps of cand) { if (done.length === 2) break; const keep = upper(ps), sig = keep.map(p => p.id).sort().join(); if (done.some(d => d.sig === sig) || proven.some(pv => keep.some(p => pv.includes(p)))) continue;
      const fav = ps.map(p => p.id).sort().join(), r = collect(pool, { fixed: keep, rand, tries: 250 }, modes, 2).filter(o => o.key !== fav && !seen.has(o.key) && !recent?.has(o.key) && (!inOne || inOne(o.items))).sort((a, b) => b.score - a.score)[0];
      if (r) { seen.add(r.key); done.push({ sig, o: { ...r, anchor: null, note: 'A favorite of yours with new pants and shoes' } }); } }
    // the card that already wears that top steps aside (a new top every card)
    done.forEach((d, i) => { const k = res.findIndex(o => o.items.some(p => p.cat === 'Tops' && d.o.items.includes(p))); if (k >= 0) res.splice(k, 1); res.splice(Math.min(res.length, i ? 5 : 1), 0, d.o); }); res.length = Math.min(res.length, n); }
  // v6.59: one or two graphic tees with trousers in a full deck, only good ones (75 or more). A card that already has that tee steps aside,
  // else the last card does. The first card and your saved looks stay.
  if (TASTE.rules && !anchor && !occasion && n >= 10 && res.length >= 6) {
    const want = (rand() < 0.5 ? 2 : 1) - [...res.map(o => o.items), ...proven].filter(highLow).length, tops = new Set([res[0].items, ...proven].flat()), used = new Set();
    const sub = want > 0 ? pool.filter(p => p.cat === 'Tops' ? graphicTee(p) && !tops.has(p) : p.cat === 'Bottoms' ? dressPants(p) : true) : [];
    const cand = !complete(sub) ? [] : collect(sub, { ...gen, tries: 500 }, modes, 40).filter(o => fine(o) && highLow(o.items) && mixOk(o.items) && patterns(o.items).length < 2 && lookWarmth(o.items) >= lo - 0.5 && matchPct(bestMode(o.items)?.score ?? -9) >= 75)
      .map(o => ({ ...o, score: o.score + weigh(o.items) + (fresh ? Math.min(0.6, o.items.filter(p => fresh.has(p.id)).length * 0.3) : 0) + rand() - seenPen(o) })).sort((a, b) => b.score - a.score);
    let k = 0; for (const o of cand) { if (k >= want) break; const mine = o.items.filter(p => p.cat === 'Tops' || p.cat === 'Bottoms'); if (mine.some(p => used.has(p))) continue; mine.forEach(p => used.add(p));
      const at = res.findIndex(r => r.items.some(p => p.cat === 'Tops' && mine.includes(p))); if (at > 0) res.splice(at, 1); res.splice(Math.min(res.length, k++ ? 7 : 3), 0, o); }
    res.length = Math.min(res.length, n); }
  // v6.53: a silver chain and the matching belt on most looks (3 in 4 get the chain)
  const finish = !TASTE.rules ? () => {} : (() => { const used = new Map(), acc = pool.filter(p => p.cat === 'Accessories'), keys = new Set(res.map(o => o.key));
    return (o, i) => { const f = finishWith(o.items, acc, used, ps => scoreOutfit(ps, o.mode, { noDress: gen.noDress }) ?? bestMode(ps), i % 4 === 3, ps => !inOne || !inOne(o.items) || inOne(ps)), key = f?.ps.map(p => p.id).sort().join();
      if (!f || keys.has(key) || recent?.has(key)) return; keys.add(key); Object.assign(o, { items: f.ps, key, score: f.r.score, note: o.note?.startsWith('A favorite') ? o.note : f.r.note, warn: f.r.warn, mode: f.r.mode ?? o.mode }); }; })();
  if (occasion !== 'gym') res.forEach(finish);
  // the proven looks: any card wearing the same top steps aside (a new top every card), then they go in at cards 3, 7 and 11
  proven.forEach((ps, i) => { const key = ps.map(p => p.id).sort().join(), top = ps.find(p => p.cat === 'Tops');
    for (let k = res.length - 1; k >= 0; k--) if (res[k].key === key || top && res[k].items.includes(top)) res.splice(k, 1);
    const m = bestMode(ps)?.mode ?? 'classic', r = scoreOutfit(ps, m);
    res.splice(Math.min(res.length, [2, 6, 10][i]), 0, { key, items: ps, mode: m, score: r?.score ?? 0, note: 'A look you saved, ready for today', proven: true }); });
  res.length = Math.min(res.length, n);
  // v6.60: the cards added above count too: a layer, pants or shoes on 2 cards at most (more only when you own few). A plain card gives way to the next best look.
  { const cats = ['Layers', 'Bottoms', 'Shoes'], cap = Object.fromEntries(cats.map(c => [c, Math.max(2, Math.ceil(n / (pool.filter(p => p.cat === c).length || 1)))])), parts = o => o.items.filter(p => cats.includes(p.cat) && p !== anchor);
    const least = Math.min(lo, ...res.map(o => lookWarmth(o.items))), next = scored.slice().sort((a, b) => b.score - a.score), uses = p => res.filter(o => o.items.includes(p)).length;
    for (let k = res.length - 1; k > 0; k--) { const o = res[k]; if (o.proven || o.note?.startsWith('A favorite') || highLow(o.items) || !parts(o).some(p => uses(p) > cap[p.cat])) continue;
      const rest = res.filter(x => x !== o), n2 = p => rest.filter(x => x.items.includes(p)).length;
      const x = next.find(x => x.score > o.score - 2.5 && lookWarmth(x.items) >= least && !rest.some(r => r.key === x.key || r.items.some(p => p.cat === 'Tops' && p !== anchor && x.items.includes(p))) && patterns(x.items).length < 2 && parts(x).every(p => n2(p) < cap[p.cat] && !(p.rate < 0 && n2(p))));
      if (x) { res[k] = { ...x }; if (occasion !== 'gym') finish(res[k], k); } } }
  return spread(res);
}

// Why no style rule takes a look, and which piece to change: the one whose removal lets a rule pass. The builder shows this instead
// of a blanket "colors clash" (loafers in a streetwear look, a cap tagged athletic, two prints). { note, piece?, fix: 'swap' | 'tag' }
const many = p => /[^s]s$/i.test(p.name);
export function whyNot(ps) {
  const pr = proportion(ps); if (pr.veto) return { note: pr.note, fix: 'swap' };
  const ok = qs => VISIBLE().some(m => scoreOutfit(qs, m) != null);
  const order = [...ps].sort((a, b) => (isNeutral(a.color) - isNeutral(b.color)) || ((a.cat === 'Accessories') - (b.cat === 'Accessories')));
  for (const p of order) {
    if (!ok(ps.filter(q => q !== p))) continue;
    const v = [].concat(p.vibe ?? []), swap = (q, x) => ps.map(o => o === p ? { ...o, ...x } : o);
    if (v[0] === 'athletic' && ok(swap(p, { vibe: 'casual' }))) return { note: `${p.name} is tagged sporty, which rules out the dressier looks. Tagged wrong?`, piece: p, fix: 'tag' };
    if (prints(ps) > 1 && patternOf(p) === 'allover') return { note: `Two loud patterns compete. Swap the ${p.name.toLowerCase()} for something plain`, piece: p, fix: 'swap' };
    if (p.cat === 'Shoes' && !/sneaker|boot|trainer|dunk|jordan|running|runner|clog/i.test(`${p.name} ${p.kind}`)) return { note: `${p.name} work in classic looks, but not with these colors. Try sneakers or a neutral pair`, piece: p, fix: 'swap' };
    if (!isNeutral(p.color) && !isDenim(p)) { const n = p.name.toLowerCase(), c = colorName(p.color); return { note: `The ${n.includes(c) ? '' : `${c} `}${n} ${many(p) ? "don't" : "doesn't"} go with the other colors`, piece: p, fix: 'swap' }; }
    return { note: `${p.name} ${many(p) ? "are the piece that doesn't fit" : "is the piece that doesn't fit"}`, piece: p, fix: 'swap' };
  }
  return { note: 'Too many colors at once. Swap one for black, white, grey or denim', fix: 'swap' };
}

// The rule that would block one of your own looks if you hadn't worn it twice or marked it a hit (Stats: rules to soften). null = nothing blocks it.
export function blockedBy(ps) { const t = TASTE.trusted; TASTE.trusted = new Set();
  try { return complete(ps) && bestMode(ps)?.score == null ? whyNot(ps).note : null; } finally { TASTE.trusted = t; } }

// Every rule that scored a look, biggest first: the builder's "Why?". null = no style rule takes it.
export function explain(ps) {
  const b = bestMode(ps); if (b?.score == null) return null;
  const r = tally(ps, b.mode);
  return { mode: b.mode, total: b.score, rows: r.rows.filter(([, v]) => Math.abs(v) >= 0.05).sort((x, y) => y[1] - x[1]) };
}
// v6.58: how much calmer to go, from your dated "too busy" answers. Each one is worth half after 90 days. The old undated total starts fading on the day this shipped.
export const busyNow = (p = {}, now = Date.now()) => { const f = at => 0.5 ** (Math.max(0, now - at) / (90 * 864e5)), sum = (k, w) => (p.busyLog ?? []).reduce((t, b) => t + (b.k === k ? w * f(b.at) : 0), 0);
  return { busyBias: Math.min(1.5, (p.busyBias ?? 0) * f(Date.UTC(2026, 11, 25)) + sum('all', 0.4)), busyOn: Object.fromEntries(['colors', 'prints', 'layers', 'acc'].map(k => [k, sum(k, 0.5)])) }; };
// v6.58: the number you see, 5 to 99. Set on your own closet: a random look lands near 45, yours mostly 75 to 95.
// About half the points come from your own looks, so with none saved yet the bar starts lower and rises over your first 30.
export const matchPct = s => { const mid = 1.9 + 3.3 * Math.min(1, TASTE.looks.length / 30); return Math.max(5, Math.min(99, Math.round(100 / (1 + Math.exp(-((s ?? -9) - mid) / 1.55))))); };
export const scoreWord = pct => pct >= 90 ? 'one of your best' : pct >= 78 ? 'strong' : pct >= 60 ? 'works' : pct >= 40 ? 'okay' : 'a stretch';

// ---------- wardrobe gaps ----------
// Try a "ghost" piece for every category × color × fit and count the outfits it would unlock.
const GAP_KIND = { Tops: 'tee', Layers: 'jacket', Bottoms: 'pants', Shoes: 'sneakers', Accessories: 'cap' };
const GAP_FIT = { Tops: ['Fitted', '', 'Oversized'], Layers: ['Fitted', '', 'Oversized'], Bottoms: ['Slim', 'Straight', 'Wide'], Shoes: ['Sleek', '', 'Chunky'], Accessories: ['', '', ''] };
// Wearable palette — neutrals plus the muted "statement" colors people actually buy. No neon cyan pants.
// black, white, grey, navy, beige, camel, brown, olive, slate · burgundy, rust, forest, sage
const GAP_COLORS = ['#151515', '#f4f4f4', '#8c8c8c', '#1c2541', '#d8c3a0', '#b08a5a', '#4a3426', '#5b5f3a', '#4a5d78', '#6d2232', '#9a4a2a', '#2f4a36', '#889f6e'];
const GAP_MODES = ['classic', 'combos', 'street', 'formula', 'complementary', 'analogous']; // combos: buys that complete your style-note color combos

export const seeded = (seed = 1) => () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;

// How many outfits would this (not-yet-owned) piece make with the closet? rank: an outfit that works in 3 styles counts 3×.
export function tryPiece(items, piece, { tries = 150, rand = seeded(), top = 3 } = {}) {
  const ghost = { kind: GAP_KIND[piece.cat], vibe: 'casual', patterned: false, fit: 1, ...piece, ghost: true };
  const found = new Map(), partners = new Set(); let rank = 0;
  for (const mode of GAP_MODES) for (const o of generate([...items, ghost], mode, { anchor: ghost, n: 99, tries, rand })) {
    rank += 1 + o.score * 0.05;
    if (!found.has(o.key)) found.set(o.key, { ...o, mode });
    for (const p of o.items) if (!p.ghost && p.cat !== 'Accessories') partners.add(p.id);
  }
  return { ghost, rank, count: found.size, partners: partners.size, modes: [...new Set([...found.values()].map(o => o.mode))], examples: [...found.values()].sort((a, b) => b.score - a.score).slice(0, top * 3).map(o => ({ ...o, score: bestMode(o.items)?.score ?? o.score })).sort((a, b) => b.score - a.score).slice(0, top) }; // scored the way Build scores them
}

// ---------- which one should I buy? ----------
// What a piece is for, so "black dress pants" only counts your black trousers as the same thing, not your black jeans.
// v6.60: tops and jackets first, so a denim shirt isn't jeans, a short sleeve shirt isn't shorts and a sweater isn't sweats
const ROLES = [['jacket', /(track|denim|jean|trucker) ?jacket/i], ['knit', /sweater|cardigan/i], ['hoodie', /hoodie|sweatshirt|crewneck sweat|quarter zip|zip-up/i], ['button-up', /denim shirt|chambray|button/i], ['tee', /short ?sleeve/i],
  ['jeans', /jean|denim|jort/i], ['shorts', /\bshorts?\b(?! ?sleeve)/i], ['sweats', /sweat|jogger|track|lounge/i], ['cargo', /cargo|utility|parachute/i], ['chinos', /chino|khaki/i], ['trousers', /trouser|slack|dress pant|pleat|suit/i],
  ['button-up', /button|oxford|dress shirt|flannel|overshirt|shacket/i], ['polo', /polo/i], ['tee', /\btees?\b|t-?shirt|tank|long ?sleeve/i], ['hoodie', /hoodie|sweatshirt|crewneck|quarter zip|zip-up/i], ['knit', /sweater|knit|cardigan/i],
  ['coat', /coat|parka|puffer|trench/i], ['jacket', /jacket|bomber|blazer|vest|windbreaker|anorak/i],
  ['dress shoes', /loafer|derby|oxford|dress shoe|chelsea/i], ['boots', /boot|timb/i], ['sneakers', /sneaker|trainer|dunk|jordan|runner|shoe/i], ['hat', /cap|hat|beanie/i]];
const FAMILY = { chinos: 'trousers' }; // chinos and trousers do the same job: tan trousers count when you look at chinos
export const sameJob = (a, b) => a.cat === b.cat && (FAMILY[roleOf(a)] ?? roleOf(a)) === (FAMILY[roleOf(b)] ?? roleOf(b));
export const roleOf = p => (ROLES.find(([, re]) => re.test(p.kind ?? '')) ?? ROLES.find(([, re]) => re.test(p.name ?? '')))?.[0] ?? p.cat; // the type first: "Denim dress pants" are trousers
// Who a new piece has to get along with: bottoms and shoes are judged against your tops, tops and layers against your bottoms.
const PARTNER = { Bottoms: ['Tops', 'Shoes'], Shoes: ['Tops', 'Bottoms'], Tops: ['Bottoms', 'Shoes'], Layers: ['Bottoms', 'Shoes'], Accessories: ['Tops', 'Bottoms'] };
// A look scoring 3 barely passes, 6 is one you'd wear on repeat. Each partner counts 0 to 1 along that range, so
// close calls still separate (a fixed cutoff let every neutral tie in a big closet and none pass in a small one).
const soft = s => Math.max(0, Math.min(1, (s - 3) / 3));
// One candidate, judged straight (no random sampling, so black vs grey is a fair fight): for each of your partner pieces
// (each top, for pants), does any of your go-to fillers (most worn shoes, for pants) make a good look with it?
// fits: partners it makes a wearable look with (3.5+). value: the soft count, cut by owning the same thing already (one twin = 67%, two = 50%), nudged by your color season.
// month (1-12): off-season buys wait (v5.73). Warm-weather pieces from March, cold-weather ones from August, about 6 weeks before their season.
const offSeason = (p, m) => m != null && (/short|sandal|tank/i.test(p.kind ?? '') ? [10, 11, 12, 1, 2].includes(m) : /coat|puffer|parka|sweater|flannel|beanie/i.test(p.kind ?? '') ? [4, 5, 6, 7].includes(m) : false);
export function buyValue(items, cand, { good = [], avoid = [], worn = {}, myDress = null, month = null } = {}) {
  const ghost = { kind: GAP_KIND[cand.cat], vibe: 'casual', patterned: false, fit: 1, ...cand, ghost: true }, [pc, fc] = PARTNER[cand.cat];
  const live = items.filter(i => !i.stored && !i.dirty), partners = live.filter(i => i.cat === pc || pc === 'Tops' && i.cat === 'Layers' && !/jacket|coat|vest|blazer|parka|puffer/i.test(`${i.kind} ${i.name}`));
  const fillers = live.filter(i => i.cat === fc).sort((a, b) => (worn[b.id] ?? 0) - (worn[a.id] ?? 0) || isNeutral(b.color) - isNeutral(a.color)).slice(0, 6);
  // the slot the partner and filler leave open: a tee under a layer; shoes with a hat (v6.28: hats were scored with no shoes, so every color got 0)
  const go = c => live.filter(i => i.cat === c).sort((a, b) => (worn[b.id] ?? 0) - (worn[a.id] ?? 0) || isNeutral(b.color) - isNeutral(a.color)).slice(0, 3);
  const topUp = cand.cat === 'Layers' ? go('Tops') : cand.cat === 'Accessories' ? go('Shoes') : [null];
  // your top colors: the partner colors you wear most (by logged wears, then by how many you own)
  const heat = {}; for (const x of partners) { const n = colorName(x.color); heat[n] = (heat[n] ?? 0) + 1 + 3 * (worn[x.id] ?? 0); }
  const topColors = Object.entries(heat).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([n]) => n);
  const kin = items.filter(i => sameJob(i, cand)); // v6.60: stored clothes are still yours
  let fits = 0, sum = 0, q = 0, hot = 0, hotN = 0; const best = [], tops = [];
  for (const x of partners) { let top = -9, look = null;
    for (const f of fillers) for (const t of topUp) { const ps = [ghost, x, f, t].filter(Boolean), r = bestMode(ps, undefined, { why: false }); if (r?.score != null && r.score > top) { top = r.score; look = ps; } }
    q += soft(top); if (topColors.includes(colorName(x.color))) { hot += soft(top); hotN++; }
    tops.push(top);
    if (top >= 3.5) { fits++; sum += top; best.push({ items: look, score: top }); } }
  // Base first: a neutral is the safe buy. A color has to earn it by pairing really well with the colors you wear most.
  const base = isNeutral(cand.color), pairTop = hotN ? hot / hotN : 0, priority = base ? 1.2 : 0.5 + 0.7 * pairTop;
  const cname = tone(cand), role = roleOf(cand);
  const twins = items.filter(i => sameJob(i, cand) && tone(i) === cname && (cand.cut == null || fit(i) === cand.cut));
  const season = good.includes(cname) ? 1 : avoid.includes(cname) ? -1 : 0;
  // Owning none of a staple opens up a new kind of outfit (no cargos yet): a push. Owning some (tan trousers): a color far from them counts
  // more than a near shade (black over cream). And it has to match how dressy you actually dress (myDress: the average of your worn looks, 0 to 2).
  // shopping a cut: only pieces in that cut are near or far (your boxy white tees don't make a fitted one a repeat)
  const cutKin = cand.cut == null ? kin : kin.filter(i => fit(i) === cand.cut), near = cutKin.map(i => [i, colorDist(i.color, cand.color)]).sort((a, b) => a[1] - b[1])[0];
  const spread = near ? Math.max(0, Math.min(1, (near[1] - 120) / 220)) : 1, fresh = cutKin.length ? 0.75 + 0.5 * spread : 1.25; // colorDist: tan to beige 88, to cream 179, to olive 261, to black 425
  const fitsYou = myDress == null ? 1 : [1.1, 1, 0.8][Math.min(2, Math.round(Math.abs(dress(cand) - myDress)))];
  const later = offSeason(cand, month), value = Math.round(q * priority * fresh * fitsYou / (1 + 0.5 * twins.length) * (1 + 0.12 * season) * (later ? 0.4 : 1) * 10) / 10;
  return { ghost, base, pairTop, topColors, fits, tops, q, newKind: !kin.length, newCut: !!kin.length && !cutKin.length ? CUTS[cand.cat][cand.cut] : null, near: near && spread < 0.35 ? near[0] : null, far: near && spread >= 0.7 ? near[0] : null, fitsYou, later, kin, of: partners.length, avg: fits ? sum / fits : 0, partnerCat: pc, twins, season, cname, role, value, examples: best.sort((a, b) => b.score - a.score).slice(0, 3) };
}
// Rank a few candidates (or every sensible color for one type). Best first, each with a one-line reason.
export function compareBuys(items, cands, opts = {}) {
  return rankBuys(cands.map(c => buyValue(items, c, opts))); }
// v6.60: the ranking on its own, so a long list can be tested in parts (looks-worker.js basicsPart) and ranked together
export function rankBuys(out) {
  out.sort((a, b) => b.value - a.value || b.avg - a.avg);
  const top = out[0]?.value || 1; for (const r of out) r.score = Math.max(0, Math.round(100 * r.value / top)); // 100 = the winner, so the gaps are easy to read
  // "great with N": looks in the top 30% of everything tested here, between a 3.5 and a 5. A fixed 5 counted 1 of 8 in a small closet,
  // and "works with" (3.5) counted 31 of 31 for every color in a big one
  const all = out.flatMap(r => r.tops).sort((a, b) => a - b), bar = Math.max(3.5, Math.min(5, all[Math.floor(all.length * 0.7)] ?? 5));
  for (const r of out) { r.great = r.tops.filter(t => t >= bar).length; delete r.tops; }
  const many = (n, word) => `${n} ${word}${n > 1 && !/s$/.test(word) ? 's' : ''}`; // "3 grey tees", "2 brown trousers"
  // what you own comes first: it's what moves the score most
  const pc = r => r.partnerCat.toLowerCase();
  // what it adds first: a color (or cut) you don't have makes new outfits; a twin only repeats the looks you can already make
  for (const r of out) r.why = [r.twins.length ? `you have this: your ${r.twins.length > 1 ? many(r.twins.length, `${r.cname} ${roleOf(r.twins[0])}`) : `${r.cname} ${roleOf(r.twins[0])}`} already make${r.twins.length > 1 || /s$/.test(roleOf(r.twins[0])) ? '' : 's'} these looks` : r.newKind ? `you own no ${r.role} yet: ${many(r.great, 'new outfit')} with your ${pc(r)}` : r.newCut ? `you own no ${r.newCut} ${plural(r.role)} yet: ${many(r.great, 'new outfit')} with your ${pc(r)}` : r.near ? `${many(r.great, 'outfit')}, but close to your ${tone(r.near)} ${roleOf(r.near)} so they'd feel like repeats` : `${many(r.great, 'new outfit')} with your ${pc(r)}`,
    !r.twins.length && r.far ? `a change from your ${tone(r.far)} ${roleOf(r.far)}` : '', r.base ? 'a base color' : r.pairTop >= 0.6 ? `pairs really well with your ${r.topColors.slice(0, 2).join(' and ')}` : `weak with your ${r.topColors.slice(0, 2).join(' and ')}`,
    r.fitsYou > 1 ? 'matches how you dress' : r.fitsYou < 1 ? 'dressier or sportier than you usually wear' : '', r.season > 0 ? 'in your colors' : r.season < 0 ? 'outside your colors' : '', r.later ? 'better bought closer to its season' : ''].filter(Boolean).join(' · ');
  return out;
}
// ---------- wardrobe basics ----------
// The staples a wardrobe is built from, each only in the colors people actually buy it in. Buy suggestions come from this list alone:
// a sage cap or rust chunky sneakers can pass a color rule and still be a strange thing to own (2026-11-20).
// type: [category, kind, vibe, colors, best first]
export const BASICS = {
  jeans: ['Bottoms', 'jeans', 'casual', ['dark wash', 'mid wash', 'light wash', 'black', 'white']],
  'dress pants': ['Bottoms', 'trousers', 'formal', ['black', 'grey', 'navy', 'cream', 'camel', 'brown', 'olive', 'beige']],
  chinos: ['Bottoms', 'chinos', 'casual', ['beige', 'olive', 'navy', 'brown', 'cream']],
  'cargo pants': ['Bottoms', 'cargo pants', 'casual', ['olive', 'black', 'beige', 'brown']],
  sweatpants: ['Bottoms', 'sweatpants', 'casual', ['grey', 'black', 'navy']],
  shorts: ['Bottoms', 'shorts', 'casual', ['beige', 'navy', 'black', 'olive', 'denim']],
  tee: ['Tops', 't-shirt', 'casual', ['white', 'black', 'grey', 'navy', 'cream', 'olive', 'brown']],
  'long sleeve tee': ['Tops', 'long sleeve tee', 'casual', ['white', 'black', 'grey', 'cream']],
  'button-up': ['Tops', 'button-up shirt', 'casual', ['white', 'light blue', 'denim', 'black']],
  polo: ['Tops', 'polo shirt', 'casual', ['navy', 'white', 'black', 'cream']],
  hoodie: ['Layers', 'hoodie', 'casual', ['grey', 'black', 'navy', 'cream', 'brown']],
  sweater: ['Layers', 'sweater', 'casual', ['navy', 'cream', 'grey', 'camel', 'brown', 'forest']],
  flannel: ['Layers', 'flannel overshirt', 'casual', ['burgundy', 'forest', 'brown', 'navy']],
  jacket: ['Layers', 'jacket', 'casual', ['black', 'brown', 'olive', 'denim', 'camel', 'navy']],
  coat: ['Layers', 'coat', 'formal', ['camel', 'black', 'navy', 'grey']],
  sneakers: ['Shoes', 'sneakers', 'casual', ['white', 'black', 'grey', 'cream']],
  boots: ['Shoes', 'boots', 'casual', ['brown', 'black', 'camel']],
  loafers: ['Shoes', 'loafers', 'formal', ['black', 'brown']],
  cap: ['Accessories', 'baseball cap', 'casual', ['black', 'navy', 'white', 'brown']],
};
// Jeans come in washes, not colors (the WASH scale above): dark wash, not navy.
export const WASHES = { 'dark wash': '#2b3b57', 'mid wash': '#4d6a8c', 'light wash': '#9cbcd9' };
const TONES = ['white', 'light wash', 'mid wash', 'dark wash', 'raw denim', 'black'];
export const swatch = n => SWATCHES[n] ?? WASHES[n];
// v6.42: only blue denim gets a wash name. Grey, black or colored jeans keep their color (grey jeans read "mid wash").
const blueDenim = ({ h, s }) => s >= 0.15 && h >= 190 && h <= 250;
// A wash in the name ("Mid Wash Jeans") beats the photo: a shadowed photo reads a shade darker.
const namedWash = p => /\b(light|mid|dark) ?wash/i.exec(p.name ?? '')?.[1].toLowerCase();
export const tone = p => roleOf(p) === 'jeans' && blueDenim(hexToHsl(p.color)) ? (namedWash(p) ? `${namedWash(p)} wash` : TONES[WASH(hexToHsl(p.color))]) : isMetal(p) ? metalOf(p) : colorName(p.color);
const plural = w => /s$/.test(w) ? w : `${w}s`;
// The cut you're shopping for (Which one?): fit 0 / 1 / 2, null = any. Only tops, layers and pants have one worth choosing.
export const CUTS = { Tops: ['fitted', 'regular', 'oversized'], Layers: ['fitted', 'regular', 'oversized'], Bottoms: ['slim', 'straight', 'wide'] };
export const basicPiece = (type, cname, cut = null) => { const [cat, kind, vibe] = BASICS[type], c = CUTS[cat]?.[cut];
  return { id: `buy:${type}:${cname}${c ? `:${c}` : ''}`, cat, kind, vibe, fit: c ? cut : 1, cut: c ? cut : null, color: swatch(cname), name: `${cap(c ? `${c} ${cname}` : cname)} ${type}` }; };
// What to buy next: every basic you don't own yet (nothing in that color doing the same job), ranked like Which one?: base colors first.
export const nextBasics = (items, opts = {}) => compareBuys(items, basicCands(items, opts), opts);
export function basicCands(items, opts = {}) {
  const cands = [];
  for (const [type, [cat, , , colors]] of Object.entries(BASICS)) for (const c of colors) { const p = basicPiece(type, c);
    if ((opts.avoid ?? []).includes(c) || items.some(i => sameJob(i, p) && tone(i) === c)) continue; cands.push(p); }
  return cands;
}

// ponytail: sampled with a fixed seed (stable between renders), so counts are estimates. ~220 ghosts × 5 styles.
export function gaps(items) {
  const rand = seeded(), out = [];
  // Only suggest cuts you already wear in that category (all baggy pants → no slim pants). Nothing owned yet → any cut.
  const fitsFor = cat => { const own = [...new Set(items.filter(i => i.cat === cat).map(fit))]; return cat === 'Accessories' ? [1] : own.length ? own : [0, 1, 2]; };
  for (const cat of CATS) for (const color of GAP_COLORS) for (const f of fitsFor(cat)) {
    const cname = colorName(color);
    if (items.some(i => i.cat === cat && colorName(i.color) === cname)) continue; // you own one in that color (any cut): a black jacket is a black jacket
    const name = [GAP_FIT[cat][f], cname, GAP_KIND[cat]].filter(Boolean).join(' ');
    const r = tryPiece(items, { id: `ghost:${cat}:${color}:${f}`, cat, color, fit: f, name: name[0].toUpperCase() + name.slice(1) }, { rand });
    if (r.count) out.push(r);
  }
  return out.sort((a, b) => b.rank - a.rank);
}

// ---------- shop the look: your closest piece to one read off an inspo photo ----------
// Same slot, nearest color (a matching fit counts like a slightly closer color). null = you don't own anything close.
export function closestOwned(items, ghost, max = 70) {
  const slot = slotOf(ghost); if (!slot) return null;
  // Same color family only: a brown cap is not "your grey beanie" just because both are dull.
  const fam = c => colorName(c) === colorName(ghost.color) || sameHue(c, ghost.color) || (isNeutral(c) && isNeutral(ghost.color) && colorDist(c, ghost.color) < 25);
  return items.filter(SLOTS[slot]).filter(p => fam(p.color)).map(p => [p, colorDist(p.color, ghost.color) - (ghost.fit != null && p.fit === ghost.fit ? 10 : 0)])
    .filter(([, d]) => d < max).sort((a, b) => a[1] - b[1])[0]?.[0] ?? null;
}

// ---------- trip packing: `days` outfits from as few pieces as possible ----------
// Greedy: each day takes the fit that adds the fewest new pieces; a top worn again costs a bit, so tops rotate while pants and shoes repeat.
// v6.60 t: how cold it feels there. It packed a jacket on 2 of 30 looks at 2°, since every new piece costs; now each day is dressed for it first.
export function packTrip(items, days, { modes = ['classic', 'street', 'formula', 'analogous'], rand, t = null } = {}) {
  const cands = new Map();
  for (const m of modes) for (const o of generate(items, m, { n: 300, tries: 1500, rand, ...(t == null ? {} : { layerOdds: t < 12 ? 1 : t < 18 ? 0.7 : t >= 24 ? 0.1 : 0.4, stack3: true, layer2Odds: t < 5 ? 0.6 : t < 12 ? 0.25 : 0 }) })) if ((cands.get(o.key)?.score ?? -99) < o.score) cands.set(o.key, { ...o, mode: m });
  const [lo, hi] = warmthFor(t), all = [...cands.values()], okd = all.filter(o => stackOk(o.items) && lookWarmth(o.items) <= hi + 1);
  const left = t == null ? all : [0, 0.5, 1.5, 2.5, 99].map(d => okd.filter(o => lookWarmth(o.items) >= lo - d)).find(l => l.length >= Math.min(days, okd.length || 1)) ?? all, fits = [], have = new Set(), worn = new Map();
  const cost = o => o.items.reduce((t, p) => t + (have.has(p.id) ? 0 : 1) + (p.cat === 'Tops' ? (worn.get(p.id) ?? 0) * 0.8 : 0), 0) - o.score * 0.25;
  while (fits.length < days && left.length) {
    let bi = 0; for (let i = 1; i < left.length; i++) if (cost(left[i]) < cost(left[bi])) bi = i;
    const o = left.splice(bi, 1)[0]; fits.push(o);
    for (const p of o.items) { have.add(p.id); if (p.cat === 'Tops') worn.set(p.id, (worn.get(p.id) ?? 0) + 1); }
  }
  for (let i = 0; fits.length && fits.length < days; i++) fits.push(fits[i]); // more days than combos: wear them again
  return { fits, pieces: items.filter(p => have.has(p.id)) };
}

// ---------- Wada palettes (v6.47): Sanzo Wada's A Dictionary of Color Combinations ----------
// 159 colors in 348 palettes, each [name, hex, palette numbers, cmyk]. Data: github.com/mattdesl/dictionary-of-colour-combinations,
// checked against the scanned book (palettes 5, 6, 121, 242 and 342).
export const WADA = [["Hermosa Pink","#f9c1ce",[176,227,273],[0,30,6,0]],["Corinthian Pink","#f8b6ba",[27,43,87,97,128,169,174,206,246,254,264,342],[0,35,15,0]],["Cameo Pink","#e0b3b6",[101,105,116,120,165,231],[10,32,19,0]],["Fawn","#d1b0a7",[18,125,308],[18,31,30,0]],["Light Brown Drab","#b59392",[35,68,185,191,223,239,244,268,285,321],[8,30,20,25]],["Coral Red","#f58e84",[92,123,320,332],[0,55,40,0]],["Fresh Color","#f6917e",[240],[0,53,45,0]],["Grenadine Pink","#f48067",[6,21,112,166,193,201,230,300,315,341],[0,62,58,0]],["Eosine Pink","#f37f94",[34,59,90,108,134,153,197,242,248,276,287,314,327,336],[0,63,23,0]],["Spinel Red","#f27291",[14,147,165,184,195,224,277],[0,70,21,0]],["Old Rose","#d46d7a",[55,162,260,265],[15,70,40,0]],["Eugenia Red | A","#e2625e",[284],[7,76,60,0]],["Eugenia Red | B","#da525d",[17,77,252,262,270,280,282,325],[0,80,50,10]],["Raw Sienna","#bb7125",[3,13,33,70,86,130,131,182,243,247,252,255,268,269,279,293,298,319,327],[18,58,100,12]],["Vinaceous Tawny","#c56127",[40,85,244],[17,72,100,6]],["Jasper Red","#eb5324",[155,194,216,219],[2,83,100,0]],["Spectrum Red","#e31f26",[257,266,301,322],[5,100,100,0]],["Red Orange","#dd4027",[31,164,179,241,264],[9,90,100,0]],["Etruscan Red","#c55347",[25,47,97,137,152,185,275],[16,80,74,6]],["Burnt Sienna","#ae5224",[198,242,263,285,286,297,312,333,343],[22,76,100,15]],["Ochre Red","#ab544d",[199,283],[18,73,63,20]],["Scarlet","#cb2f43",[136,308,332],[10,95,72,7]],["Carmine","#cc1236",[39,117,122,154,225,232,307,313],[0,100,75,16]],["Indian Lake","#c53c69",[299,331],[12,89,35,9]],["Rosolanc Purple","#b73f74",[48,144,170,204,277,346],[30,90,33,0]],["Pomegranite Purple","#b71f57",[220,271],[23,100,50,6]],["Hydrangea Red","#a94151",[142],[38,90,70,0]],["Brick Red","#a84222",[37,108,246,322,328],[22,84,100,18]],["Carmine Red","#a62c37",[35,51,104,130,181,200,221,228,233,237,245,338],[25,95,80,16]],["Pompeian Red","#ab2439",[30,71,120,212,311,324],[18,97,74,19]],["Red","#a72144",[251,261],[30,100,70,10]],["Brown","#7c4226",[110,121,145,161],[35,74,90,35]],["Hay's Russet","#793327",[58,82,95,152,186,231,249,304,314,336,345],[37,85,87,35]],["Vandyke Red","#82241f",[16,133,147,316,335],[32,95,95,33]],["Pansy Purple","#7d133a",[157,273],[34,100,60,34]],["Pale Burnt Lake","#802626",[124,171,177,205,217,258,269,283],[25,90,80,40]],["Violet Red","#642d5e",[9],[75,100,50,5]],["Vistoris Lake","#6d4145",[63,91,165,226,290,337],[40,71,55,40]],["Sulpher Yellow","#f5ecc2",[52,72,80,104,132,135,151,208,246,254,270,294,296,310,315,320,321,326],[4,4,28,0]],["Pale Lemon Yellow","#ffefae",[3,31,60,76,99,109,111,169,185,195,203,228,241,261,272,281,290,292,336],[0,4,38,0]],["Naples Yellow","#fbe6a0",[14,115,166,193,303,325],[2,7,44,0]],["Ivory Buff","#ebd3a2",[11,50,94,102,126,178,184,190,209,214,235,243,262,266,301,343],[8,15,40,0]],["Seashell Pink","#fdd4bd",[45,84,88,113,150,176,194,276,334],[0,19,23,0]],["Light Pinkish Cinnamon","#fcc79b",[317],[0,25,40,0]],["Pinkish Cinnamon","#eeb480",[78,161,175,232,258,263,292,305,310],[5,32,53,0]],["Cinnamon Buff","#fdc57e",[23,127,137,180,210,234,246,323,344],[0,25,57,0]],["Cream Yellow","#fdbf68",[122,192,215,226,267,278,294,295,300,302,304,311,329,342],[0,28,68,0]],["Golden Yellow","#f3a257",[26,81,132,138,140,179,206,229,309,315],[2,42,74,0]],["Vinaceous Cinnamon","#eea78c",[203,205,213,256,260,279,299],[4,40,42,0]],["Ochraceous Salmon","#d8a37b",[32,71,121,186,217,220,223,238,296,339],[15,38,55,0]],["Isabella Color","#c5a56e",[4,12,241,292],[15,28,60,10]],["Maple","#c59f6b",[282],[5,26,56,20]],["Olive Buff","#c1c494",[83,175,200,330,348],[16,6,42,12]],["Ecru","#c2ae93",[167,249,275,279,292,302,317,327],[20,25,40,6]],["Yellow","#fff200",[22,62,68,154,240,251,295,313],[0,0,100,0]],["Lemon Yellow","#f8ed43",[45,123,138,158,168,173,189,210,253,259,289,298,306,317,333],[5,0,85,0]],["Apricot Yellow","#ffdd00",[107,129,163,198,213,247,265,284,305,319],[0,10,100,0]],["Pyrite Yellow","#cab356",[239,250,255,287],[23,25,80,0]],["Olive Ocher","#d6b43e",[66,148,149,156,157,249,278],[18,26,90,0]],["Yellow Ocher","#e2b540",[42,96,118,124,126,191,222,325],[12,28,88,0]],["Orange Yellow","#fcb315",[114,148,153,164,170,257,286,338],[0,33,100,0]],["Yellow Orange","#f99d1b",[2,53,89,151,171,209,222,235,267,288,297,312,319,335],[0,45,100,0]],["Apricot Orange","#f68c50",[211,253,309,328],[0,55,75,0]],["Orange","#f37420",[7,46,141,144,149,256,272],[0,68,100,0]],["Peach Red","#f15a30",[115,250,274,285,298,303,326,340],[0,80,90,0]],["English Red","#d96629",[1,131,190,308,339],[13,73,100,0]],["Cinnamon Rufous","#c27544",[8,10,103,158,172,204,206],[20,60,82,5]],["Orange Rufous","#c16b27",[91,102,222],[18,65,100,8]],["Sulphine Yellow","#c19f2c",[36,65,142,160,252],[24,32,100,4]],["Khaki","#bc892b",[129,146,159,236,248],[24,45,100,6]],["Citron Yellow","#b2b73e",[40,87,145,150,153,196,305,323],[35,17,95,0]],["Citrine","#b09f36",[59,93,132,133,262],[36,32,100,0]],["Buffy Citrine","#96874d",[100,177,233],[42,40,82,8]],["Dark Citrine","#8b835b",[10,41,274,304],[38,34,67,20]],["Light Grayish Olive","#848061",[107,184],[43,36,62,19]],["Krongbergs Green","#84875e",[29],[48,35,70,12]],["Olive","#837e31",[96,201,254,258,277,310,334],[48,38,100,15]],["Orange Citrine","#986f2d",[212,342],[28,48,92,24]],["Sudan Brown","#a36752",[207,214,273],[25,60,65,19]],["Olive Green","#6b7140",[66,243,270,297],[56,40,85,22]],["Light Brownish Olive","#806e4b",[199,318],[42,46,73,24]],["Deep Grayish Olive","#635a3a",[146,343],[50,48,78,37]],["Pale Raw Umber","#71502f",[26,73,160,234,296],[46,63,87,32]],["Sepia","#644b1e",[24,288],[48,60,100,40]],["Madder Brown","#762c19",[28,79,98,173,237,275,323],[36,88,100,38]],["Mars Brown Tobacco","#653514",[19],[39,76,100,47]],["Vandyke Brown","#4b3317",[110,113,118,182,192,328],[56,71,97,52]],["Turquoise Green","#b5decc",[36,74,147,163,173,202,223,230,263,272,285,293,300,305,317,346],[29,0,24,0]],["Glaucous Green","#b4cdc2",[7,150,171,207,239,260],[30,9,24,0]],["Dark Greenish Glaucous","#b7c2a9",[264,311],[30,15,36,0]],["Yellow Green","#afd472",[111,141,276,326,334],[35,0,72,0]],["Light Green Yellow","#c7d14f",[61,289,291,311,346],[26,5,85,0]],["Night Green","#87c540",[19,32,158,326],[52,0,100,0]],["Olive Yellow","#a6a159",[124,211,265,347],[40,30,80,0]],["Artemesia Green","#709390",[293,312],[57,28,39,8]],["Andover Green","#6d7e77",[244,346],[60,40,50,10]],["Rainette Green","#8fa071",[73,162,188,266,301],[42,20,62,10]],["Chromium Green","#719470",[105,200,219,283],[50,16,58,20]],["Pistachio Green","#648f7b",[127,137],[64,29,56,6]],["Sea Green","#00b49b",[17,21,58,86,133,250,260,284,291,340,347],[80,0,51,0]],["Benzol Green","#00978d",[15,54,92,122,155,247,266,267,281,304,306],[100,15,55,0]],["Light Porcelain Green","#00908a",[44,193,328],[86,22,50,3]],["Green","#489b6e",[198,216,293],[75,21,73,0]],["Dull Viridian Green","#009465",[136,256,306,316],[90,20,80,0]],["Oil Green","#819238",[245,299,320],[53,28,100,8]],["Diamine Green","#1a7444",[38,146,217,242,251,313],[87,32,91,18]],["Cossack Green","#437742",[5,135,262,270,278,294,319,341,348],[76,32,91,18]],["Lincoln Green","#555832",[70,121,203,210,280,290],[60,48,86,37]],["Blackish Olive","#42533e",[109,318,336],[56,32,63,55]],["Deep Slate Olive","#253122",[189,229,268,303,310,321,332,341,342,348],[76,60,80,62]],["Nile Blue","#bce4e5",[25,250,268,302,306,330,345],[25,0,10,0]],["Pale King's Blue","#a7d4e4",[16,49,72,75,167,196,213,234,287],[33,4,7,0]],["Light Glaucous Blue","#a5c8d1",[54,93,119,152,178,204,227,320,339,341],[35,10,14,0]],["Salvia Blue","#97acc8",[29,129,135,139,142,188,209,212,237,272,294,321,330],[41,25,10,0]],["Cobalt Green","#96d1aa",[156,188,201,202,230,271,281,282,290,291,308,333],[42,0,42,0]],["Calamine BLue","#78cdd0",[20,41,65,159,176,255,261,287,291,300],[50,0,20,0]],["Venice Green","#62c6bf",[78,128,138,189,283,345],[58,0,30,0]],["Cerulian Blue","#0093a5",[1,63,99,125,148,227,240,264],[84,26,32,0]],["Peacock Blue","#00939b",[131,286],[100,19,43,0]],["Green Blue","#099197",[12,74,79,178,208,252,259,271,330],[82,24,40,3]],["Olympic Blue","#5a82b3",[44,67,157,194,231,274,324],[69,44,10,0]],["Blue","#006eb8",[49,51,88,143,154,186,191,215,257,267,295,333],[95,54,0,0]],["Antwarp Blue","#007190",[85,106,114,140,163,172,208,244,258,281,299,302,334],[100,40,30,10]],["Helvetia Blue","#005b8d",[39,48,161,187,218,259,312,347],[100,62,19,10]],["Dark Medici Blue","#547076",[160,224,241,249],[70,45,45,15]],["Dusky Green","#004f46",[94,219,225,278,284,318,332,338],[100,30,64,50]],["Deep Lyons Blue","#1c4286",[22,38,101,126,179,199,236,247,314,344],[100,85,15,6]],["Violet Blue","#40456a",[75,83,89,98,125,233,286,289,297,309,339],[85,79,38,16]],["Vandar Poel's Blue","#064f6e",[5,77,151,167,168,309,343],[100,73,43,10]],["Dark Tyrian Blue","#12354e",[2,60,67,119,141,245,279],[90,66,36,50]],["Dull Violet Black","#1e0e3f",[95,106,145,265,277,289,295,331],[95,106,38,50]],["Deep Indigo","#051230",[6,28,139,155,182,211,232],[100,92,52,60]],["Deep Slate Green","#112f2c",[84,149,166,271,318,325],[80,50,60,70]],["Grayish Lavender - A","#b5b1d8",[8,15,159,177,218,248,307],[28,28,0,0]],["Grayish Lavender - B","#c0a9b3",[47,56,174,187,235,327,329,338],[25,33,20,0]],["Laelia Pink","#ca92a8",[20,254,280,337],[20,48,18,0]],["Lilac","#b984af",[143,162,282,347],[28,54,8,0]],["Eupatorium Purple","#bf5892",[215,315,322],[25,79,12,0]],["Light Mauve","#9a72aa",[23,80,128,134,180,274,331],[43,62,5,0]],["Aconite Violet","#a36aa5",[43,64,90,187,220,257,269,301,307,324,344],[39,68,5,0]],["Dull Blue Violet","#80719e",[9,100],[57,60,17,0]],["Dark Soft Violet","#66629c",[64,127,197],[70,68,13,0]],["Blue Violet","#6450a1",[116,175,196,322,345],[72,80,0,0]],["Purple Drab","#84565b",[236],[38,65,49,26]],["Deep Violet / Plumbeous","#70727c",[183,192,218],[61,52,43,7]],["Veronia Purple","#8c4c62",[13,24,168,183],[42,78,46,15]],["Dark Slate Purple","#704357",[225,248],[64,85,60,10]],["Taupe Brown","#7a4456",[57,123,174,224,275,280,288],[30,70,35,40]],["Violet Carmine","#713b4c",[337],[64,90,70,10]],["Violet","#4f4086",[42,56,130,156,164,181,205,214,226,316,331,335],[85,90,18,0]],["Red Violet","#59256a",[4,37,134,136,170,172,183,316],[76,100,25,15]],["Cotinga Purple","#501345",[61,181,238,253,307,329,348],[66,100,42,40]],["Dusky Madder Violet","#4e1d4c",[18,50,53,82,103,314],[75,100,46,30]],["White","#ffffff",[55],[0,0,0,0]],["Neutral Gray","#b6bfc1",[34,139,180,195,197,221,228,229,273,303,324,340],[29,18,20,0]],["Mineral Gray","#a2b0ad",[11,30],[33,18,25,7]],["Warm Gray","#a1a39a",[69,76,81,143,169,238,259,261],[37,28,36,3]],["Slate Color","#34454c",[27,33,57,140,202,243,245,251,253,263,296,329,335],[85,70,62,30]],["Black","#111314",[46,52,62,69,112,117,144,190,207,216,221,242,255,256,269,276,288,298,313,323,337,340,344],[20,10,15,100]]];
export const WADA_PALS = (() => { const m = {}; WADA.forEach(([, , ps], i) => ps.forEach(n => (m[n] ??= []).push(i))); return m; })();
export const WADA_NUMS = Object.keys(WADA_PALS).map(Number).sort((a, b) => a - b);
// Printed page in the book: palettes 1-240 sit two to a page, 241-348 one to a page.
export const wadaPage = n => n <= 120 ? 26 + Math.floor((n - 1) / 2) : n <= 240 ? 88 + Math.floor((n - 121) / 2) : 150 + n - 241;
export function toLab(hex) {
  const m = toLab.memo ??= new Map(); let v = m.get(hex); if (v) return v;
  const [r, g, b] = (/^#[0-9a-f]{6}$/i.test(hex ?? '') ? hex : '#808080').slice(1).match(/../g).map(x => parseInt(x, 16) / 255).map(c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const f = t => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
  const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047), y = f(0.2126 * r + 0.7152 * g + 0.0722 * b), z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
  m.set(hex, v = [116 * y - 16, 500 * (x - y), 200 * (y - z)]); return v;
}
// CIEDE2000: how different two colors look to the eye (2 = barely, 10 = clearly, 25+ = another color). Takes Lab arrays.
export function deltaE([L1, a1, b1], [L2, a2, b2]) {
  const rad = x => x * Math.PI / 180, P7 = 25 ** 7;
  const Cm = (Math.hypot(a1, b1) + Math.hypot(a2, b2)) / 2, G = 0.5 * (1 - Math.sqrt(Cm ** 7 / (Cm ** 7 + P7)));
  const A1 = a1 * (1 + G), A2 = a2 * (1 + G), C1 = Math.hypot(A1, b1), C2 = Math.hypot(A2, b2);
  const hue = (x, y) => { if (!x && !y) return 0; const t = Math.atan2(y, x) * 180 / Math.PI; return t < 0 ? t + 360 : t; };
  const h1 = hue(A1, b1), h2 = hue(A2, b2);
  let dh = 0, hm = h1 + h2;
  if (C1 * C2) { dh = h2 - h1; if (dh > 180) dh -= 360; else if (dh < -180) dh += 360; hm = Math.abs(h1 - h2) > 180 ? (h1 + h2 + (h1 + h2 < 360 ? 360 : -360)) / 2 : (h1 + h2) / 2; }
  const dL = L2 - L1, dC = C2 - C1, dH = 2 * Math.sqrt(C1 * C2) * Math.sin(rad(dh / 2)), Lm = (L1 + L2) / 2, Cp = (C1 + C2) / 2;
  const T = 1 - 0.17 * Math.cos(rad(hm - 30)) + 0.24 * Math.cos(rad(2 * hm)) + 0.32 * Math.cos(rad(3 * hm + 6)) - 0.2 * Math.cos(rad(4 * hm - 63));
  const SL = 1 + 0.015 * (Lm - 50) ** 2 / Math.sqrt(20 + (Lm - 50) ** 2), SC = 1 + 0.045 * Cp, SH = 1 + 0.015 * Cp * T;
  const RT = -2 * Math.sqrt(Cp ** 7 / (Cp ** 7 + P7)) * Math.sin(rad(60 * Math.exp(-(((hm - 275) / 25) ** 2))));
  return Math.sqrt((dL / SL) ** 2 + (dC / SC) ** 2 + (dH / SH) ** 2 + RT * (dC / SC) * (dH / SH));
}
export const dE = (h1, h2) => deltaE(toLab(h1), toLab(h2));
export const matchWord = d => d < 5 ? 'exact' : d < 10 ? 'close' : 'loose';
// The everyday clothing color a book color is closest to (Wada's Khaki is a camel, not the orange colorName's hue bands call it)
export const clothName = hex => { const m = clothName.memo ??= new Map(); if (!m.has(hex)) m.set(hex, Object.entries(SWATCHES).map(([n, h]) => [n, dE(hex, h)]).sort((a, b) => a[1] - b[1])[0][0]); return m.get(hex); };
export const wadaNear = hex => WADA.map((c, i) => ({ i, d: dE(hex, c[1]) })).sort((a, b) => a.d - b.d);
// The book colors that count as your color: within `thr`, minus the ones you turned off, plus the ones you turned on. Map of index → distance.
export const wadaSel = (a, thr = 12) => new Map(wadaNear(a.hex).filter(({ i, d }) => (d <= thr && !(a.off ?? []).includes(i)) || (a.on ?? []).includes(i)).map(({ i, d }) => [i, d]));
// White balance: per-channel gains that make the patch you tapped (something white or grey) neutral, keeping its brightness.
export const wbGains = rgb => { const m = (rgb[0] + rgb[1] + rgb[2]) / 3; return rgb.map(c => Math.min(2, Math.max(0.5, m / Math.max(c, 1)))); };
// The main colors of a photo (extractPalette output): biggest first, near-twins merged, at most n.
export function mainColors(pal, n = 4) { const out = []; for (const c of pal) if (out.length < n && out.every(o => dE(o, c.hex) >= 8)) out.push(c.hex); return out; }
export const pieceColors = p => [...new Set([p.color, p.color2, ...(p.accents ?? [])].filter(h => /^#[0-9a-f]{6}$/i.test(h ?? '')))].slice(0, 4);
// Camo patterns as their usual colors (approximate), so one tap loads the whole print.
export const CAMOS = { woodland: ['#5d5f3d', '#5a4632', '#a3865e', '#24231d'], desert: ['#c9b48a', '#9c7b55', '#6b5038'], 'tiger stripe': ['#4b5320', '#2b2a1e', '#7a6b45'], 'multi-terrain': ['#8a8058', '#5d5f3d', '#a58e6a', '#4a3e2f'], duck: ['#6e5a3e', '#8c7a58', '#3f3a2c', '#a69a7a'], urban: ['#3a3a3c', '#7d7b78', '#b9b7b3', '#1b1a19'] };
export const PAL_PRESETS = [['olive camo', '#5d5f3d'], ['coyote tan', '#a3865e'], ['woodland brown', '#5a4632'], ['army green', '#4b5320'], ['forest green', '#2f4a34'], ['khaki', '#c3b091'], ['denim', '#3e5c80'], ['navy', '#262e46'], ['black', '#1c1c1c'], ['charcoal', '#3b3b3d'], ['heather grey', '#9b9b9b'], ['off-white', '#efece4'], ['cream', '#e8dcc0'], ['brown leather', '#6b4329'], ['tan suede', '#b38b5d'], ['rust', '#a24f2a'], ['burgundy', '#6a2431'], ['mustard', '#c99a2e']];
export const ROLE_OF_CAT = { Tops: 'tee', Layers: 'jacket', Bottoms: 'pants', Shoes: 'shoes', Accessories: 'cap' };
export const CAT_OF_ROLE = { tee: 'Tops', jacket: 'Layers', flannel: 'Layers', pants: 'Bottoms', shoes: 'Shoes', cap: 'Accessories' };
// Where each palette color goes in a fit: your color keeps its own spot, pants and shoes take the darkest, the tee the lightest,
// layers and the cap the strongest color. Returns index → role.
export function wadaRoles(cols, main = cols[0], mainRole = 'jacket') {
  const out = { [main]: mainRole }, left = cols.filter(i => i !== main), L = i => toLab(WADA[i][1])[0], C = i => Math.hypot(...toLab(WADA[i][1]).slice(1));
  // two colors: the other one goes on the tee when it's the lighter one (no pale yellow pants), else on the pants
  if (left.length === 1) { const r = L(left[0]) > L(main) ? 'tee' : 'pants'; out[left[0]] = r === mainRole ? (r === 'tee' ? 'pants' : 'tee') : r; return out; }
  for (const role of ['pants', 'tee', 'jacket', 'flannel', 'cap', 'shoes'].filter(r => r !== mainRole)) {
    if (!left.length) break;
    left.sort(role === 'pants' || role === 'shoes' ? (a, b) => L(a) - L(b) : role === 'tee' ? (a, b) => L(b) - L(a) : (a, b) => C(b) - C(a));
    out[left.shift()] = role;
  }
  return out;
}
// How much of the fit each color takes, main color first (about 60 / 30 / 10).
export const PROPS = { 1: [100], 2: [65, 35], 3: [55, 30, 15], 4: [45, 25, 18, 12] };
// tonal: close in lightness and hue (all earth tones); contrast: a light/dark split or a pop color.
export function wadaTone(cols) {
  const ls = cols.map(i => toLab(WADA[i][1])), Ls = ls.map(l => l[0]);
  const hs = ls.filter(([, a, b]) => Math.hypot(a, b) > 12).map(([, a, b]) => (Math.atan2(b, a) * 180 / Math.PI + 360) % 360);
  const spread = Math.max(0, ...hs.flatMap(a => hs.map(b => hueDist(a, b))));
  return Math.max(...Ls) - Math.min(...Ls) < 40 && spread <= 70 ? 'tonal' : 'contrast';
}
export const seasonFit = (cols, season) => { if (!season) return null; const ns = cols.map(i => clothName(WADA[i][1])); return { good: ns.filter(n => season.good.includes(n)).length, bad: ns.filter(n => season.avoid.includes(n)).length }; };
// Your pieces that wear a palette color (main or second color within thr). With `wild`, true neutrals are wildcards:
// any black, grey, white or cream piece of about the same lightness fills a black, grey, white or cream swatch.
// (Not isNeutral: in this app olive, navy and brown count as neutrals, and a brown piece is no olive.)
const grey = hex => Math.hypot(...toLab(hex).slice(1)) < 10;
export function ownFor(hex, items, thr = 12, wild = true) {
  const neu = wild && grey(hex), L = toLab(hex)[0];
  return items.filter(p => !p.stored && CATS.includes(p.cat)).map(p => ({ p, d: Math.min(...[p.color, p.color2].filter(Boolean).map(c => dE(c, hex))) }))
    .filter(({ p, d }) => d <= thr || neu && grey(p.color) && Math.abs(toLab(p.color)[0] - L) < 18).sort((a, b) => a.d - b.d).map(x => x.p);
}
// One palette, read against your colors and closet. sel: one wadaSel map per color of yours; own: index → your pieces.
export function wadaCard(n, sel, own, { roleOf = () => 'jacket', season = null } = {}) {
  const cols = WADA_PALS[n], hit = new Map(); let hits = 0, sum = 0, first = null;
  sel.forEach((s, k) => { let best = null; for (const i of cols) if (s.has(i) && (!best || s.get(i) < best.d)) best = { i, d: s.get(i) };
    if (!best) return; hits++; sum += best.d; first ??= { ...best, k }; if (!hit.has(best.i) || hit.get(best.i).d > best.d) hit.set(best.i, { k, d: best.d }); });
  const main = first?.i ?? cols[0], roles = wadaRoles(cols, main, first ? roleOf(first.k) : 'jacket');
  const RANK = ['jacket', 'flannel', 'tee', 'pants', 'shoes', 'cap'], order = [main, ...cols.filter(i => i !== main).sort((a, b) => RANK.indexOf(roles[a]) - RANK.indexOf(roles[b]))];
  const pieces = Object.fromEntries(cols.map(i => [i, own(i)])), missing = cols.filter(i => !hit.has(i) && !pieces[i].length).sort((a, b) => isNeutral(WADA[b][1]) - isNeutral(WADA[a][1]));
  return { n, cols, hit, hits, dist: hits ? sum / hits : 99, roles, order, pieces, missing, missCost: missing.reduce((t, i) => t + (isNeutral(WADA[i][1]) ? 0.5 : 1), 0), tone: wadaTone(cols), season: seasonFit(cols, season) };
}
// Every palette that wears one of your colors. Ranked: fits more of your colors, then (my colors on) fewer colors to keep from your face,
// then missing colors that are easy staples (neutrals cost half), then closer.
export function wadaMatch(anchors, { thr = 12, size = 0, tone = '', wild = true, items = [], season = null, mine = false, roleOf } = {}) {
  const sel = anchors.map(a => wadaSel(a, thr)), memo = new Map(), own = i => { if (!memo.has(i)) memo.set(i, ownFor(WADA[i][1], items, thr, wild)); return memo.get(i); };
  const ok = n => (!size || WADA_PALS[n].length === size) && WADA_PALS[n].some(i => sel.some(s => s.has(i)));
  return WADA_NUMS.filter(ok).map(n => wadaCard(n, sel, own, { roleOf, season })).filter(c => !tone || c.tone === tone)
    .sort((a, b) => b.hits - a.hits || (mine && a.season && b.season ? a.season.bad - b.season.bad || b.season.good - a.season.good : 0) || a.missCost - b.missCost || a.dist - b.dist);
}
// A missing palette color as something to buy: the staple that comes in that color and that you own fewest of, in its spot in the fit.
// No staple comes in that color (a Wada pink): the piece its spot calls for.
export function stapleFor(hex, items, role = 'tee') {
  const cname = clothName(hex), want = CAT_OF_ROLE[role] ?? 'Tops', owned = cat => items.filter(i => !i.stored && i.cat === cat && colorName(i.color) === cname).length;
  const types = Object.entries(BASICS).filter(([, [, , , cs]]) => cs.includes(cname)).sort((a, b) => (b[1][0] === want) - (a[1][0] === want) || owned(a[1][0]) - owned(b[1][0]));
  if (types.length) return { ...basicPiece(types[0][0], cname), color: hex };
  const kind = { tee: 't-shirt', jacket: 'jacket', flannel: 'flannel overshirt', pants: 'chinos', shoes: 'sneakers', cap: 'baseball cap' }[role] ?? 't-shirt';
  return { id: `buy:${role}:${cname}`, cat: want, kind, fit: 1, color: hex, name: `${cap(cname)} ${role === 'pants' ? 'chinos' : role}` };
}
