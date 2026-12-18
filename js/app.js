// js/app.js — Câblage application (T11) : onglets ARIA, boucle rAF (D14),
// bascule FR/EN (applyI18n), exercices E1–E9, tableau de correction.
//
// Architecture :
// - Helpers purs (aucun DOM) exportés en tête de fichier → testables sous
//   Node : clampDt, tForPos, buildSnap.
// - Tout le DOM vit dans main(), appelé seulement si `document` existe :
//   l'import sous Node (test/app.test.mjs) ne doit pas planter.
// - Un seul module écrit sur la simulation ; les renderers (render, energy,
//   readout, table, controls) ne font que du rendu.

import {
  DEFAULTS,
  pendPeriod, springPeriod,
  pendState, pendEnergy,
  springState, springEnergy,
} from './physics.js';
import { attachControls } from './controls.js';
import { renderPendulum, renderSpring } from './render.js';
import { renderEnergy, renderEquations } from './energy.js';
import { phase, renderReadout } from './readout.js';
import { EXERCISES, exerciseCheck } from './exercises.js';
import { renderTable } from './table.js';
import { t, getLang, setLang } from './i18n.js';

// ── Helpers purs (T11, tranchage 2) ───────────────────────────────────────
// Pas de DOM ici : importables et testables sous Node.

export const clampDt = dt => Math.min(dt, 0.1);
export const tForPos = (pos, T) => (pos / 360) * T;
export const buildSnap = (pend, spr) => ({
  pend: { L: pend.L, theta0: pend.theta0, m: pend.m, pos: pend.pos },
  spr: { k: spr.k, m: spr.m, A: spr.A, pos: spr.pos },
});

// ── Câblage (DOM) ──────────────────────────────────────────────────────────

