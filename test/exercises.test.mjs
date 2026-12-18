// ============================================================
// Tests du module exercices E1–E9 (js/exercises.js) — Task 10
// Exécuter : node test/exercises.test.mjs
//
// Contrat (brief T10, tranchages orchestrateur) :
//   - EXERCISES : 9 entrées { id, type, text, check }
//     · ids 'E1'–'E9' dans l'ordre, text = clés i18n 'ex.E1'–'ex.E9'
//     · type : pendulum (E1, E5, E9), spring (E2, E3, E4, E6), both (E7, E8)
//     · check = l'id pour E1–E6/E9, 'reflect' pour E7/E8
//   - exerciseCheck(check, snap) → 'ok' | 'ko' | 'reflect'
//     · check inconnu → throw Error('check inconnu : ' + check)
//     · 'E7' / 'E8' / 'reflect' → toujours 'reflect'
//     · ε = 1e-9 sur toutes les comparaisons flottantes
//     · snapshot = { pend: { L, theta0, m, pos }, spr: { k, m, A, pos } }
//     · module pur : import unique pendPeriod depuis physics.js
// ============================================================
import { test, assert, assertEq, finish } from './_harness.mjs';
import { EXERCISES, exerciseCheck } from '../js/exercises.js';

// ---------- Fixture (défauts D2, brief T10) ---------------------
function snap({ pend = {}, spr = {} } = {}) {
  return {
    pend: { L: 1.0, theta0: 30, m: 0.5, pos: 0, ...pend },
    spr:  { k: 10, m: 0.5, A: 0.15, pos: 0, ...spr },
  };
}

// ---------- 1. Structure EXERCISES -------------------------------
test('EXERCISES : 9 entrées, ids E1–E9 dans l’ordre', () => {
  assertEq(EXERCISES.length, 9, '9 entrées');
  const ids = EXERCISES.map((e) => e.id);
  const attendu = ['E1', 'E2', 'E3', 'E4', 'E5', 'E6', 'E7', 'E8', 'E9'];
  ids.forEach((id, i) => assertEq(id, attendu[i], `id[${i}]`));
});

test('EXERCISES : text = clés i18n ex.E1–ex.E9', () => {
  EXERCISES.forEach((e) => assertEq(e.text, 'ex.' + e.id, `text de ${e.id}`));
});

test('EXERCISES : type = pendulum (E1, E5, E9), spring (E2, E3, E4, E6), both (E7, E8)', () => {
  const types = Object.fromEntries(EXERCISES.map((e) => [e.id, e.type]));
  assertEq(types.E1, 'pendulum', 'E1');
  assertEq(types.E5, 'pendulum', 'E5');
  assertEq(types.E9, 'pendulum', 'E9');
  assertEq(types.E2, 'spring', 'E2');
  assertEq(types.E3, 'spring', 'E3');
  assertEq(types.E4, 'spring', 'E4');
  assertEq(types.E6, 'spring', 'E6');
  assertEq(types.E7, 'both', 'E7');
  assertEq(types.E8, 'both', 'E8');
});

test('EXERCISES : check = id (E1–E6, E9), « reflect » (E7, E8)', () => {
  const checks = Object.fromEntries(EXERCISES.map((e) => [e.id, e.check]));
  ['E1', 'E2', 'E3', 'E4', 'E5', 'E6', 'E9'].forEach((id) => assertEq(checks[id], id, `check de ${id}`));
  assertEq(checks.E7, 'reflect', 'check de E7');
  assertEq(checks.E8, 'reflect', 'check de E8');
});

// ---------- 2. E1 (pendule) : L > 1,00 ET θ₀ > 30° ----------------
test('E1 : (L=1,2, θ₀=40) → ok', () => {
  assertEq(exerciseCheck('E1', snap({ pend: { L: 1.2, theta0: 40 } })), 'ok');
});
test('E1 : (L=1,0, θ₀=40) → ko (L = défaut)', () => {
  assertEq(exerciseCheck('E1', snap({ pend: { L: 1.0, theta0: 40 } })), 'ko');
});
test('E1 : (L=1,2, θ₀=30) → ko (θ₀ = défaut)', () => {
  assertEq(exerciseCheck('E1', snap({ pend: { L: 1.2, theta0: 30 } })), 'ko');
});

// ---------- 3. E2 (ressort) : A ≠ 0,15 ET (m ≠ 0,50 OU k ≠ 10) ----
test('E2 : (A=0,2, m=0,6, k=10) → ok', () => {
  assertEq(exerciseCheck('E2', snap({ spr: { A: 0.2, m: 0.6 } })), 'ok');
});
test('E2 : (A=0,15, m=0,6, k=10) → ko (A = défaut)', () => {
  assertEq(exerciseCheck('E2', snap({ spr: { A: 0.15, m: 0.6 } })), 'ko');
});
test('E2 : (A=0,2, m=0,5, k=10) → ko (m ET k = défauts)', () => {
  assertEq(exerciseCheck('E2', snap({ spr: { A: 0.2, m: 0.5, k: 10 } })), 'ko');
});
test('E2 : (A=0,2, m=0,5, k=20) → ok (k modifié)', () => {
  assertEq(exerciseCheck('E2', snap({ spr: { A: 0.2, m: 0.5, k: 20 } })), 'ok');
});

// ---------- 4. E3 (ressort, position) : pos ∈ {90, 270} ----------
test('E3 : pos=90 → ok · pos=270 → ok · pos=0 → ko · pos=45 → ko', () => {
  assertEq(exerciseCheck('E3', snap({ spr: { pos: 90 } })), 'ok');
  assertEq(exerciseCheck('E3', snap({ spr: { pos: 270 } })), 'ok');
  assertEq(exerciseCheck('E3', snap({ spr: { pos: 0 } })), 'ko');
  assertEq(exerciseCheck('E3', snap({ spr: { pos: 45 } })), 'ko');
});

