'use strict';

// Exécution autonome avec « node test-investment.cjs ». Aucun paquet à installer.
const test = require('node:test');
const assert = require('node:assert/strict');
require('./engine.js');
require('./resale.js');
require('./investment.js');
const { Engine, Resale, Investment } = globalThis;
function near(actual, expected, tolerance = 0.005) {
  assert.ok(Number.isFinite(actual) && Math.abs(actual - expected) < tolerance,
    'Obtenu ' + actual + ', attendu ' + expected + ' à ' + tolerance + ' près');
}
function simulate(rate = 3, changes = {}, settings = {}) {
  const p = { ...Engine.base, ...changes }, r = Engine.run(p);
  assert.deepEqual(r.errors, []);
  const sale = Resale.project(p, r, settings);
  const result = Investment.project(p, r, sale, rate);
  assert.equal(result.rate, rate);
  assert.equal(result.selected, sale.selected);
  assert.equal(result.months.length, 300);
  assert.deepEqual(result.rows.map(row => row.year), [5, 10, 15, 20, 25]);
  return result;
}

// Références externes calculées avec 60 chiffres décimaux. Dette par actualisation
// des échéances futures, placement par somme des valeurs acquises de chaque série
// de 12 versements de fin de mois. Les écarts sont calculés avant tout arrondi.
// Année, mises, gain du bien, capital à 3 %, gain à 3 %, écart à 3 %,
// capital à 5 %, gain à 5 %, écart à 5 %, taux annuel net équivalent.
const targets = [
  [ 5, 29756.36, -13539.82,  33425.68,  3669.31, -17209.14,  36093.12,   6336.76, -19876.58, -15.24535780],
  [10, 43569.00,  -3990.28,  53602.11, 10033.11, -14023.39,  61651.08,  18082.09, -22072.37,  -1.41015907],
  [15, 58639.59,   8762.15,  78343.33, 19703.74, -10941.59,  95687.18,  37047.60, -28285.44,   1.45962742],
  [20, 75208.33,  25329.03, 108634.39, 33426.06,  -8097.03, 140814.32,  65605.99, -40276.96,   2.38623456],
  [25, 93561.29,  46438.71, 145666.52, 52105.22,  -5666.52, 200418.97, 106857.68, -60418.97,   2.74315871]
];
for (const [i, t] of targets.entries()) {
  const [year, contributed, gain, cap3, gain3, gap3, cap5, gain5, gap5, equal] = t;
  test('Projet initial à ' + year + ' ans aux taux annuels nets de 3 % et 5 %', () => {
    for (const [rate, capital, profit, gap] of [[3, cap3, gain3, gap3], [5, cap5, gain5, gap5]]) {
      const row = simulate(rate).rows[i];
      near(row.down, 17000);
      near(row.contributed, contributed);
      near(row.deposits, contributed - 17000);
      near(row.surplus, 0);
      near(row.reserve, 0);
      near(row.propertyGain, gain);
      near(row.fundCapital, capital);
      near(row.fundGain, profit);
      near(row.delta, gap);
      near(row.equalRate, equal, 1e-6);
      near(simulate(row.equalRate).rows[i].delta, 0);
    }
  });
}

test('À 0 %, aucun intérêt. Le capital est la somme des versements et de l’apport', () => {
  const { months, rows } = simulate(0);
  let total = 17000;
  for (const month of months) {
    total += month.deposit;
    near(month.interest, 0, 1e-9);
    near(month.fundCapital, total, 1e-7);
  }
  for (const row of rows) {
    near(row.fundGain, 0, 1e-7);
    near(row.delta, row.propertyGain, 1e-7);
  }
});

test('Taux annuel effectif et versements à terme échu sur les 300 mois', () => {
  const rate = 4.25, q = (1 + rate / 100) ** (1 / 12);
  const p = { rentGrowth: 1.5, costGrowth: 2, extraYear: 11, extra: 3300, extraDeductible: true };
  const { months } = simulate(rate, p);
  const real = Engine.run({ ...Engine.base, ...p }).months;
  let capital = 17000;
  for (const [i, m] of months.entries()) {
    assert.equal(m.month, i + 1);
    assert.equal(m.year, 1 + Math.floor(i / 12));
    near(m.deposit, Math.max(0, -real[i].after), 1e-7);
    near(m.surplus, Math.max(0, real[i].after), 1e-7);
    near(m.interest, capital * (q - 1), 1e-7);
    capital = q * capital + m.deposit;
    near(m.fundCapital, capital, 1e-6);
  }
});

test('Les travaux de l’an 7 sont placés en fin de mois 73, sans étalement', () => {
  const ref = simulate(), alt = simulate(3, { extraYear: 7, extra: 8000, extraDeductible: false });
  for (const [i, m] of alt.months.entries()) near(m.deposit - ref.months[i].deposit, i === 72 ? 8000 : 0, 1e-7);
  const row = alt.rows[1];
  near(row.fundCapital - ref.rows[1].fundCapital, 8000 * 1.03 ** (47 / 12), 1e-7);
  near(row.fundCapital, 62584.03);
  near(row.fundGain, 11015.03);
  near(row.propertyGain, -11990.28);
  near(row.delta, -23005.31);
});

test('Offre initiale sur 22 ans, excédents des 36 derniers mois conservés sans intérêts', () => {
  const { rows, months } = simulate(3, { mode: 'offer', offer: 0 });
  for (const m of months.slice(264)) {
    near(m.deposit, 0);
    near(m.surplus, 5830.056 / 12, 1e-7);
  }
  const row = rows[4];
  near(row.down, 20000);
  near(row.contributed, 70405.25);
  near(row.surplus, 17490.17);
  near(row.propertyCapital, 157490.17);
  near(row.propertyGain, 87084.92);
  near(row.fundCapital, 117093.28);
  near(row.fundCapital, months[263].fundCapital * 1.03 ** 3, 1e-6);
  near(row.fundGain, 46688.03);
  near(row.delta, 40396.89);
  near(row.equalRate, 4.66897252, 1e-6);
});

