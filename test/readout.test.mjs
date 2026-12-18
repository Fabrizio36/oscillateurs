// ============================================================
// Tests du module de lecture pédagogique — partie pure (js/readout.js) — Task 7
// Exécuter : node test/readout.test.mjs
//
// Contrat (plan L.384–405) :
//   - phase({x, A, xIsPosMax}) pur : r = x/A ∈ [−1 ; 1] (A = 0 → r = 0) ;
//     |r| > 0,95 → 'extreme' · |r| < 0,05 → 'equilibrium' · sinon 'converting' ;
//   - renderReadout(box, phaseKey) : rendu DOM (t('readout.' + phaseKey)
//     + pastille colorée) — testé navigateur en Tâche 12, pas ici.
// ============================================================
import { phase } from '../js/readout.js';
import { test, assertEq, finish } from './_harness.mjs';

// ---------- extrêmes : |x/A| > 0,95 ----------
test('phase({x: 0.15, A: 0.15}) → "extreme" (r = 1)', () => {
  assertEq(phase({ x: 0.15, A: 0.15 }), 'extreme', 'phase');
});

test('phase({x: -0.15, A: 0.15}) → "extreme" (r = −1, signe indifférent)', () => {
  assertEq(phase({ x: -0.15, A: 0.15 }), 'extreme', 'phase');
});

test('phase({x: 0.143, A: 0.15}) → "extreme" (r ≈ 0,9533 > 0,95 — borne haute)', () => {
  assertEq(phase({ x: 0.143, A: 0.15 }), 'extreme', 'phase');
});

// ---------- équilibre : |x/A| < 0,05 ----------
test('phase({x: 0, A: 0.15}) → "equilibrium" (r = 0)', () => {
  assertEq(phase({ x: 0, A: 0.15 }), 'equilibrium', 'phase');
});

test('phase({x: 0, A: 0}) → "equilibrium" (A = 0 : pas de division par zéro)', () => {
  assertEq(phase({ x: 0, A: 0 }), 'equilibrium', 'phase');
});

// ---------- conversion : 0,05 ≤ |x/A| ≤ 0,95 ----------
test('phase({x: 0.05, A: 0.15}) → "converting" (r ≈ 0,33)', () => {
  assertEq(phase({ x: 0.05, A: 0.15 }), 'converting', 'phase');
});

test('phase({x: 0.142, A: 0.15}) → "converting" (r ≈ 0,9467 < 0,95 — borne basse)', () => {
  assertEq(phase({ x: 0.142, A: 0.15 }), 'converting', 'phase');
});

finish();
