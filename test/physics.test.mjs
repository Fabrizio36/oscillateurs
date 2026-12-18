// ============================================================
// Tests du moteur physique pur (js/physics.js) — Task 3
// Exécuter : node test/physics.test.mjs
//
// Contrat pédagogique (B4/D5) : Éc + Ep = E, exact (tol 1e-9),
// même aux bords θ₀ ∈ {5° ; 75°} et A ∈ {0,02 ; 0,25} m.
// ============================================================
import {
  G, RANGES, DEFAULTS, rad,
  pendOmega, pendPeriod, pendState, pendEnergy,
  springOmega, springPeriod, springState, springEnergy,
  parseAndClamp,
} from '../js/physics.js';
import { test, assertEq, assertClose, finish } from './_harness.mjs';

// ---------- Constantes, bornes, défauts -------------------------
test('G = 9,81 m/s² (fixe)', () => assertEq(G, 9.81));

test('RANGES pendule : L ∈ [0,3 ; 2,7], θ₀ ∈ [5° ; 75°], m ∈ [0,1 ; 2,0]', () => {
  assertEq(RANGES.pendulum.L[0], 0.3);
  assertEq(RANGES.pendulum.L[1], 2.7);
  assertEq(RANGES.pendulum.theta0[0], 5);
  assertEq(RANGES.pendulum.theta0[1], 75);
  assertEq(RANGES.pendulum.m[0], 0.1);
  assertEq(RANGES.pendulum.m[1], 2.0);
});

test('RANGES ressort : k ∈ [5 ; 100], m ∈ [0,1 ; 2,0], A ∈ [0,02 ; 0,25]', () => {
  assertEq(RANGES.spring.k[0], 5);
  assertEq(RANGES.spring.k[1], 100);
  assertEq(RANGES.spring.m[0], 0.1);
  assertEq(RANGES.spring.m[1], 2.0);
  assertEq(RANGES.spring.A[0], 0.02);
  assertEq(RANGES.spring.A[1], 0.25);
});

test('DEFAULTS pendule : L = 1,00 m, θ₀ = 30°, m = 0,50 kg', () => {
  assertEq(DEFAULTS.pendulum.L, 1.00);
  assertEq(DEFAULTS.pendulum.theta0, 30);
  assertEq(DEFAULTS.pendulum.m, 0.50);
});

test('DEFAULTS ressort : k = 10 N/m, m = 0,50 kg, A = 0,15 m', () => {
  assertEq(DEFAULTS.spring.k, 10);
  assertEq(DEFAULTS.spring.m, 0.50);
  assertEq(DEFAULTS.spring.A, 0.15);
});

test('rad(30) = π/6', () => assertClose(rad(30), Math.PI / 6, 1e-12));

// ---------- Périodes et fréquences angulaires --------------------
test('pendPeriod(1) ≈ 2,0061 s', () => assertClose(pendPeriod(1), 2.0061, 1e-4));
// Valeur exacte du contrat : 2π√(m/k) = 2π√(0,5/10) = 1,404963 s.
test('springPeriod(10, 0.5) ≈ 1,40496 s', () => assertClose(springPeriod(10, 0.5), 1.40496, 1e-4));
// Garde-fou contre une inversion √(k/m) ↔ √(m/k) : période × pulsation = 2π.
test('pendPeriod(L) × pendOmega(L) = 2π', () =>
  assertClose(pendPeriod(1.3) * pendOmega(1.3), 2 * Math.PI, 1e-12));
test('springPeriod(k, m) × springOmega(k, m) = 2π', () =>
  assertClose(springPeriod(25, 1.2) * springOmega(25, 1.2), 2 * Math.PI, 1e-12));

// ---------- Pendule : état, θ(t) = θ₀·cos(ωt) (D5) ---------------
const L = 1.0, m = 0.5, th0 = 30;                    // défauts du pendule
const Tp = pendPeriod(L), wp = pendOmega(L);

test('pendState(0) : θ = rad(30), v = 0', () => {
  const { theta, v } = pendState(0, { L, theta0: th0 });
  assertClose(theta, rad(30), 1e-12);
  assertEq(v, 0);
});

test('pendState(T/4) : θ ≈ 0, v ≈ −θ₀·ω', () => {
  const { theta, v } = pendState(Tp / 4, { L, theta0: th0 });
  assertClose(theta, 0, 1e-12);
  assertClose(v, -rad(30) * wp, 1e-12);
});

test('pendState(T/2) : θ = −θ₀, v ≈ 0', () => {
  const { theta, v } = pendState(Tp / 2, { L, theta0: th0 });
  assertClose(theta, -rad(30), 1e-12);
  assertClose(v, 0, 1e-12);
});

// ---------- Conservation de l'énergie (CONTRAT) ------------------
const PHASES = [0, 1 / 8, 1 / 4, 3 / 8, 1 / 2];      // t ∈ {0, T/8, T/4, 3T/8, T/2}

