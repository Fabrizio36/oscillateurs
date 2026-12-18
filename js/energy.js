// js/energy.js — Barres d'énergie + équations horaires numériques (Tâche 6).
//
// G2 : barres Éc (bleue) / Ep (orange) proportionnelles à E_tot + valeurs
//      numériques (fmtE) + rappel « Éc + Ep = E_tot = constante ».
// G4 : équations horaires avec θ₀ / A, ω, T, v_max, E numérisés.
// A4 : code couleur contractuel — Éc #0071e3 (bleu), Ep #ff9f0a (orange),
//      source unique = COLORS (js/render.js, B8).
//
// Partie pure (barPercents, vMaxPend, vMaxSpring) : testée Node
// (test/energy.test.mjs). Rendu DOM (renderEnergy, renderEquations) :
// testé navigateur en Tâche 12.
import { G, rad, pendOmega, pendPeriod, springOmega, springPeriod, pendEnergy, springEnergy } from './physics.js';
import { t, fmt, fmtE } from './i18n.js';
import { COLORS } from './render.js';

// ---------- Partie pure (testée Node) --------------------------

// Proportions [0 ; 100] des barres Éc/Ep ; E = 0 → {ec: 0, ep: 0} (pas de NaN).
export function barPercents(E, Ec, Ep) {
  if (E <= 0) return { ec: 0, ep: 0 };
  const cl = (v) => Math.max(0, Math.min(100, (v / E) * 100));
  return { ec: cl(Ec), ep: cl(Ep) };
}

// v_max du pendule — formule contractuelle T6 (brief) : |sin θ₀| · √(G/L)
// (L en m, theta0 en degrés) ; G importé de physics.js, jamais 9,81 en dur.
export const vMaxPend = ({ L, theta0 }) => Math.abs(Math.sin(rad(theta0))) * Math.sqrt(G / L);

// v_max du ressort : A · √(k/m) (m/s).
export const vMaxSpring = (k, m, A) => A * Math.sqrt(k / m);

// ---------- Rendu DOM (testé navigateur, Tâche 12) -------------

function el(tag, attrs = {}, text) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text != null) e.textContent = text;
  return e;
}

// Panneau énergie : 2 barres (Éc bleue, Ep orange) + valeurs fmtE + E_tot + phrase
// de conservation (data-i18n, clés existantes — R3 : aucune nouvelle clé).
export function renderEnergy(box, { Ec, Ep, E }) {
  box.textContent = '';
  const { ec, ep } = barPercents(E, Ec, Ep);
  const rows = [
    [t('energy.ec'), ec, fmtE(Ec), COLORS.ec],
    [t('energy.ep'), ep, fmtE(Ep), COLORS.ep],
  ];
  for (const [label, pct, val, color] of rows) {
    const fill = el('div', { class: 'energy-fill', style: `width:${pct.toFixed(1)}%`, 'aria-hidden': 'true' });
    fill.style.background = color;
    const bar = el('div', { class: 'energy-bar' });
    bar.appendChild(fill);
    const row = el('div', { class: 'energy-row' });
    row.append(
      el('span', { class: 'energy-label' }, label),
      bar,
      el('span', { class: 'energy-value' }, val)
    );
    box.appendChild(row);
  }
  box.appendChild(el('div', { class: 'energy-total' }, `${t('energy.total')} : ${fmtE(E)}`));
  box.appendChild(el('div', { class: 'energy-conservation', 'data-i18n': 'energy.conservation' }, t('energy.conservation')));
}

// Équations horaires numériquées (G4/D6) :
//   pendule : θ(t) = θ₀·cos(ωt) ; ressort : x(t) = A·cos(ωt) ;
//   puis T, v_max et E (fmtE) — ω/T via physics.js (pas de recalcul),
//   v_max via vMaxPend/vMaxSpring, E cohérent avec physics.js.
export function renderEquations(box, type, params) {
  box.textContent = '';
  const isPend = type === 'pendulum';
  const w = isPend ? pendOmega(params.L) : springOmega(params.k, params.m);
  const T = isPend ? pendPeriod(params.L) : springPeriod(params.k, params.m);
  const vMax = isPend
    ? vMaxPend({ L: params.L, theta0: params.theta0 })
    : vMaxSpring(params.k, params.m, params.A);
  const E = isPend
    ? pendEnergy({ L: params.L, m: params.m, theta0: params.theta0, theta: rad(params.theta0) }).E
    : springEnergy({ k: params.k, A: params.A, x: params.A }).E;
  const amp = isPend ? `${fmt(params.theta0)}°` : `${fmt(params.A)} m`;
  const eq = isPend ? `θ(t) = ${amp} · cos(${fmt(w)}·t)` : `x(t) = ${amp} · cos(${fmt(w)}·t)`;
  for (const line of [eq, `T = ${fmt(T)} s`, `v_max = ${fmt(vMax)} m/s`, `E = ${fmtE(E)}`]) {
    box.appendChild(el('div', { class: 'equation' }, line));
  }
}
