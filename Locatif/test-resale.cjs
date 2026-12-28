'use strict';

// Exécution autonome avec « node test-resale.cjs ». Aucun paquet à installer.
const test = require('node:test');
const assert = require('node:assert/strict');
require('./engine.js');
require('./resale.js');
const { base, run, yearsTo25 } = globalThis.Engine;
const { clean, defaults, project } = globalThis.Resale;
const dates = [5, 10, 15, 20, 25];

function near(actual, expected, tolerance = 0.005) {
  assert.ok(Number.isFinite(actual) && Math.abs(actual - expected) < tolerance,
    'Obtenu ' + actual + ', attendu ' + expected + ' à ' + tolerance + ' € près');
}
function simulate(changes = {}, sale) {
  const p = { ...base, ...changes }, r = run(p);
  assert.deepEqual(r.errors, []);
  const solution = project(p, r, sale);
  assert.deepEqual(solution.rows.map(row => row.year), dates);
  return solution;
}

// Références obtenues indépendamment par actualisation des mensualités restantes.
// Les intérêts sont reconstitués par différence entre échéances et baisse de dette.
// Loyer encaissé annuel 11 172 €, charges 3 060 €, impôts locatifs à 28,2 %.
// Année, dette, effort cumulé signé, prix après prêt, gain après apport, prix d'équilibre.
const targets = [
  [ 5, 123783.46, 12756.36,  16216.54, -13539.82, 153539.82],
  [10, 100421.28, 26569.00,  39578.72,  -3990.28, 143990.28],
  [15,  72598.26, 41639.59,  67401.74,   8762.15, 131237.85],
  [20,  39462.64, 58208.33, 100537.36,  25329.03, 114670.97],
  [25,      0.00, 76561.29, 140000.00,  46438.71,  93561.29]
];
for (const [year, debt, effort, proceeds, gain, breakeven] of targets) {
  test('Revente à 140 000 € après ' + year + ' ans', () => {
    const row = simulate().rows.find(x => x.year === year);
    assert.equal(row.price, 140000);
    assert.equal(row.down, 17000);
    near(row.balance, debt);
    near(row.effort, effort);
    near(row.invested, 17000 + effort);
    near(row.proceeds, proceeds);
    near(row.gain, gain);
    near(row.breakeven, breakeven);
  });
}

test('Le premier gain positif peut tomber entre deux dates affichées', () => {
  const flat = simulate();
  assert.equal(flat.uniform, true);
  assert.equal(flat.first, 12);
  assert.equal(flat.selected, 15);
  assert.equal(simulate({}, { growth: -100 }).first, null);
});

test('La variation annuelle se compose sur le prix du bien seul', () => {
  for (const growth of [-3, 2]) {
    const result = simulate({}, { growth });
    let price = 140000;
    for (const row of result.rows) {
      for (let i = 0; i < 5; i++) price += price * growth / 100;
      near(row.price, price, 1e-7);
      near(row.proposed, price, 1e-7);
      assert.equal(row.manualPrice, false);
    }
  }
});

test('Prix ponctuel et impôt ponctuel restent propres à la date choisie', () => {
  const a = simulate({}, { growth: 1.5 });
  const b = simulate({}, { growth: 1.5, selected: 10, prices: { 10: 155000 }, taxes: { 15: 3400 } });
  assert.equal(b.selected, 10);
  assert.equal(b.uniform, false);
  for (const i of [0, 3, 4]) assert.deepEqual(b.rows[i], a.rows[i]);
  assert.equal(b.rows[1].price, 155000);
  assert.equal(b.rows[1].proposed, a.rows[1].price);
  assert.equal(b.rows[1].manualPrice, true);
  assert.equal(b.rows[1].taxSet, false);
  assert.equal(b.rows[2].taxSet, true);
  near(b.rows[2].gain, a.rows[2].gain - 3400);
});

test('Un zéro explicite est conservé. Aucune interpolation des hypothèses ponctuelles', () => {
  const { rows, first, uniform } = simulate({}, { prices: { 5: 0 }, taxes: { 20: 0 } });
  assert.equal(rows[0].price, 0);
  assert.equal(rows[0].manualPrice, true);
  assert.equal(rows[3].taxSet, true);
  assert.equal(uniform, false);
  assert.equal(first, 15);
  near(rows[0].proceeds, -123783.46);
  near(rows[0].gain, -153539.82);
});

test('Frais, indemnité et impôt de cession sont déduits une seule fois', () => {
  const { rows } = simulate({}, {
    percent: 4.5, fixed: 500, penalty: 1450, prices: { 15: 180000 }, taxes: { 15: 3500 }
  });
  const a = rows[0], b = rows[2], c = rows[4];
  near(a.fees, 6800);
  near(a.proceeds, 7966.54);
  near(a.gain, -21789.82);
  near(b.fees, 8600);
  near(b.penalty, 1450);
  near(b.proceeds, 93851.74);
  near(b.gain, 35212.15);
  near(b.breakeven, 143128.64);
  near(c.penalty, 0);
  near(c.proceeds, 133200);
  near(c.gain, 39638.71);
  near(c.breakeven, 98493.50);
});

test('Le prix d’équilibre annule le gain même avec des frais proportionnels', () => {
  const s = { percent: 6.35, fixed: 1650, penalty: 500, taxes: { 5: 1000, 20: 3200 } };
  const prices = Object.fromEntries(simulate({}, s).rows.map(r => [r.year, r.breakeven]));
  for (const row of simulate({}, { ...s, prices }).rows) near(row.gain, 0, 1e-7);
});