// ---------- 5. E4 (ressort, position) : pos ≤ 1 ou pos ≥ 359 ------
test('E4 : pos=0 → ok · pos=1 → ok · pos=359 → ok · pos=180 → ko', () => {
  assertEq(exerciseCheck('E4', snap({ spr: { pos: 0 } })), 'ok');
  assertEq(exerciseCheck('E4', snap({ spr: { pos: 1 } })), 'ok');
  assertEq(exerciseCheck('E4', snap({ spr: { pos: 359 } })), 'ok');
  assertEq(exerciseCheck('E4', snap({ spr: { pos: 180 } })), 'ko');
});

// ---------- 6. E5 (pendule) : T ∈ [2,95 ; 3,05] s -----------------
test('E5 : L=2,24 → ok · L=1,0 → ko · L=0,5 → ko · L=2,2 → ok', () => {
  assertEq(exerciseCheck('E5', snap({ pend: { L: 2.24 } })), 'ok');
  assertEq(exerciseCheck('E5', snap({ pend: { L: 1.0 } })), 'ko');
  assertEq(exerciseCheck('E5', snap({ pend: { L: 0.5 } })), 'ko');
  assertEq(exerciseCheck('E5', snap({ pend: { L: 2.2 } })), 'ok');
});

// ---------- 7. E6 (ressort) : k = 10 ET m ∈ [0,24 ; 0,27] ---------
test('E6 : (k=10, m=0,253) → ok · (k=10, m=0,5) → ko · (k=20, m=0,253) → ko', () => {
  assertEq(exerciseCheck('E6', snap({ spr: { k: 10, m: 0.253 } })), 'ok');
  assertEq(exerciseCheck('E6', snap({ spr: { k: 10, m: 0.5 } })), 'ko');
  assertEq(exerciseCheck('E6', snap({ spr: { k: 20, m: 0.253 } })), 'ko');
});
test('E6 : bornes — (k=10, m=0,24) → ok · (k=10, m=0,27) → ok · (k=10, m=0,23) → ko', () => {
  assertEq(exerciseCheck('E6', snap({ spr: { k: 10, m: 0.24 } })), 'ok');
  assertEq(exerciseCheck('E6', snap({ spr: { k: 10, m: 0.27 } })), 'ok');
  assertEq(exerciseCheck('E6', snap({ spr: { k: 10, m: 0.23 } })), 'ko');
});

// ---------- 8. E7/E8 : toujours « reflect » ------------------------
test('E7/E8 : tout snapshot → « reflect » (via E7, E8 et « reflect »)', () => {
  for (const check of ['E7', 'E8', 'reflect']) {
    assertEq(exerciseCheck(check, snap()), 'reflect', `check=${check} snapshot défauts`);
    assertEq(exerciseCheck(check, snap({ pend: { L: 2.2, theta0: 60 }, spr: { A: 0.2, m: 0.8, pos: 90 } })),
      'reflect', `check=${check} snapshot modifié`);
  }
});

// ---------- 9. E9 (pendule) : m ≠ 0,50 kg --------------------------
test('E9 : m=1,0 → ok · m=0,5 → ko', () => {
  assertEq(exerciseCheck('E9', snap({ pend: { m: 1.0 } })), 'ok');
  assertEq(exerciseCheck('E9', snap({ pend: { m: 0.5 } })), 'ko');
});

// ---------- 10. Check inconnu → throw -------------------------------
test('check inconnu : « E42 » lève une Error (message = « check inconnu : E42 »)', () => {
  let threw = null;
  try { exerciseCheck('E42', snap()); } catch (e) { threw = e; }
  assert(threw instanceof Error, 'une Error est levée');
  assertEq(threw && threw.message, 'check inconnu : E42', 'message exact');
});

// ---------- 11. Flottants (ε = 1e-9) --------------------------------
test('ε : E2 avec A = 0,15 + 1e-12 → ko (considéré égal au défaut)', () => {
  assertEq(exerciseCheck('E2', snap({ spr: { A: 0.15 + 1e-12, m: 0.6 } })), 'ko');
});
test('ε : E9 avec m = 0,5 + 1e-12 → ko (considéré égal au défaut)', () => {
  assertEq(exerciseCheck('E9', snap({ pend: { m: 0.5 + 1e-12 } })), 'ko');
});

// ---------- 12. Retour : strictement « ok » | « ko » | « reflect » --
test('tous les retours sont strictement « ok », « ko » ou « reflect » (identité de chaîne)', () => {
  const autorises = ['ok', 'ko', 'reflect'];
  const checks = ['E1', 'E2', 'E3', 'E4', 'E5', 'E6', 'E7', 'E8', 'reflect', 'E9'];
  const snapshots = [
    snap(),
    snap({ pend: { L: 1.2, theta0: 40 } }),
    snap({ pend: { L: 2.24, m: 1.0 } }),
    snap({ spr: { A: 0.2, m: 0.6, pos: 90 } }),
    snap({ spr: { k: 10, m: 0.253 } }),
    snap({ spr: { pos: 359 } }),
  ];
  for (const check of checks) {
    for (const s of snapshots) {
      const r = exerciseCheck(check, s);
      assert(autorises.includes(r), `retour « ${String(r)} » pour ${check}`);
      assertEq(typeof r, 'string', 'type string');
    }
  }
});

finish();
