// ============================================================
// Tests du module contrôles (js/controls.js) — Task 9
// Exécuter : node test/controls.test.mjs
//
// Contrat (brief T9, tranchages orchestrateur §1–3) :
//   - attachControls(root, type, state, onChange, onPlay, onPos) → { sync }
//   - state muté EN PLACE (même objet après reset — Object.assign)
//   - 1 ligne <div class="param-row" id="paramrow-<type>-<p>"> par paramètre,
//     dans l'ordre RANGES[type] (pendule : L, theta0, m · ressort : k, m, A) :
//       label data-i18n="param.<p>" (textContent = t(clé) initial)
//       + <input type="range" id="slider-<type>-<p>"> (bornes RANGES,
//         step : L/m/A = 0.01, theta0/k = 1, value initiale = state[p])
//       + <input inputmode="decimal" id="num-<type>-<p>"> (value initiale = fmt(v,2))
//   - curseur input → state + champ = fmt(v,2) + onChange
//   - champ input → parseAndClamp : null → RIEN (pas de state, pas de
//     onChange, jamais de console.error) ; sinon state + curseur + onChange.
//     Le champ n'est JAMAIS réécrit sur input.
//   - champ change/blur : bornée → champ = fmt(clampé,2) + flash (classe
//     .flash, 600 ms) ; dans la plage → rien (pas de flash) ; non bornable
//     → champ restauré sur fmt(state[p],2), pas de flash.
//   - play : clic → onPlay(bool) + aria-pressed + icône/libellé basculés
//   - reset : clic → Object.assign(state, DEFAULTS[type]) + resync + onChange
//   - position : #pos-<type> 0–359 step 1, input → onPos(deg)
//   - sync(newState) : curseurs SEULEMENT, jamais les champs (contrat T11)
//   - pas de NaN (stub DOM qui rejette les attributs non finis)
// ============================================================
import { test, assert, assertEq, finish } from './_harness.mjs';
import { attachControls } from '../js/controls.js';
import { RANGES, DEFAULTS } from '../js/physics.js';
import { t, fmt } from '../js/i18n.js';

// ---------- Stub DOM (pattern T5/T8, étendu : addEventListener, ----------
// ---------- classList, value — rejette NaN/Infinity dans les attributs) ---
function makeEl(tag) {
  const el = { tagName: tag, attributes: {}, children: [], textContent: '',
               value: '', listeners: {}, classes: new Set() };
  el.setAttribute = (name, value) => {
    if (typeof value === 'number' && !Number.isFinite(value)) {
      throw new Error(`NaN/Infinity dans l'attribut ${name} (<${tag}>)`);
    }
    el.attributes[name] = String(value);
  };
  el.appendChild = (child) => { el.children.push(child); return child; };
  el.removeChild = (child) => { const i = el.children.indexOf(child); if (i >= 0) el.children.splice(i, 1); };
  el.addEventListener = (type, handler) => { (el.listeners[type] = el.listeners[type] || []).push(handler); };
  el.classList = {
    add: (c) => { el.classes.add(c); },
    remove: (c) => { el.classes.delete(c); },
    contains: (c) => el.classes.has(c),
  };
  return el;
}
globalThis.document = { createElement: (tag) => makeEl(tag) };

// ---------- Aides ---------------------------------------------------------
const fire = (el, type) => { ((el.listeners && el.listeners[type]) || []).slice().forEach((h) => h()); };

function byId(root, id) {
  const stack = [root];
  while (stack.length) {
    const n = stack.pop();
    for (const c of n.children) {
      if (c.attributes && c.attributes.id === id) return c;
      stack.push(c);
    }
  }
  return null;
}

const paramRows = (root) => root.children.filter((c) => c.attributes.class === 'param-row');

// Espion console.error (B5 : jamais d'erreur console sur saisie invalide).
function spyConsoleError() {
  let n = 0;
  const real = console.error;
  console.error = (...a) => { n++; real(...a); };
  return { count: () => n, restore: () => { console.error = real; } };
}

function setup(type = 'pendulum') {
  const root = makeEl('div');
  const state = { ...DEFAULTS[type] };
  const calls = { change: 0, play: [], pos: [] };
  const handle = attachControls(
    root, type, state,
    () => { calls.change++; },
    (p) => calls.play.push(p),
    (d) => calls.pos.push(d),
  );
  return { root, state, calls, handle };
}

const STEPS = { L: '0.01', theta0: '1', m: '0.01', k: '1', A: '0.01' };

