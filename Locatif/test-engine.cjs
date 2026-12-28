'use strict';

// Exécution autonome avec Node.js, sans navigateur ni dépendance npm.
// Les montants références proviennent des hypothèses de l'onglet Loc.
const test = require('node:test');
const assert = require('node:assert/strict');
require('./engine.js');
const { base, offers, run, solve } = globalThis.Engine;

const reference = {
  price: 140000, agency: 5000, notary: 11900, works: 0, fees: 3500,
  down: 17000, term: 25, rate: 3.5, insurance: 126.46,
  rent: 950, vacancy: 2, gli: 4, pno: 12, propertyTax: 1200,
  condo: 1500, recovery: 80, maintenance: 80, management: 0,
  rentGrowth: 0, costGrowth: 0, tmi: 11, social: 17.2,
  regime: 'reel', maintenancePaid: true, extraYear: 7, extra: 0,
  extraDeductible: false, mode: 'sim', offer: 0, otherRent: 0
};
const input = (overrides = {}) => ({ ...reference, ...overrides });
const total = (rows, key) => rows.reduce((s, row) => s + row[key], 0);
function approx(actual, expected, tolerance = 0.011, description = '') {
  assert.ok(Number.isFinite(actual) && Number.isFinite(expected) &&
    Math.abs(actual - expected) <= tolerance + 1e-8,
    description + ' obtenu ' + actual + ', attendu ' + expected + ' ± ' + tolerance);
}
function simulate(overrides) {
  const p = input(overrides);
  const original = { ...p };
  const result = run(p);
  assert.deepEqual(p, original, 'La simulation doit préserver les hypothèses saisies');
  assert.deepEqual(result.errors, [], 'Erreurs de simulation ' + JSON.stringify(result.errors));
  assert.ok(Array.isArray(result.warnings));
  return result;
}

test('Loc | Données de référence du classeur, sans mélange avec les offres', () => {
  for (const [k,v] of Object.entries(reference)) assert.equal(base[k],v,k);
  assert.equal(offers.length, 3);
  assert.deepEqual(offers.map(q => [q.term,q.down,q.payment,q.principal]), [
    [22,20000,736.51,138509], [20,21000,845,null], [25,21000,750,null]
  ]);
});

test('Loc | Coût, emprunt et rendements calculés tous frais inclus', () => {
  const p = simulate();
  approx(p.cost,160400);
  approx(p.principal,143400);
  approx(p.gap,0);
  approx(p.grossYield,11400 / 160400 * 100);
  approx(p.netYield,8112 / 160400 * 100);
  const y = p.years[0];
  approx(y.rent,11172);
  approx(y.expenses,1200 + 456 + 144 + 300 + 960);
  approx(y.net / 12,676);
});

test('Crédit | Valeur actuelle des 300 échéances et première année', () => {
  const p = simulate();
  // Somme actualisée des remboursements unitaires, indépendante de la formule VPM.
  const factor = Array.from({length:300},(_,k) => (1 + 0.035/12) ** (-k-1))
    .reduce((a,b) => a+b,0);
  const loanPayment = 143400 / factor;
  approx(p.payment, loanPayment + 126.46);
  approx(p.months[0].interest, 418.25);
  approx(p.months[0].principal, loanPayment - 418.25);
  approx(p.years[0].insurance, 1517.52);
  approx(p.years[0].interest, 4960.75, 0.05);
  approx(p.years[0].before/12,-168.35);
});

test('Fiscalité | Le capital remboursé reste hors des charges déductibles', () => {
  const p = simulate();
  const y = p.years[0];
  approx(y.taxable,8112 - y.interest - 1517.52 - 20);
  approx(y.ir,y.taxable * 0.11);
  approx(y.social,y.taxable * 0.172);
  approx(y.tax,y.ir+y.social);
  approx(y.tax,455.07,0.03);
  approx(p.first,206.28,0.02);
  approx(p.mean,255.20,0.03);
  // Une dernière mensualité ajustée au centime peut modifier l'effort annuel final.
  approx(p.peak,319.07,0.25);
  assert.equal(p.worstYear,25);
  assert.ok(p.years.at(-1).tax > y.tax);
});