test('Des travaux après la fin du prêt créent un seul versement malgré un excédent annuel', () => {
  const { months } = simulate(3, { term: 10, extraYear: 15, extra: 3000, extraDeductible: false });
  near(months[168].deposit, 3000 - 5830.056 / 12);
  near(months[168].surplus, 0);
  for (const m of months.slice(169, 180)) {
    near(m.deposit, 0);
    near(m.surplus, 5830.056 / 12);
  }
});

test('Réserve d’entretien récupérée une fois, sans rémunération du côté immobilier', () => {
  const p = { maintenancePaid: false, costGrowth: 2, term: 10 };
  const s = simulate(3, p), plain = simulate(3, { ...p, maintenance: 0 });
  for (const [i, row] of s.rows.entries()) {
    near(row.reserve, 960 * (1.02 ** row.year - 1) / 0.02);
    near(row.propertyCapital, row.proceeds + row.reserve + row.surplus, 1e-7);
    near(row.propertyGain, plain.rows[i].propertyGain, 1e-7);
  }
  assert.ok(s.rows[0].deposits > plain.rows[0].deposits);
});

test('Apport seul, sans versements supplémentaires, même à taux négatif', () => {
  for (const rate of [-99, -4, 0, 3.75, 100]) {
    const { rows } = simulate(rate, { down: 160400 });
    for (const row of rows) {
      near(row.deposits, 0);
      near(row.contributed, 160400);
      const expected = 160400 * (1 + rate / 100) ** row.year;
      near(row.fundCapital, expected, Math.max(0.005, expected * 1e-10));
      near(row.surplus, row.year * 5830.056);
    }
  }
});

test('Aucun apport, seul le versement mensuel est placé, le premier mois ne produit rien', () => {
  const { months, rows } = simulate(5, { down: 0 });
  near(months[0].interest, 0);
  near(months[0].fundCapital, months[0].deposit);
  const expected = months.reduce((s, m) => s + m.deposit * 1.05 ** ((300 - m.month) / 12), 0);
  near(rows[4].fundCapital, expected, 1e-6);
});

test('Sans apport ni versements, aucun taux de comparaison unique', () => {
  const { rows } = simulate(3, { down: 0, rent: 3500 });
  for (const row of rows) {
    near(row.contributed, 0);
    near(row.fundCapital, 0);
    assert.equal(row.equalRate, null);
    assert.ok(row.propertyGain > 0);
  }
});

test('Retenue de sortie, impôt et prix spécifiques à chaque date. Placement inchangé', () => {
  const original = simulate();
  const settings = { selected: 10, percent: 4.5, fixed: 500, penalty: 1450,
    prices: { 15: 180000 }, taxes: { 15: 3500, 20: 0 } };
  const alt = simulate(3, {}, settings);
  assert.equal(alt.selected, 10);
  assert.deepEqual(alt.months, original.months);
  near(alt.rows[2].proceeds, 93851.74);
  near(alt.rows[2].propertyGain, 35212.15);
  near(alt.rows[4].propertyGain, 39638.71);
  assert.deepEqual(alt.rows.map(row => row.taxSet), [false, false, true, true, false]);
});

test('Capital immobilier négatif, aucun placement de versements positifs ne peut l’égaler', () => {
  const row = simulate(3, {}, { prices: { 5: 0 } }).rows[0];
  assert.ok(row.propertyCapital < 0);
  assert.equal(row.equalRate, null);
});

test('Un taux équivalent de zéro est une valeur déterminée', () => {
  const row = simulate(0, { down: 160400 }, { prices: { 5: 160400 - 5 * 5830.056 } }).rows[0];
  near(row.delta, 0, 1e-7);
  near(row.equalRate, 0, 1e-7);
});

test('Identité du gain immobilier avec la vue Revente pour les cinq dates et plusieurs scénarios', () => {
  for (const p of [{}, { term: 30, rate: 0, insurance: 0 }, { term: 3, regime: 'micro', rentGrowth: 5 },
    { term: 10, maintenancePaid: false, extra: 12000, extraYear: 15, costGrowth: 2, rentGrowth: 1 }]) {
    const params = { ...Engine.base, ...p };
    const r = Engine.run(params), sale = Resale.project(params, r, { growth: 1.5, fixed: 750 });
    const { rows, months } = Investment.project(params, r, sale, 3);
    for (const [i, row] of rows.entries()) {
      const history = months.slice(0, row.year * 12);
      near(row.deposits, history.reduce((s, m) => s + m.deposit, 0), 1e-6);
      near(row.surplus, history.reduce((s, m) => s + m.surplus, 0), 1e-6);
      near(row.propertyGain, sale.rows[i].gain, 1e-6);
      near(row.fundGain, history.reduce((s, m) => s + m.interest, 0), 1e-6);
      near(row.delta, row.propertyCapital - row.fundCapital, 1e-6);
    }
  }
});

test('Une erreur de financement ou une revente absente suspend la comparaison', () => {
  const p = { ...Engine.base, down: 200000 }, r = Engine.run(p);
  const valid = Engine.run(Engine.base), sale = Resale.project(Engine.base, valid, {});
  assert.ok(r.errors.length > 0);
  assert.equal(Investment.project(p, r, sale, 3), null);
  assert.equal(Investment.project(Engine.base, valid, null, 3), null);
});