// ---------- 1. Structure pendule -------------------------------------------
test('structure pendule : 3 lignes .param-row (L, theta0, m) — label/curseur/champ', () => {
  const { root, state } = setup('pendulum');
  const rows = paramRows(root);
  assertEq(rows.length, 3, '3 lignes .param-row');
  const params = Object.keys(RANGES.pendulum);
  assertEq(JSON.stringify(params), JSON.stringify(['L', 'theta0', 'm']), 'ordre RANGES.pendulum');
  rows.forEach((row, i) => {
    const p = params[i];
    assertEq(row.attributes.id, `paramrow-pendulum-${p}`, `id ligne ${p}`);
    const [label, slider, num] = row.children;
    assertEq(label.tagName, 'label', `ligne ${p} : 1er enfant <label>`);
    assertEq(label.attributes['data-i18n'], `param.${p}`, `ligne ${p} : data-i18n`);
    assertEq(label.textContent, t(`param.${p}`), `ligne ${p} : libellé t()`);
    assertEq(slider.attributes.type, 'range', `ligne ${p} : <input type=range>`);
    assertEq(slider.attributes.id, `slider-pendulum-${p}`, `ligne ${p} : id curseur`);
    assertEq(slider.attributes.min, String(RANGES.pendulum[p][0]), `ligne ${p} : min`);
    assertEq(slider.attributes.max, String(RANGES.pendulum[p][1]), `ligne ${p} : max`);
    assertEq(slider.attributes.step, STEPS[p], `ligne ${p} : step`);
    assertEq(String(slider.value), String(state[p]), `ligne ${p} : value initiale = défaut`);
    assertEq(num.attributes.inputmode, 'decimal', `ligne ${p} : inputmode=decimal`);
    assertEq(num.attributes.id, `num-pendulum-${p}`, `ligne ${p} : id champ`);
    assertEq(num.value, fmt(state[p], 2), `ligne ${p} : champ = fmt(défaut, 2)`);
  });
});

// ---------- 2. Transport + position -----------------------------------------
test('transport + position : #play (svg, span play), #reset, #pos 0–359 step 1', () => {
  const { root } = setup('pendulum');
  const play = byId(root, 'play-pendulum');
  assert(play, '#play-pendulum présent');
  assertEq(play.attributes.class, 'btn', 'bouton .btn');
  assertEq(play.attributes['aria-pressed'], 'false', 'aria-pressed="false" au repos');
  const svg = play.children.find((c) => c.tagName === 'svg');
  assert(svg, '<svg> dans le bouton play');
  const span = play.children.find((c) => c.attributes && c.attributes['data-i18n'] === 'play');
  assert(span, 'span data-i18n="play"');
  assertEq(span.textContent, t('play'), 'libellé initial t("play")');
  const reset = byId(root, 'reset-pendulum');
  assert(reset && reset.attributes.class === 'btn', '#reset-pendulum .btn');
  const rspan = reset.children.find((c) => c.attributes && c.attributes['data-i18n'] === 'reset');
  assert(rspan && rspan.textContent === t('reset'), 'span data-i18n="reset" + libellé');
  const pos = byId(root, 'pos-pendulum');
  assert(pos, '#pos-pendulum présent');
  assertEq(pos.attributes.min, '0', 'min=0');
  assertEq(pos.attributes.max, '359', 'max=359');
  assertEq(pos.attributes.step, '1', 'step=1');
  const posRow = root.children.find((c) => c.attributes.class === 'pos');
  assert(posRow, 'ligne .pos');
  const plabel = posRow.children.find((c) => c.attributes && c.attributes['data-i18n'] === 'pos.label');
  assert(plabel && plabel.textContent === t('pos.label'), 'label data-i18n="pos.label"');
});

// ---------- 3. Curseur → champ/state ----------------------------------------
test('curseur L → state.L = 2, champ = fmt(2,2), onChange appelé', () => {
  const { root, state, calls } = setup('pendulum');
  const slider = byId(root, 'slider-pendulum-L');
  const num = byId(root, 'num-pendulum-L');
  slider.value = '2.0';
  fire(slider, 'input');
  assertEq(state.L, 2, 'state.L = 2');
  assertEq(num.value, fmt(2, 2), 'champ = fmt(2, 2)');
  assertEq(calls.change, 1, 'onChange appelé');
});