function reconcile(p) {
  assert.equal(p.years.length,p.term);
  assert.equal(p.months.length,p.term * 12);
  let outstanding = p.principal;
  let effort = 0;
  for (let k=0;k<p.years.length;k++) {
    const y = p.years[k];
    const months = p.months.slice(k*12,k*12+12);
    assert.equal(y.year,k+1);
    for (const m of months) {
      assert.equal(m.year,k+1);
      assert.ok(m.balance >= -0.005);
      approx(m.payment,m.principal+m.interest+m.insurance,0.015,'Décomposition de l’échéance');
      approx(m.balance,outstanding-m.principal,0.015,'Capital restant dû');
      outstanding=m.balance;
    }
    for (const key of ['principal','interest','insurance','payment','before','after']) {
      // Si l'export arrondit les douze mois séparément, l'écart maximal est de 6 centimes.
      approx(total(months,key),y[key],0.065,'Année ' + y.year + ' ' + key);
    }
    approx(y.balance,outstanding);
    approx(y.net,y.rent-y.expenses);
    approx(y.before,y.net-y.payment);
    approx(y.after,y.before-y.tax);
    approx(y.effort,-y.after/12);
    effort-=y.after;
    approx(y.cumulative,effort,0.15);
  }
  approx(outstanding,0);
  approx(total(p.years,'principal'),p.principal,0.15);
  approx(p.totalEffort,effort,0.15);
  approx(p.mean,effort/(12*p.term));
  approx(p.first,p.years[0].effort);
  approx(p.peak,Math.max(...p.years.map(y=>y.effort)));
  approx(p.years[p.worstYear-1].effort,p.peak);
  approx(p.totalTax,total(p.years,'tax'),0.15);
  approx(p.totalInterest,total(p.years,'interest'),0.15);
  approx(p.totalInsurance,total(p.years,'insurance'),0.15);
}

test('Rapprochement | 300 mois, 25 exercices, solde final et cumuls', () => reconcile(simulate()));
test('Rapprochement | Taux, durée, indexation et travaux atypiques', () => {
  reconcile(simulate({term:17,rate:2.71,insurance:39.28,down:35600,
    rentGrowth:1.75,costGrowth:2.05,extraYear:6,extra:8421.23}));
});

for (const [offer,term,amount,down,monthlyBefore] of [
  [0,22,736.51,20000,-60.51],[1,20,845,21000,-169],[2,25,750,21000,-74]
]) {
  test('Offre ' + term + ' ans | Pas de double assurance ni héritage du prêt simulé', () => {
    const p = simulate({mode:'offer', offer, insurance:180, rate:5, term:15, down:35000});
    assert.equal(p.term,term);
    approx(p.down,down);
    approx(p.payment,amount);
    approx(p.gap,0);
    approx(p.years[0].before/12,monthlyBefore);
    approx(p.totalInterest+p.totalInsurance,amount*term*12-p.principal,0.04);
    if (offer===0) {
      approx(p.principal,138509);
      approx(p.fees,1609);
      approx(p.mean,190.93,0.02);
      approx(p.totalInterest+p.totalInsurance,55929.64,0.04);
    }
    reconcile(p);
  });
}

test('Offre à capital fixe | Le besoin de financement complémentaire est visible', () => {
  const p = run(input({mode:'offer',offer:0,price:145000}));
  approx(p.gap,5000);
  assert.ok(p.errors.length+p.warnings.length>0);
});

test('Sensibilité | Les paramètres de financement pilotent la mensualité', () => {
  const p=simulate();
  for (const changes of [{price:150000},{fees:4500},{term:20},{rate:4.5},{works:7000}]) {
    assert.ok(simulate(changes).payment>p.payment,JSON.stringify(changes));
  }
  assert.ok(simulate({down:30000}).payment<p.payment);
  approx(simulate({insurance:0}).payment,p.payment-126.46);
  approx(simulate({works:10000,down:27000}).payment,p.payment);
});

test('Trésorerie | Distinguer une réserve d’une dépense payée', () => {
  const paid=simulate().years[0];
  const saved=simulate({maintenancePaid:false}).years[0];
  approx(paid.reserve,0);
  approx(saved.reserve,960);
  approx(paid.before,saved.before);
  approx(saved.taxable-paid.taxable,960);
  approx(saved.effort-paid.effort,22.56);
});

test('Charges | Vacance, GLI et récupération des charges sont indépendantes', () => {
  approx(simulate({vacancy:0}).years[0].net,8112+228);
  approx(simulate({gli:0}).years[0].net,8112+456);
  approx(simulate({management:5}).years[0].net,8112-11172*0.05);
  approx(simulate({recovery:100}).years[0].net,8112+300);
  approx(simulate({recovery:0}).years[0].net,8112-1200);
  approx(simulate({vacancy:0,gli:0,maintenance:0}).years[0].net/12,813);
});

test('Projection | Les loyers évoluent à partir de l’année 2', () => {
  const p=simulate({rentGrowth:2});
  approx(p.years[0].rent,11172);
  approx(p.years[1].rent,11172*1.02,0.06);
  approx(p.years[2].rent,11172*1.02**2,0.12);
  assert.ok(simulate({costGrowth:3}).years[1].net<8112);
});

