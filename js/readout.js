// js/readout.js — Lecture pédagogique de l'instant (Tâche 7).
//
// G5 : une phrase de l'état de l'oscillateur à l'instant t (extrême /
//      équilibre / conversion Ep ↔ Ec) — la catégorie de phase est déduite
//      de la position relative r = x/A, jamais du temps.
//
// A4 : pastille colorée via la source unique COLORS (js/render.js, B8) —
//      extrême → Ep (orange) · équilibre → Éc (bleu) · conversion → v (vert).
//
// Partie pure (phase) : testée Node (test/readout.test.mjs).
// Rendu DOM (renderReadout) : testé navigateur en Tâche 12.
// i18n (B4) : phrase = t('readout.' + phaseKey) — clés déjà présentes
// dans DICTS (T4, plan L.306–308).
import { t } from './i18n.js';
import { COLORS } from './render.js';

// ---------- Partie pure (testée Node) --------------------------

/**
 * Catégorie de phase à l'instant t, d'après la position relative x/A.
 * @param {{x: number, A: number, xIsPosMax?: boolean}} _
 * @returns {'extreme' | 'equilibrium' | 'converting'}
 */
export function phase({ x, A, xIsPosMax = false }) { // pur : x/A ∈ [−1, 1]
  const r = A > 0 ? x / A : 0;
  if (Math.abs(r) > 0.95) return 'extreme';
  if (Math.abs(r) < 0.05) return 'equilibrium';
  return 'converting';
}

// ---------- Rendu DOM (testé navigateur, Tâche 12) -------------

// Couleur de la pastille par phase (source unique COLORS, B8) :
//   extrême   → Ep max (orange) · équilibre → Éc max (bleu) ·
//   conversion → énergie en mouvement (vert).
const DOT_COLORS = {
  extreme: COLORS.ep,
  equilibrium: COLORS.ec,
  converting: COLORS.v,
};

/**
 * Rend la lecture de l'instant dans `box` : pastille colorée + phrase.
 * DOM uniquement (document n'est touché que là) — Node-safe à l'import.
 * @param {Element} box — <p id="readout-pendulum|spring" class="readout">
 * @param {'extreme' | 'equilibrium' | 'converting'} phaseKey
 */
export function renderReadout(box, phaseKey) {
  while (box.firstChild) box.removeChild(box.firstChild);

  const dot = document.createElement('span');
  dot.className = 'readout-dot';
  dot.style.backgroundColor = DOT_COLORS[phaseKey] || COLORS.v;

  const text = document.createElement('span');
  text.className = 'readout-text';
  text.textContent = t('readout.' + phaseKey);

  box.appendChild(dot);
  box.appendChild(text);
}