// ---------- 4. Champ → state (clamp + flash) ---------------------------------
test('champ L = "9999" : clamp à 2.7, flash au commit, jamais console.error', () => {
  const spy = spyConsoleError();
  try {
    const { root, state, calls } = setup('pendulum');
    const num = byId(root, 'num-pendulum-L');
    const slider = byId(root, 'slider-pendulum-L');
    const row = byId(root, 'paramrow-pendulum-L');
    num.value = '9999';
    fire(num, 'input');
    assertEq(state.L, 2.7, 'state.L = max (2.7)');
    assertEq(String(slider.value), '2.7', 'curseur = 2.7');
    assertEq(calls.change, 1, 'onChange appelé');
    assertEq(num.value, '9999', 'champ JAMAIS réécrit sur input');
    assert(!row.classList.contains('flash'), 'pas de flash sur input');
    fire(num, 'change');
    assertEq(num.value, fmt(2.7, 2), 'champ = fmt(2.7, 2) après change');
    assert(row.classList.contains('flash'), 'classe .flash présente sur la ligne');
    assertEq(spy.count(), 0, 'aucun console.error (B5)');
  } finally { spy.restore(); }
});

test('champ L = "abc" : rien ne change, restauration au commit, pas de flash', () => {
  const spy = spyConsoleError();
  try {
    const { root, state, calls } = setup('pendulum');
    const num = byId(root, 'num-pendulum-L');
    const row = byId(root, 'paramrow-pendulum-L');
    const L0 = state.L;
    num.value = 'abc';
    fire(num, 'input');
    assertEq(state.L, L0, 'state inchangé');
    assertEq(calls.change, 0, 'onChange NON appelé');
    assertEq(num.value, 'abc', 'champ non réécrit sur input');
    fire(num, 'change');
    assertEq(num.value, fmt(state.L, 2), 'champ restauré sur fmt(state.L, 2)');
    assert(!row.classList.contains('flash'), 'pas de flash sur saisie non bornable');
    assertEq(spy.count(), 0, 'aucun console.error (B5)');
  } finally { spy.restore(); }
});

test('champ L dans la plage ("2.0") : change → rien, pas de flash', () => {
  const { root, state, calls } = setup('pendulum');
  const num = byId(root, 'num-pendulum-L');
  const row = byId(root, 'paramrow-pendulum-L');
  num.value = '2.0';
  fire(num, 'input');
  assertEq(state.L, 2, 'state.L = 2');
  assertEq(calls.change, 1, 'onChange appelé');
  fire(num, 'change');
  assertEq(num.value, '2.0', 'champ non borné → inchangé');
  assert(!row.classList.contains('flash'), 'pas de flash');
});

// ---------- 5. Reset ---------------------------------------------------------
test('reset : state = DEFAULTS (MÊME objet, muté en place), curseurs+champs resync', () => {
  const { root, state, calls } = setup('pendulum');
  const sL = byId(root, 'slider-pendulum-L'), sM = byId(root, 'slider-pendulum-m');
  sL.value = '2.5'; fire(sL, 'input');
  sM.value = '1.5'; fire(sM, 'input');
  const before = state;
  fire(byId(root, 'reset-pendulum'), 'click');
  assert(state === before, 'MÊME objet state (muté en place, jamais réassigné)');
  for (const p of Object.keys(DEFAULTS.pendulum)) {
    assertEq(state[p], DEFAULTS.pendulum[p], `state.${p} = défaut`);
  }
  assertEq(String(sL.value), String(DEFAULTS.pendulum.L), 'curseur L resync');
  assertEq(String(sM.value), String(DEFAULTS.pendulum.m), 'curseur m resync');
  assertEq(byId(root, 'num-pendulum-L').value, fmt(DEFAULTS.pendulum.L, 2), 'champ L resync');
  assertEq(byId(root, 'num-pendulum-m').value, fmt(DEFAULTS.pendulum.m, 2), 'champ m resync');
  assertEq(calls.change, 3, 'onChange : 2 curseurs + 1 reset');
});