test('Offre initiale sur 22 ans prolongée jusqu’à la 25e année', () => {
  const p = { mode: 'offer', offer: 0 };
  const r = run({ ...base, ...p });
  assert.equal(r.years.length, 22);
  near(r.totalEffort, 50405.25);
  const { rows, first } = simulate(p, { penalty: 0 });
  assert.equal(first, 7);
  near(rows[0].balance, 115139.48);
  near(rows[0].gain, -4308.26);
  near(rows[3].balance, 17088.06);
  near(rows[3].gain, 58356.95);
  const end = rows[4];
  assert.equal(end.down, 20000);
  near(end.balance, 0);
  near(end.effort, 32915.08);
  near(end.effort - r.totalEffort, -3 * 5830.056, 1e-7);
  near(end.gain, 87084.92);
});

test('Après le prêt, les loyers et les impôts continuent, le crédit et son assurance cessent', () => {
  const p = { ...base, term: 5 };
  const r = run(p), all = yearsTo25(p);
  assert.deepEqual(all.slice(0, 5), r.years);
  assert.equal(all.length, 25);
  for (const row of all.slice(5)) {
    for (const k of ['interest', 'insurance', 'payment', 'principal', 'balance']) near(row[k], 0);
    near(row.tax, 2281.944, 1e-7);
    near(row.after, 5830.056, 1e-7);
  }
  for (const row of simulate(p, { penalty: 1500 }).rows) assert.equal(row.penalty, 0);
});

test('Un prêt de 30 ans laisse encore du capital à rembourser à 25 ans', () => {
  const s = simulate({ term: 30, rate: 0, insurance: 0 }, { penalty: 550 });
  for (const row of s.rows) {
    near(row.balance, 143400 - 4780 * row.year);
    near(row.penalty, 550);
    near(row.effort, (4780 - 5830.056) * row.year);
    near(row.gain, -20400 + 5830.056 * row.year - 550);
  }
});

test('Achat comptant et excédents locatifs supérieurs à l’apport', () => {
  const { rows } = simulate({ down: 160400, rent: 2500 }, { penalty: 2000 });
  const row = rows[4];
  near(row.penalty, 0);
  near(row.balance, 0);
  near(row.proceeds, 140000);
  assert.ok(row.effort < -row.down);
  assert.ok(row.gain > row.proceeds);
  assert.equal(row.breakeven, 0);
});

test('Les travaux payés après la fin du prêt affectent uniquement les reventes suivantes', () => {
  const p = { term: 10, extraYear: 15 };
  const before = simulate(p);
  for (const extraDeductible of [true, false]) {
    const after = simulate({ ...p, extra: 3000, extraDeductible });
    for (const [i, row] of after.rows.entries()) {
      const cost = row.year < 15 ? 0 : extraDeductible ? 2154 : 3000;
      near(before.rows[i].gain - row.gain, cost, 1e-7);
    }
  }
});

test('La réserve non dépensée est récupérée une fois sans être déduite des impôts', () => {
  const p = { term: 10, costGrowth: 2 };
  const noReserve = simulate({ ...p, maintenance: 0 });
  const withReserve = simulate({ ...p, maintenancePaid: false });
  for (const [i, row] of withReserve.rows.entries()) {
    const reserve = 960 * (1.02 ** row.year - 1) / 0.02;
    near(row.reserve, reserve);
    near(row.effort - noReserve.rows[i].effort, reserve);
    near(row.gain, noReserve.rows[i].gain, 1e-7);
    near(row.proceeds, noReserve.rows[i].proceeds, 1e-7);
  }
});

test('Après le prêt, un changement de régime lié aux loyers reste pris en compte', () => {
  const p = { ...base, term: 1, rentGrowth: 5, regime: 'micro' };
  const all = yearsTo25(p);
  assert.equal(all[6].regime, 'micro');
  assert.equal(all[7].regime, 'reel');
  near(all[6].tax, 11172 * 1.05 ** 6 * 0.7 * 0.282);
  near(all[7].tax, ((11172 - 456) * 1.05 ** 7 - 2604 - 20) * 0.282);
});

test('Une erreur de financement bloque la simulation de revente', () => {
  const p = { ...base, down: 200000 };
  const r = run(p);
  assert.ok(r.errors.length > 0);
  assert.equal(project(p, r, {}), null);
});

test('Les anciens dossiers reçoivent des hypothèses neuves indépendantes', () => {
  const fromOld = clean(undefined);
  assert.deepEqual(fromOld, defaults());
  fromOld.prices[5] = 90000;
  assert.deepEqual(clean(null).prices, {});
  const s = { selected: 13, prices: { 5: 110000, 13: 131000 }, taxes: { 10: 2000 } };
  const normalized = clean(s);
  assert.equal(normalized.selected, 13);
  assert.equal(clean({selected:31}).selected,15);
  assert.deepEqual(normalized.prices, { 5: 110000, 13:131000 });
  s.taxes[10] = 1;
  assert.equal(normalized.taxes[10], 2000);
});

test('Les valeurs invalides et les frais de 100 % sont rejetés', () => {
  for (const bad of [false, [], 1, { growth: 101 }, { growth: -101 }, { growth: Infinity },
    { percent: 100 }, { percent: -1 }, { fixed: -1 }, { penalty: NaN }, { taxes: [] },
    { prices: '140000' }, { taxes: { 15: -10 } }, { prices: { 10: '200000' } },
    { prices: { 5: -1 } }, { taxes: { 25: 1e10 } }]) assert.throws(() => clean(bad));
  assert.ok(Number.isFinite(simulate({}, { percent: 99.99 }).rows[4].breakeven));
});
