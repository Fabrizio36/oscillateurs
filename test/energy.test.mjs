// ============================================================
// Tests du module énergie — partie pure (js/energy.js) — Task 6
// Exécuter : node test/energy.test.mjs
//
// Contrat (D6 / G2 / G4, A4) :
//   - barPercents pur : Éc bleu / Ep orange, bornées [0 ; 100],
//     E = 0 → {ec: 0, ep: 0} (pas de NaN) ;
//   - vMaxPend / vMaxSpring dérivés de g (via G) et des
//     constantes du module physique — jamais 9,81 en dur ici ;
//   - invariants : ec + ep ≈ 100 (tol 1e-6) sur 10 positions,
//     les Ec/Ep étant fournis par physics.js (Éc + Ep = E, exact).
//
// Le rendu DOM (renderEnergy, renderEquations) n'est PAS testé
// ici : il est testé navigateur en Tâche 12.
// ============================================================
import { barPercents, vMaxPend, vMaxSpring } from '../js/energy.js';
import { pendEnergy, springEnergy, DEFAULTS } from '../js/physics.js';
import { test, assert, assertEq, assertClose, finish } from './_harness.mjs';

// ---------- barPercents : proportions des deux barres ----------
test('barPercents(1, 0.4, 0.6) → {ec: 40, ep: 60}', () => {
  const p = barPercents(1, 0.4, 0.6);
  assertEq(p.ec, 40, 'ec');
  assertEq(p.ep, 60, 'ep');
});

test('barPercents(1, 0.7, 0.3) → {ec: 70, ep: 30}', () => {
  const p = barPercents(1, 0.7, 0.3);
  assertEq(p.ec, 70, 'ec');
  assertEq(p.ep, 30, 'ep');
});

test('barPercents(0, 0, 0) → {ec: 0, ep: 0} (E = 0 : pas de NaN)', () => {
  const p = barPercents(0, 0, 0);
  assertEq(p.ec, 0, 'ec');
  assertEq(p.ep, 0, 'ep');
  assert(Number.isFinite(p.ec) && Number.isFinite(p.ep), 'valeurs finies (pas de NaN)');
});

test('barPercents : bornage [0 ; 100] — aucune valeur négative ni > 100', () => {
  const p = barPercents(1, 1.2, -0.2);
  assertEq(p.ec, 100, 'ec bornée à 100');
  assertEq(p.ep, 0, 'ep bornée à 0');
});

// ---------- vitesses maximales --------------------------------
test('vMaxSpring(10, 0.5, 0.15) ≈ 0,670820 m/s (tol 1e-6)', () => {
  assertClose(vMaxSpring(10, 0.5, 0.15), 0.670820, 1e-6);
});

test('vMaxPend({L: 1, theta0: 30}) ≈ 1,566046 m/s (tol 1e-6)', () => {
  assertClose(vMaxPend({ L: 1, theta0: 30 }), 1.566046, 1e-6);
});

// ---------- invariants : ec + ep ≈ 100 sur 10 positions --------
test('invariant pendule : ec + ep ≈ 100 (tol 1e-6) sur 10 positions', () => {
  const { L, theta0, m } = DEFAULTS.pendulum;
  for (let i = 0; i < 10; i++) {
    const thDeg = (theta0 * i) / 9; // 10 positions : 0° → θ₀
    const { Ep, E, Ec } = pendEnergy({ L, m, theta0, theta: (thDeg * Math.PI) / 180 });
    const p = barPercents(E, Ec, Ep);
    assertClose(p.ec + p.ep, 100, 1e-6, `position ${i} (θ = ${thDeg}°)`);
  }
});

test('invariant ressort : ec + ep ≈ 100 (tol 1e-6) sur 10 positions', () => {
  const { k, A } = DEFAULTS.spring;
  for (let i = 0; i < 10; i++) {
    const x = (A * i) / 9; // 10 positions : 0 → A
    const { Ep, E, Ec } = springEnergy({ k, x, A });
    const p = barPercents(E, Ec, Ep);
    assertClose(p.ec + p.ep, 100, 1e-6, `position ${i} (x = ${x} m)`);
  }
});

finish();