// ---------- 6. Play ----------------------------------------------------------
test('play : onPlay(true)+aria-pressed="true" → onPlay(false)+aria-pressed="false"', () => {
  const { root, calls } = setup('pendulum');
  const play = byId(root, 'play-pendulum');
  const span = play.children.find((c) => c.attributes && c.attributes['data-i18n']);
  const svg = play.children.find((c) => c.tagName === 'svg');
  fire(play, 'click');
  assertEq(JSON.stringify(calls.play), JSON.stringify([true]), 'onPlay(true)');
  assertEq(play.attributes['aria-pressed'], 'true', 'aria-pressed="true"');
  assertEq(span.attributes['data-i18n'], 'pause', 'libellé → pause');
  assertEq(span.textContent, t('pause'), 'textContent = t("pause")');
  assertEq(svg.children.length, 2, 'icône pause (2 barres)');
  assertEq(svg.children.map((c) => c.tagName).join(','), 'rect,rect', 'icône pause = 2 <rect>');
  fire(play, 'click');
  assertEq(JSON.stringify(calls.play), JSON.stringify([true, false]), 'onPlay(false)');
  assertEq(play.attributes['aria-pressed'], 'false', 'aria-pressed="false"');
  assertEq(span.attributes['data-i18n'], 'play', 'libellé → play');
  assertEq(span.textContent, t('play'), 'textContent = t("play")');
  assertEq(svg.children.length, 1, 'icône play (1 triangle)');
  assertEq(svg.children.map((c) => c.tagName).join(','), 'polygon', 'icône play = 1 <polygon>');
});

// ---------- 7. Position ------------------------------------------------------
test('position : input #pos-pendulum (value 180) → onPos(180)', () => {
  const { root, calls } = setup('pendulum');
  const pos = byId(root, 'pos-pendulum');
  pos.value = '180';
  fire(pos, 'input');
  assertEq(JSON.stringify(calls.pos), JSON.stringify([180]), 'onPos(180)');
});

// ---------- 8. sync (contrat T11) --------------------------------------------
test('sync : les 3 curseurs mis à jour ; champ en cours de saisie INTOUCHÉ', () => {
  const { root, handle } = setup('pendulum');
  const sL = byId(root, 'slider-pendulum-L');
  const sT = byId(root, 'slider-pendulum-theta0');
  const sM = byId(root, 'slider-pendulum-m');
  const num = byId(root, 'num-pendulum-L');
  num.value = '2.555'; // valeur « en cours de saisie »
  handle.sync({ L: 2.2, theta0: 45, m: 1 });
  assertEq(String(sL.value), '2.2', 'curseur L = 2.2');
  assertEq(String(sT.value), '45', 'curseur theta0 = 45');
  assertEq(String(sM.value), '1', 'curseur m = 1');
  assertEq(num.value, '2.555', 'champ numérique non modifié par sync');
});

// ---------- 9. Variante ressort -----------------------------------------------
test('ressort : 3 lignes (k, m, A), bornes/défauts spring, ids slider-spring-*', () => {
  const { root, state } = setup('spring');
  const rows = paramRows(root);
  assertEq(rows.length, 3, '3 lignes .param-row');
  const params = Object.keys(RANGES.spring);
  assertEq(JSON.stringify(params), JSON.stringify(['k', 'm', 'A']), 'ordre k, m, A');
  rows.forEach((row, i) => {
    const p = params[i];
    const [label, slider, num] = row.children;
    assertEq(row.attributes.id, `paramrow-spring-${p}`, `id ligne ${p}`);
    assertEq(label.attributes['data-i18n'], `param.${p}`, `data-i18n ${p}`);
    assertEq(slider.attributes.id, `slider-spring-${p}`, `id slider-spring-${p}`);
    assertEq(slider.attributes.min, String(RANGES.spring[p][0]), `min ${p}`);
    assertEq(slider.attributes.max, String(RANGES.spring[p][1]), `max ${p}`);
    assertEq(slider.attributes.step, STEPS[p], `step ${p}`);
    assertEq(String(slider.value), String(state[p]), `value initiale ${p}`);
    assertEq(num.attributes.id, `num-spring-${p}`, `id num-spring-${p}`);
    assertEq(num.value, fmt(DEFAULTS.spring[p], 2), `champ ${p} = fmt(défaut, 2)`);
  });
  assert(byId(root, 'play-spring'), '#play-spring présent');
  assert(byId(root, 'reset-spring'), '#reset-spring présent');
  const pos = byId(root, 'pos-spring');
  assert(pos && pos.attributes.max === '359', '#pos-spring 0–359');
});

// ---------- 10. Pas de NaN -----------------------------------------------------
test('pas de NaN : valeurs des curseurs finies (pendule + ressort)', () => {
  for (const type of ['pendulum', 'spring']) {
    const { root } = setup(type);
    for (const row of paramRows(root)) {
      const slider = row.children[1];
      const v = parseFloat(slider.value);
      assert(Number.isFinite(v), `curseur ${slider.attributes.id} fini (obtenu « ${v} »)`);
    }
  }
});

finish();
