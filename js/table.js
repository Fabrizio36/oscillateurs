// js/table.js — Table de correspondance pendule ↔ ressort (Tâche 8).
//
// G6/D16 : face à face des grandeurs des deux oscillateurs :
//   Position, ω, T, force de rappel, énergie — formules et valeurs.
//
// Source unique (ruling T6 M1) : toutes les valeurs numériques sont
// calculées par js/physics.js (ω, T, E via pendEnergy/springEnergy) —
// jamais de formule recalculée ici. Formats via fmt/fmtE (i18n.js).
//
// i18n (B4) : seules les étiquettes passent par t() (clés table.*
// déjà présentes dans DICTS, T4). D17 : formules et unités neutres
// FR/EN — θ, ω, T, F, E, s⁻¹, m, J, √, ½ ne changent pas de langue.
//
// Rendu DOM : 6 <tr> (1 en-tête + 5 données) × 3 cellules + <caption>.
// Idempotent : re-appeler renderTable sur la même <table> nettoie et
// re-rend (contrat de rafraîchissement, brief T8) — pas d'accumulation.
// Node-safe à l'import (document n'est touché que dans renderTable).
import { t, fmt, fmtE } from './i18n.js';
import {
  pendOmega, pendPeriod, springOmega, springPeriod,
  pendEnergy, springEnergy,
} from './physics.js';

/**
 * Rend la table de correspondance dans `table` (<table id="table">).
 * Idempotent : le contenu précédent est entièrement remplacé.
 * @param {Element} table — <table>
 * @param {{pend: {L: number, theta0: number, m: number},
 *          spr:  {k: number, m: number, A: number}}} _
 */
export function renderTable(table, { pend, spr }) {
  // Nettoyage (idempotence) : copie avant iteration (children est vivant).
  for (const child of [...table.children]) table.removeChild(child);

  const cap = document.createElement('caption');
  cap.textContent = t('table.title');
  table.appendChild(cap);

  const mk = (tag, text) => {
    const el = document.createElement(tag);
    el.textContent = text;
    return el;
  };
  const row = (label, pendule, ressort) => {
    const tr = document.createElement('tr');
    tr.appendChild(mk('th', label));
    tr.appendChild(mk('td', pendule));
    tr.appendChild(mk('td', ressort));
    table.appendChild(tr);
  };
  const head = (a, b, c) => {
    const tr = document.createElement('tr');
    tr.appendChild(mk('th', a));
    tr.appendChild(mk('th', b));
    tr.appendChild(mk('th', c));
    table.appendChild(tr);
  };

  // En-tête (1re colonne volontairement vide : pas de clé i18n « grandeur »
  // et B4 interdit de nouvelles clés).
  head('', t('table.col.pendulum'), t('table.col.spring'));

  // 1 — Position : θ (max θ₀) / x (max A).
  row(t('table.row.pos'),
    `θ (max θ₀ = ${fmt(pend.theta0, 0)}°)`,
    `x (max A = ${fmt(spr.A, 2)} m)`);

  // 2 — Fréquence angulaire (libellé « ω² » via t, valeurs ω en s⁻¹).
  row(t('table.row.omega'),
    `√(g/L) = ${fmt(pendOmega(pend.L), 2)} s⁻¹`,
    `√(k/m) = ${fmt(springOmega(spr.k, spr.m), 2)} s⁻¹`);

  // 3 — Période T.
  row(t('table.row.T'),
    `2π√(L/g) = ${fmt(pendPeriod(pend.L), 2)} s`,
    `2π√(m/k) = ${fmt(springPeriod(spr.k, spr.m), 2)} s`);

  // 4 — Force de rappel : formules uniquement (valeurs instables en t).
  row(t('table.row.force'),
    'F ≈ −mg θ (tangentiel)',
    'F = −kx');

  // 5 — Énergie E : constants par construction (physics.js), formatées fmtE.
  row(t('table.row.energy'),
    `mgL(1−cos θ₀) = ${fmtE(pendEnergy({ ...pend, theta: 0 }).E)}`,
    `½kA² = ${fmtE(springEnergy({ k: spr.k, x: spr.A, A: spr.A }).E)}`);
}