test('Travaux | Décaissement ponctuel en janvier et fiscalité distincte', () => {
  const normal=simulate();
  const charged=simulate({extraYear:7,extra:8000});
  const deductible=simulate({extraYear:7,extra:8000,extraDeductible:true});
  assert.equal(charged.worstYear,7);
  approx(charged.totalEffort-normal.totalEffort,8000);
  approx(charged.months[72].before-normal.months[72].before,-8000);
  approx(charged.months[73].before,normal.months[73].before);
  approx(charged.years[6].tax,normal.years[6].tax);
  approx(deductible.years[6].tax,0);
  assert.ok(deductible.warnings.length>0);
});

test('Micro-foncier | Abattement et plafond au niveau du foyer', () => {
  const p=simulate({regime:'micro'});
  const y=p.years[0];
  approx(y.taxable,11172*0.70);
  approx(y.tax,11172*0.70*0.282);
  approx(simulate({regime:'micro',vacancy:0,otherRent:3600}).years[0].taxable,11400*0.7);
  const fallback=simulate({regime:'micro',otherRent:5000});
  approx(fallback.years[0].taxable,simulate().years[0].taxable);
  assert.ok(fallback.warnings.length>0);
  const changing=simulate({regime:'micro',rent:1250,vacancy:0,rentGrowth:1});
  approx(changing.years[0].taxable,10500);
  approx(changing.years[1].taxable,simulate({rent:1250,vacancy:0,rentGrowth:1}).years[1].taxable);
  assert.ok(changing.warnings.length>0);
});

test('Limite | Crédit à taux nul, sans impôt ni assurance', () => {
  const p=simulate({rate:0,insurance:0,social:0,tmi:0});
  approx(p.payment,478);
  approx(p.totalInterest,0);
  approx(p.totalTax,0);
  approx(p.mean,-198);
  reconcile(p);
});

test('Limite | Paiement comptant sans intérêt ni assurance résiduelle', () => {
  const p=simulate({down:160400});
  approx(p.principal,0);
  approx(p.payment,0);
  approx(p.totalInterest,0);
  approx(p.totalInsurance,0);
  approx(p.years[0].before,8112);
});

for (const [variable,metric,limit] of [
  ['price','mean',150],['price','peak',150],['price','first',150],
  ['down','mean',150],['rent','peak',150],['rent','first',-50]
]) {
  test('Marche à l’envers | '+variable+' / '+metric+' / '+limit+' €', () => {
    const p=input();
    const answer=solve(p,variable,metric,limit);
    assert.ok(!answer.error,answer.error);
    assert.ok(Number.isInteger(answer.value));
    assert.deepEqual(p,reference);
    const result=simulate({[variable]:answer.value});
    approx(answer.result[metric],result[metric]);
    assert.ok(result[metric]<=limit+1e-7,'Le résultat doit respecter le plafond');
    const adjacent=simulate({[variable]:answer.value+(variable==='price'?1:-1)});
    assert.ok(adjacent[metric]>limit-1e-7,'La solution doit être à la frontière demandée');
  });
}

test('Marche à l’envers | Valeurs limites du projet à 150 € par mois', () => {
  const average=solve(input(),'price','mean',150);
  const strict=solve(input(),'price','peak',150);
  // Une mensualité constante au centime, puis la régularisation en dernière
  // échéance, peut décaler légèrement la frontière de la dernière année.
  approx(average.value,116799,5);
  approx(strict.value,106049,60);
  assert.ok(strict.value<average.value);
  assert.ok(average.result.peak>150);
});

test('Marche à l’envers | Objectif hors de portée même sans dette', () => {
  const p=input({rent:500, maintenance:200,propertyTax:6000});
  const answer=solve(p,'down','mean',0);
  assert.equal(answer.value,null);
  assert.ok(answer.error);
});

test('Marche à l’envers | Passage du plafond du micro-foncier', () => {
  const p=input({regime:'micro',vacancy:0});
  const answer=solve(p,'rent','first',50);
  assert.equal(answer.value,1251);
  assert.ok(simulate({...p,rent:1250}).first>50);
  assert.ok(answer.result.first<=50);
});

test('Marche à l’envers | Le plus petit loyer convient avant la rupture de régime', () => {
  // Achat comptant. Le micro permet 734 € d'excédent à 1 248 € de loyer.
  // Après le changement de régime cet objectif redevient provisoirement impossible.
  const p=input({regime:'micro',vacancy:0,down:160400});
  const expected=Math.ceil((734+217)/(1-0.04-0.70*0.282));
  assert.ok(simulate({...p,rent:1251}).first > -734);
  assert.ok(simulate({...p,rent:expected}).first <= -734);
  assert.equal(solve(p,'rent','first',-734).value,expected);
});
