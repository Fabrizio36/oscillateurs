// ============================================================
// Tests des helpers purs de js/app.js — Task 11 (wiring)
// Exécuter : node test/app.test.mjs
//
// TDD strict : ce fichier est écrit AVANT l'implémentation —
// le placeholder js/app.js (1 ligne) ne fournit aucun export,
// d'où la sortie RED initiale.
//
// Contrat (brief T11, tranchage 2) :
//  - clampDt = dt => Math.min(dt, 0.1)           (dt borné 100 ms, plan A4)
//  - tForPos = (pos, T) => (pos / 360) * T        (D14 : t = pos/360·T)
//  - buildSnap(pend, spr) → { pend: {L, theta0, m, pos},
//                              spr:  {k, m, A, pos} }
//    (contrat snap de js/exercises.js, docstring exerciseCheck)
//
// La partie DOM (onglets, boucle rAF, bascule FR/EN, UI exercices)
// se vérifie au navigateur (manuel T11, automatisé T12).
// ============================================================
import { test, assert, assertEq, assertClose, finish } from './_harness.mjs';
import { clampDt, tForPos, buildSnap } from '../js/app.js';
import { exerciseCheck } from '../js/exercises.js';

// ---------- 1. Import Node sans crash (helpers exportés) -------
test('import Node sans crash — les 3 helpers sont exportés en tête', () => {
  assertEq(typeof clampDt, 'function');
  assertEq(typeof tForPos, 'function');
  assertEq(typeof buildSnap, 'function');
});

// ---------- 2. clampDt ------------------------------------------
test('clampDt : bornée à 100 ms, transparente en dessous', () => {
  assertClose(clampDt(0.2), 0.1);
  assertClose(clampDt(0.1), 0.1);
  assertClose(clampDt(0.016), 0.016);
});

// ---------- 3. tForPos (D14) -------------------------------------
test('tForPos : 0 → 0, 180 → T/2, 359 → 359·T/360', () => {
  assertClose(tForPos(0, 2), 0);
  assertClose(tForPos(180, 2), 1);
  assertClose(tForPos(359, 2), (359 / 360) * 2);
});

test('tForPos : strictement croissant sur 0–359', () => {
  let prev = -Infinity;
  for (let pos = 0; pos <= 359; pos++) {
    const t = tForPos(pos, 2);
    assert(t > prev, `tForPos(${pos}) doit être strictement > tForPos(${pos - 1})`);
    prev = t;
  }
});

test('tForPos : t proportionnel à T (indépendant de ω — D14)', () => {
  // Même pos, deux T différents → t proportionnel à T.
  assertClose(tForPos(90, 4), tForPos(90, 2) * 2);
  assertClose(tForPos(120, 3), tForPos(120, 1.5) * 2);
  assertClose(tForPos(300, 6), tForPos(300, 2) * 3);
});

// ---------- 4. buildSnap ------------------------------------------
const P = { L: 1.2, theta0: 40, m: 0.7, pos: 90 };
const S = { k: 20, m: 0.3, A: 0.2, pos: 270 };

test('buildSnap : forme exacte attendue par exerciseCheck', () => {
  const snap = buildSnap(P, S);
  assertEq(Object.keys(snap.pend).join(','), 'L,theta0,m,pos');
  assertEq(Object.keys(snap.spr).join(','), 'k,m,A,pos');
  assertEq(snap.pend.L, 1.2);
  assertEq(snap.pend.theta0, 40);
  assertEq(snap.pend.m, 0.7);
  assertEq(snap.pend.pos, 90);
  assertEq(snap.spr.k, 20);
  assertEq(snap.spr.m, 0.3);
  assertEq(snap.spr.A, 0.2);
  assertEq(snap.spr.pos, 270);
});

test('buildSnap : cohérence inter-modules (exerciseCheck E3, spr.pos=270)', () => {
  assertEq(exerciseCheck('E3', buildSnap(P, S)), 'ok');
});

// ---------- 5. Stabilité (fonctions pures, sans état) -------------
test('stabilité : 3 appels consécutifs strictement égaux', () => {
  assertEq(clampDt(0.2), clampDt(0.2));
  assertEq(clampDt(0.2), clampDt(0.2));
  assertEq(tForPos(180, 2), tForPos(180, 2));
  assertEq(tForPos(180, 2), tForPos(180, 2));
  const a = buildSnap(P, S);
  const b = buildSnap(P, S);
  const c = buildSnap(P, S);
  assertEq(JSON.stringify(a), JSON.stringify(b));
  assertEq(JSON.stringify(b), JSON.stringify(c));
});

finish();