test('PENDULE : Éc + Ep = E (tol 1e-9) pour t ∈ {0, T/8, T/4, 3T/8, T/2}', () => {
  for (const f of PHASES) {
    const { theta } = pendState(f * Tp, { L, theta0: th0 });
    const { Ep, E, Ec } = pendEnergy({ L, m, theta0: th0, theta });
    assertClose(Ec + Ep, E, 1e-9, `pendule, t = ${f}T`);
    assertClose(E, m * G * L * (1 - Math.cos(rad(th0))), 1e-12, `E du pendule, t = ${f}T`);
  }
});

const k = 10, ms = 0.5, A = 0.15;                    // défauts du ressort
const Ts = springPeriod(k, ms), ws = springOmega(k, ms);

test('RESSORT : Éc + Ep = E (tol 1e-9) pour t ∈ {0, T/8, T/4, 3T/8, T/2}', () => {
  for (const f of PHASES) {
    const { x } = springState(f * Ts, { k, m: ms, A });
    const { Ep, E, Ec } = springEnergy({ k, x, A });
    assertClose(Ec + Ep, E, 1e-9, `ressort, t = ${f}T`);
    assertClose(E, 0.5 * k * A * A, 1e-12, `E du ressort, t = ${f}T`);
  }
});

// ---------- Ressort : positions particulières --------------------
test('RESSORT x = 0 : Ep = 0, Éc = E, F = −k·x = 0', () => {
  const x = 0;
  const { Ep, E, Ec } = springEnergy({ k, x, A });
  assertEq(Ep, 0);
  assertClose(Ec, E, 1e-12);
  assertEq(-k * x, 0);                               // F = −k·x = 0
});

test('RESSORT x = +A (t = 0) : Ep = E, Éc = 0, F = −kA', () => {
  const { x, v, F } = springState(0, { k, m: ms, A });
  assertClose(x, A, 1e-12);
  assertEq(v, 0);
  const { Ep, E, Ec } = springEnergy({ k, x, A });
  assertClose(Ep, E, 1e-12);
  assertClose(Ec, 0, 1e-12);
  assertClose(F, -k * A, 1e-12);
});

test('RESSORT x = −A (t = T/2) : F = +kA', () => {
  const { x, F } = springState(Ts / 2, { k, m: ms, A });
  assertClose(x, -A, 1e-12);
  assertClose(F, k * A, 1e-12);
});

// ---------- Bordes (B4) : conservation aux extrêmes --------------
test('B4 PENDULE θ₀ = 5° : Éc + Ep = E (tol 1e-9) sur tout le cycle', () => {
  for (const f of PHASES) {
    const { theta } = pendState(f * Tp, { L, theta0: 5 });
    const { Ep, E, Ec } = pendEnergy({ L, m, theta0: 5, theta });
    assertClose(Ec + Ep, E, 1e-9, `pendule 5°, t = ${f}T`);
  }
});

test('B4 PENDULE θ₀ = 75° : Éc + Ep = E (tol 1e-9) sur tout le cycle', () => {
  for (const f of PHASES) {
    const { theta } = pendState(f * Tp, { L, theta0: 75 });
    const { Ep, E, Ec } = pendEnergy({ L, m, theta0: 75, theta });
    assertClose(Ec + Ep, E, 1e-9, `pendule 75°, t = ${f}T`);
  }
});

test('B4 RESSORT A = 0,02 m : Éc + Ep = E (tol 1e-9) sur tout le cycle', () => {
  for (const f of PHASES) {
    const { x } = springState(f * Ts, { k, m: ms, A: 0.02 });
    const { Ep, E, Ec } = springEnergy({ k, x, A: 0.02 });
    assertClose(Ec + Ep, E, 1e-9, `ressort A = 0,02 m, t = ${f}T`);
  }
});

test('B4 RESSORT A = 0,25 m : Éc + Ep = E (tol 1e-9) sur tout le cycle', () => {
  for (const f of PHASES) {
    const { x } = springState(f * Ts, { k, m: ms, A: 0.25 });
    const { Ep, E, Ec } = springEnergy({ k, x, A: 0.25 });
    assertClose(Ec + Ep, E, 1e-9, `ressort A = 0,25 m, t = ${f}T`);
  }
});

// ---------- Robustesse de la saisie (G8/A2) -----------------------
const R_L = { min: 0.3, max: 2.7 };

test('parseAndClamp("9999") → 2,7 (clamp max)', () =>
  assertEq(parseAndClamp('9999', R_L), 2.7));
test('parseAndClamp("-5") → 0,3 (clamp min)', () =>
  assertEq(parseAndClamp('-5', R_L), 0.3));
test('parseAndClamp("") → null (on garde l’ancienne valeur)', () =>
  assertEq(parseAndClamp('', R_L), null));
test('parseAndClamp("abc") → null', () =>
  assertEq(parseAndClamp('abc', R_L), null));
test('parseAndClamp("1,2") → 1,2 (virgule française)', () =>
  assertEq(parseAndClamp('1,2', R_L), 1.2));
test('parseAndClamp(1.5) → 1,5 (nombre passe tel quel)', () =>
  assertEq(parseAndClamp(1.5, R_L), 1.5));

finish();