function main() {
  const $ = sel => document.querySelector(sel);

  // ── État (tranchage 7 : clés `pend` / `spr`) ──
  const state = {
    pend: { ...DEFAULTS.pendulum },
    spr: { ...DEFAULTS.spring },
  };
  const pos = { pend: 0, spr: 0 };          // curseur position, degrés (D14)
  const playing = { pend: false, spr: false };
  const tSim = { pend: 0, spr: 0 };         // temps de simulation (s)
  const changed = { pend: false, spr: false };
  const period = key => key === 'pend'
    ? pendPeriod(state.pend.L)
    : springPeriod(state.spr.k, state.spr.m);

  // ── Références DOM ──
  const tabs = [$('#tab-pendulum'), $('#tab-spring'), $('#tab-exercises')];
  const views = {
    pendulum: $('#view-pendulum'),
    spring: $('#view-spring'),
    exercises: $('#view-exercises'),
  };
  const boxes = {
    pend: {
      svg: $('#svg-pendulum'), energy: $('#energy-pendulum'),
      equations: $('#equations-pendulum'), readout: $('#readout-pendulum'),
    },
    spr: {
      svg: $('#svg-spring'), energy: $('#energy-spring'),
      equations: $('#equations-spring'), readout: $('#readout-spring'),
    },
  };
  const banners = { pend: $('#ex-banner-pendulum'), spr: $('#ex-banner-spring') };
  const listEl = $('#ex-list');
  const langBtns = { fr: $('#lang-fr'), en: $('#lang-en') };

  // Tableau de correction : vrai <table> créé dans #corr-table (div, L.60).
  const table = document.createElement('table');
  $('#corr-table').appendChild(table);

  // Bandeaux exercices : consigne + résultat (classes ex-ok / ex-ko / ex-reflect).
  const bannerParts = {};
  for (const key of ['pend', 'spr']) {
    const p = document.createElement('p');
    const res = document.createElement('span');
    res.className = 'ex-result';
    banners[key].append(p, res);
    bannerParts[key] = { p, res };
  }

  let activeTab = 'pendulum';
  let activeEx = null; // exercice actif (ou null)

  // ── Onglets (tranchage 6 : ARIA + flèches) ──
  const tabNames = ['pendulum', 'spring', 'exercises'];
  function selectTab(name) {
    activeTab = name;
    tabs.forEach(btn => {
      const sel = btn.id === `tab-${name}`;
      btn.setAttribute('aria-selected', String(sel));
      btn.tabIndex = sel ? 0 : -1;
    });
    views.pendulum.hidden = name !== 'pendulum';
    views.spring.hidden = name !== 'spring';
    views.exercises.hidden = name !== 'exercises';
    // Changement d'onglet : les deux bandeaux sont masqués (tranchage 9).
    banners.pend.hidden = true;
    banners.spr.hidden = true;
    changed.pend = true;
    changed.spr = true;
  }
  tabs.forEach((btn, i) => {
    btn.addEventListener('click', () => selectTab(tabNames[i]));
    btn.addEventListener('keydown', e => {
      let j = null;
      if (e.key === 'ArrowRight') j = (i + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') j = (i - 1 + tabs.length) % tabs.length;
      if (j === null) return;
      e.preventDefault();
      selectTab(tabNames[j]);
      tabs[j].focus();
    });
  });

  // ── Exercices (tranchage 9) ──
  const exStateKey = ex => ex.type === 'pendulum' ? 'pend'
                   : ex.type === 'spring' ? 'spr' : 'pend'; // 'both' → pendule
  const exTab = key => key === 'pend' ? 'pendulum' : 'spring';

  function showBanner(key, ex, r) {
    bannerParts[key].p.textContent = t(ex.text);
    bannerParts[key].res.textContent = t(
      r === 'ok' ? 'ex.ok' : r === 'ko' ? 'ex.ko' : 'ex.reflect');
    banners[key].classList.remove('ex-ok', 'ex-ko', 'ex-reflect');
    banners[key].classList.add(`ex-${r}`);
    banners[key].hidden = false;
  }
  function computeResult() {
    if (!activeEx) return null;
    return exerciseCheck(activeEx.check, buildSnap(
      { ...state.pend, pos: pos.pend },
      { ...state.spr, pos: pos.spr },
    ));
  }
  function refreshResult() {
    if (!activeEx) return;
    showBanner(exStateKey(activeEx), activeEx, computeResult());
  }
  function enterExercise(idx) {
    const ex = EXERCISES[idx];
    activeEx = ex;
    const key = exStateKey(ex);
    // D15 : l'oscillateur concerné repart sur ses valeurs par défaut.
    Object.assign(state[key], DEFAULTS[ex.type === 'both' ? 'pendulum' : ex.type]);
    pos[key] = 0;
    tSim[key] = 0;
    playing[key] = false;
    selectTab(exTab(key));
    refreshResult();
  }

  const cardTitle = ex => t(ex.text);
  const navEl = document.createElement('div');
  navEl.className = 'ex-nav';
  const prevBtn = document.createElement('button');
  prevBtn.type = 'button';
  prevBtn.className = 'btn';
  prevBtn.dataset.i18n = 'ex.prev';
  const nextBtn = document.createElement('button');
  nextBtn.type = 'button';
  nextBtn.className = 'btn';
  nextBtn.dataset.i18n = 'ex.next';
  navEl.append(prevBtn, nextBtn);
  listEl.appendChild(navEl);
  EXERCISES.forEach((ex, idx) => {
    const card = document.createElement('div');
    card.className = 'ex-card';
    const h3 = document.createElement('h3');
    h3.textContent = cardTitle(ex);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn';
    btn.dataset.i18n = 'ex.do';
    btn.addEventListener('click', () => enterExercise(idx));
    card.append(h3, btn);
    listEl.appendChild(card);
  });
  const cycle = dir => {
    const i = activeEx ? EXERCISES.indexOf(activeEx) : (dir > 0 ? -1 : 0);
    enterExercise((i + dir + EXERCISES.length) % EXERCISES.length);
  };
  prevBtn.addEventListener('click', () => cycle(-1));
  nextBtn.addEventListener('click', () => cycle(1));

  // ── FR/EN (tranchage 8) ──
  // applyI18n : tous les [data-i18n] → t(clé), puis re-régénération de
  // TOUS les textes dynamiques (énergie, équations, readout, table,
  // cartes + bandeau exercices). Aucun état perdu : state/pos/tSim/playing
  // ne bougent pas ; la lecture continue.
  function applyI18n(root) {
    root.querySelectorAll('[data-i18n]').forEach(el => {
      el.textContent = t(el.dataset.i18n);
    });
    renderOsc('pend');
    renderOsc('spr');
    renderTable(table, tableParams());
    listEl.querySelectorAll('.ex-card > h3').forEach((h, i) => {
      h.textContent = cardTitle(EXERCISES[i]);
    });
    if (activeEx && !banners[exStateKey(activeEx)].hidden) refreshResult();
  }
  function syncLangAria(lang) {
    langBtns.fr.setAttribute('aria-pressed', String(lang === 'fr'));
    langBtns.en.setAttribute('aria-pressed', String(lang === 'en'));
  }
  function setLangAndRender(lang) {
    setLang(lang);
    applyI18n(document);
    syncLangAria(lang);
  }
  langBtns.fr.addEventListener('click', () => setLangAndRender('fr'));
  langBtns.en.addEventListener('click', () => setLangAndRender('en'));

  // ── Contrôles (attachControls crée tout le DOM de #controls-*) ──
  const isConcerned = key => activeEx && exStateKey(activeEx) === key;
  function onParamChange(key) {
    changed[key] = true;
    if (isConcerned(key)) refreshResult();
  }
  const controllers = {
    pend: attachControls($('#controls-pendulum'), 'pendulum', state.pend,
      () => onParamChange('pend'),
      b => { playing.pend = b; },
      deg => { pos.pend = deg; if (!playing.pend) tSim.pend = tForPos(deg, period('pend'));
               changed.pend = true; if (isConcerned('pend')) refreshResult(); }),
    spr: attachControls($('#controls-spring'), 'spring', state.spr,
      () => onParamChange('spr'),
      b => { playing.spr = b; },
      deg => { pos.spr = deg; if (!playing.spr) tSim.spr = tForPos(deg, period('spr'));
               changed.spr = true; if (isConcerned('spr')) refreshResult(); }),
  };

  // ── Rendu par oscillateur (pipeline de la tranchage 7) ──
  function renderOsc(key) {
    if (key === 'pend') {
      const { L, theta0, m } = state.pend;
      const { theta, v } = pendState(tSim.pend, { L, theta0 });
      renderPendulum(boxes.pend.svg, { L, theta, v });
      renderEnergy(boxes.pend.energy, pendEnergy({ L, m, theta0, theta }));
      renderEquations(boxes.pend.equations, 'pendulum', { L, theta0, m });
      renderReadout(boxes.pend.readout, phase({ x: theta, A: theta0 }));
    } else {
      const { k, m, A } = state.spr;
      const { x, v, F } = springState(tSim.spr, { k, m, A });
      renderSpring(boxes.spr.svg, { x, A, v, F, m });
      renderEnergy(boxes.spr.energy, springEnergy({ k, x, A }));
      renderEquations(boxes.spr.equations, 'spring', { k, m, A });
      renderReadout(boxes.spr.readout, phase({ x, A }));
    }
  }
  const tableParams = () => ({
    pend: { L: state.pend.L, theta0: state.pend.theta0, m: state.pend.m },
    spr: { k: state.spr.k, m: state.spr.m, A: state.spr.A },
  });

  // ── Boucle rAF (tranchage 7 + D14) ──
  let last = null;
  function frame(now) {
    const dt = last === null ? 0 : clampDt((now - last) / 1000);
    last = now;
    for (const key of ['pend', 'spr']) {
      if (activeTab !== exTab(key)) { changed[key] = false; continue; }
      if (playing[key]) tSim[key] += dt;
      else tSim[key] = tForPos(pos[key], period(key)); // D14 : pas de lecture → t = f(pos)
      if (playing[key] || changed[key]) {
        renderOsc(key);
        controllers[key].sync(state[key]);
        changed[key] = false;
        if (activeEx && playing[key] && !banners[exStateKey(activeEx)].hidden) {
          refreshResult(); // « à chaque frame si le bandeau est visible et qu'on joue »
        }
      }
    }
    if (activeTab === 'exercises') renderTable(table, tableParams());
    requestAnimationFrame(frame);
  }

  // ── Initialisation (ordre de la tranchage 12) ──
  syncLangAria(getLang());
  selectTab('pendulum');                 // onglet par défaut
  applyI18n(document);                   // tous les textes en langue courante
  renderTable(table, tableParams());     // tableau de correction
  renderOsc('pend'); renderOsc('spr');   // premier rendu
  requestAnimationFrame(frame);          // départ de la boucle
}

if (typeof document !== 'undefined') {
  main();
}
