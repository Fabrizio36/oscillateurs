// js/exercises.js — Exercices E1–E9 : données + logique de check (T10).
// Module pur, sans DOM (importable sous Node et navigateur) :
// unique import = pendPeriod depuis physics.js (source unique, D11).
// Les `text` sont des clés i18n résolues par T11 via t(text).

import { pendPeriod } from './physics.js';

export const EXERCISES = [
  { id: 'E1', type: 'pendulum', text: 'ex.E1', check: 'E1' },
  { id: 'E2', type: 'spring',   text: 'ex.E2', check: 'E2' },
  { id: 'E3', type: 'spring',   text: 'ex.E3', check: 'E3' },
  { id: 'E4', type: 'spring',   text: 'ex.E4', check: 'E4' },
  { id: 'E5', type: 'pendulum', text: 'ex.E5', check: 'E5' },
  { id: 'E6', type: 'spring',   text: 'ex.E6', check: 'E6' },
  { id: 'E7', type: 'both',     text: 'ex.E7', check: 'reflect' },
  { id: 'E8', type: 'both',     text: 'ex.E8', check: 'reflect' },
  { id: 'E9', type: 'pendulum', text: 'ex.E9', check: 'E9' },
];

// Tolérance pédagogique : la grille du curseur peut produire
// 0.15000000000000002 — sans ε, une bonne réponse serait « ko ».
const EPS = 1e-9;

/**
 * Évalue un check d'exercice.
 * @param {string} check — 'E1'–'E9' ou 'reflect' ; inconnu → throw
 * @param {object} snap — { pend: { L, theta0, m, pos }, spr: { k, m, A, pos } }
 * @returns {'ok' | 'ko' | 'reflect'}
 */
export function exerciseCheck(check, snap) {
  switch (check) {
    // E1 (pendule) : L > 1,00 ET θ₀ > 30°
    case 'E1':
      return (snap.pend.L > 1 + EPS && snap.pend.theta0 > 30 + EPS) ? 'ok' : 'ko';
    // E2 (ressort) : A ≠ 0,15 ET (m ≠ 0,50 OU k ≠ 10)
    case 'E2': {
      const s = snap.spr;
      const ok = Math.abs(s.A - 0.15) > EPS
        && (Math.abs(s.m - 0.5) > EPS || Math.abs(s.k - 10) > EPS);
      return ok ? 'ok' : 'ko';
    }
    // E3 (ressort, position) : pos ∈ {90, 270} (x = 0)
    case 'E3':
      return (snap.spr.pos === 90 || snap.spr.pos === 270) ? 'ok' : 'ko';
    // E4 (ressort, position) : pos ≤ 1 ou pos ≥ 359 (x = +A)
    case 'E4':
      return (snap.spr.pos <= 1 || snap.spr.pos >= 359) ? 'ok' : 'ko';
    // E5 (pendule) : T = pendPeriod(L) ∈ [2,95 ; 3,05] s (L ≈ 2,24 m)
    case 'E5': {
      const T = pendPeriod(snap.pend.L);
      return (T >= 2.95 - EPS && T <= 3.05 + EPS) ? 'ok' : 'ko';
    }
    // E6 (ressort, k fixé à 10) : k = 10 ET m ∈ [0,24 ; 0,27] kg (T ≈ 1,00 s)
    case 'E6': {
      const s = snap.spr;
      const ok = Math.abs(s.k - 10) <= EPS
        && s.m >= 0.24 - EPS && s.m <= 0.27 + EPS;
      return ok ? 'ok' : 'ko';
    }
    // E7/E8 : exercices d'observation, pas de réponse unique (B7)
    case 'E7':
    case 'E8':
    case 'reflect':
      return 'reflect';
    // E9 (pendule) : m ≠ 0,50 kg (T invariance à observer)
    case 'E9':
      return Math.abs(snap.pend.m - 0.5) > EPS ? 'ok' : 'ko';
    default:
      throw new Error('check inconnu : ' + check);
  }
}
