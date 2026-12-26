// Slow outfit checks off the main thread, so taps never freeze (on the phone: Rules took 7s, Never picked 25s).
// Gets the closet without photos plus your taste; sends back piece ids. The page also imports `jobs` to run them itself
// when a browser can't start a module worker.
import { setTaste, today, madeWith, lookPool, lookRules, compareBuys, nextBasics, basicCands, buyValue, rankBuys, stackSig, looksFor, askAbout, openUp } from './match.js';
const flatBuy = r => ({ ...r, twins: r.twins.map(p => p.id), kin: r.kin.map(p => p.id), examples: r.examples.map(o => ({ score: o.score, ids: o.items.map(p => p.ghost ? null : p.id) })) }); // ids only across the worker line

export const jobs = {
  // Inspo › Rules: the wide pool of looks, each with the rules it follows
  pool: d => ({ looks: lookPool(d.items).map(o => ({ key: o.key, ids: o.items.map(p => p.id), mode: o.mode, score: o.score, note: o.note, why: lookRules(o) })) }),
  // Never picked: what 8 fresh sets of Today pick, the typical score per category, and each other piece's best look
  rare: d => {
    const byId = new Map(d.items.map(p => [p.id, p])), hits = {}, picked = {}; let seed = 5; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let r = 0; r < 8; r++) for (const o of today(d.items, { ...d.opts, n: 12, rand })) for (const p of o.items) { hits[p.id] = (hits[p.id] ?? 0) + 1; (picked[p.cat] ??= []).push(o.score - 0.25); } // Today adds about 0.25 of randomness (0 to 0.5 since v5.73)
    const med = Object.fromEntries(Object.entries(picked).map(([c, v]) => [c, v.sort((a, b) => a - b)[v.length >> 1]]));
    const ok = d.okIds.map(id => byId.get(id)).filter(Boolean);
    // ponytail: 800 random tries per piece, not 1500 (about 2x faster); the verdict allows for the lower best
    const made = Object.fromEntries(d.check.filter(id => !hits[id]).map(id => { const m = madeWith(ok, byId.get(id), 4, { tries: 800 }); return [id, [m.length, m[0]?.score ?? null]]; }));
    return { hits, med, made };
  },
  // v6.25 Train your stylist › Layer check: ways of layering Today would suggest that you haven't answered (by type, tee out).
  // A cool day (8°) for 3 layers and a mild one (14°) for 2, whatever today's weather: it asks how you layer, not what to wear now.
  layers: d => { const known = new Set(d.known), out = []; let seed = d.seed || 1; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (const t of [8, 14]) for (const o of today(d.items, { t, season: d.season, rand, n: 30 })) {
      const up = o.items.filter(p => p.cat === 'Tops' || p.cat === 'Layers'), sg = stackSig(up); if (sg && !known.has(sg) && out.length < d.n) { known.add(sg); out.push(up.map(p => p.id)); } }
    return { decks: out }; },
  // v6.31 Train your stylist › Outfit check: whole looks Today would make (accessories in) that you haven't answered, saved or turned down
  fits: d => { const known = new Set(d.known), out = [], used = new Set(); let seed = d.seed || 1; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const looks = today(d.items, { t: d.t, season: d.season, rand, n: 30, shown: d.shown?.length ? new Set(d.shown) : null, fresh: d.fresh?.length ? new Set(d.fresh) : null });
    // v6.33: each piece of clothing on one card a round while there are enough looks (the same grey jacket on every card), then fill
    for (const pass of [0, 1]) for (const o of looks) { const ids = o.items.map(p => p.id), k = [...ids].sort().join(), wear = o.items.filter(p => p.cat !== 'Accessories' && p.cat !== 'Shoes');
      if (out.length >= d.n || known.has(k) || !pass && wear.some(p => used.has(p.id))) continue; known.add(k); wear.forEach(p => used.add(p.id)); out.push(ids); }
    return { decks: out }; },
  // v6.52 what goes with this: whole looks around the picked pieces (fixed), the best partners per slot, and for one piece a question
  // worth asking or the basic that would open it up. okIds: what can be worn; items: everything, since saved looks use stored pieces too.
  around: d => { const byId = new Map(d.items.map(p => [p.id, p])), pcs = ids => ids.map(id => byId.get(id)).filter(Boolean), ok = pcs(d.okIds), fixed = pcs(d.fixed), c = { ...d.opts, looks: d.looks.map(pcs), had: (d.had ?? []).map(pcs) };
    const { looks, partners } = looksFor(ok, fixed, c), it = d.extras && fixed[0];
    return { looks: looks.map(o => ({ ...o, items: undefined, ids: o.items.map(p => p.id) })), partners: Object.fromEntries(Object.entries(partners).map(([s, ps]) => [s, ps.map(p => p.id)])), ask: it ? askAbout(ok, it, c) : null, open: it && looks.length < 6 ? openUp(ok, it, c) : null }; },
  // Wishlist › Which one: each candidate tested against every piece it has to go with (about 30ms a color on a Mac)
  buy: d => ({ list: compareBuys(d.items, d.cands, d.opts).map(flatBuy) }),
  // Wishlist › Suggested: every basic you don't own yet, ranked (a few seconds on a phone)
  basics: d => ({ list: nextBasics(d.items, d.opts).map(flatBuy) }),
  // v6.60: the same list in parts, so 2 workers can share it; basicsRank puts the parts in order
  basicsPart: d => ({ rows: basicCands(d.items, d.opts).filter((c, i) => i % d.of === d.part).map(c => buyValue(d.items, c, d.opts)) }),
  basicsRank: d => ({ list: rankBuys(d.rows).map(flatBuy) }),
};

if (typeof WorkerGlobalScope !== 'undefined') onmessage = ({ data }) => { setTaste(data.taste); postMessage({ id: data.id, ...jobs[data.job](data) }); };
