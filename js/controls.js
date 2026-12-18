// ============================================================
// Contrôles (Task 9) — curseurs + champs synchronisés, transport, position.
// Contrat (brief T9, tranchages orchestrateur 1–3) :
//   - attachControls(root, type, state, onChange, onPlay, onPos) → { sync }
//   - state muté EN PLACE (Object.assign sur reset, jamais réassigné)
//   - curseur input  → state + champ = fmt(v,2) + onChange
//   - champ input    → parseAndClamp : null → RIEN (pas de state, pas de
//     onChange, jamais de console.error) ; sinon state + curseur + onChange.
//     Le champ n'est JAMAIS réécrit sur input.
//   - champ change   → bornée : champ = fmt(clampé,2) + flash (600 ms) ;
//     dans la plage → rien ; non bornable → champ restauré, pas de flash
//   - play : clic → onPlay(bool) + aria-pressed + icône (1↔2) + libellé
//   - reset : clic → Object.assign(state, DEFAULTS) + resync curseurs/champs
//   - position : #pos-<type> 0–359 step 1, input → onPos(deg)
//   - sync(newState) : curseurs SEULEMENT, jamais les champs (contrat T11)
//   - aucune valeur NaN : tout passe par parseAndClamp (physics)
// Importable sous Node : le DOM n'est touché qu'À L'INTÉRIEUR d'attachControls.
// ============================================================
import { RANGES, DEFAULTS, parseAndClamp } from './physics.js';
import { t, fmt } from './i18n.js';

const STEPS = { L: '0.01', theta0: '1', m: '0.01', k: '1', A: '0.01' };

function flash(row) {
  row.classList.add('flash');
  setTimeout(() => row.classList.remove('flash'), 600);
}

export function attachControls(root, type, state, onChange, onPlay, onPos) {
  const el = (tag) => document.createElement(tag);
  const rows = []; // [{ p, slider, num }]

  // ---- Lignes paramètre (ordre RANGES[type]) ----------------------------
  for (const p of Object.keys(RANGES[type])) {
    const [min, max] = RANGES[type][p];
    const row = el('div');
    row.setAttribute('class', 'param-row');
    row.setAttribute('id', `paramrow-${type}-${p}`);

    const label = el('label');
    label.setAttribute('data-i18n', `param.${p}`);
    label.textContent = t(`param.${p}`);

    const slider = el('input');
    slider.setAttribute('type', 'range');
    slider.setAttribute('id', `slider-${type}-${p}`);
    slider.setAttribute('min', min);
    slider.setAttribute('max', max);
    slider.setAttribute('step', STEPS[p]);
    slider.value = state[p];
    slider.addEventListener('input', () => {
      const v = parseAndClamp(parseFloat(slider.value), { min, max });
      state[p] = v;
      num.value = fmt(v, 2);
      onChange();
    });

    const num = el('input');
    num.setAttribute('inputmode', 'decimal');
    num.setAttribute('id', `num-${type}-${p}`);
    num.value = fmt(state[p], 2);
    num.addEventListener('input', () => {
      const v = parseAndClamp(num.value, { min, max });
      if (v === null) return; // "" / "abc" → rien, jamais d'erreur (B5)
      state[p] = v;
      slider.value = v;
      onChange(); // champ JAMAIS réécrit sur input
    });
    num.addEventListener('change', () => {
      const v = parseAndClamp(num.value, { min, max });
      if (v === null) { num.value = fmt(state[p], 2); return; } // restauration
      if (parseFloat(String(num.value).replace(',', '.')) !== v) {
        num.value = fmt(v, 2); // bornée → champ = valeur clampée
        flash(row);
      }
    });

    row.appendChild(label);
    row.appendChild(slider);
    row.appendChild(num);
    root.appendChild(row);
    rows.push({ p, slider, num });
  }

  // ---- Transport : play/pause + reset ------------------------------------
  const svg = el('svg');
  const span = el('span');
  let playing = false;
  const setIcon = (on) => { // 1 triangle (play) ↔ 2 barres (pause)
    while (svg.children.length) svg.removeChild(svg.children[0]);
    if (on) { svg.appendChild(el('rect')); svg.appendChild(el('rect')); }
    else svg.appendChild(el('polygon'));
  };
  setIcon(false);
  span.setAttribute('data-i18n', 'play');
  span.textContent = t('play');

  const play = el('button');
  play.setAttribute('class', 'btn');
  play.setAttribute('id', `play-${type}`);
  play.setAttribute('aria-pressed', 'false');
  play.appendChild(svg);
  play.appendChild(span);
  play.addEventListener('click', () => {
    playing = !playing;
    play.setAttribute('aria-pressed', playing ? 'true' : 'false');
    span.setAttribute('data-i18n', playing ? 'pause' : 'play');
    span.textContent = t(playing ? 'pause' : 'play');
    setIcon(playing);
    onPlay(playing);
  });
  root.appendChild(play);

  const reset = el('button');
  reset.setAttribute('class', 'btn');
  reset.setAttribute('id', `reset-${type}`);
  const rspan = el('span');
  rspan.setAttribute('data-i18n', 'reset');
  rspan.textContent = t('reset');
  reset.appendChild(rspan);
  reset.addEventListener('click', () => {
    Object.assign(state, DEFAULTS[type]); // EN PLACE — même objet
    for (const { p, slider, num } of rows) {
      slider.value = state[p];
      num.value = fmt(state[p], 2);
    }
    onChange();
  });
  root.appendChild(reset);

  // ---- Ligne position (0–359°) --------------------------------------------
  const posRow = el('div');
  posRow.setAttribute('class', 'pos');
  const posLabel = el('label');
  posLabel.setAttribute('data-i18n', 'pos.label');
  posLabel.textContent = t('pos.label');
  const pos = el('input');
  pos.setAttribute('type', 'range');
  pos.setAttribute('id', `pos-${type}`);
  pos.setAttribute('min', 0);
  pos.setAttribute('max', 359);
  pos.setAttribute('step', 1);
  pos.addEventListener('input', () => onPos(parseInt(pos.value, 10)));
  posRow.appendChild(posLabel);
  posRow.appendChild(pos);
  root.appendChild(posRow);

  return {
    // Contrat T11 : curseurs SEULEMENT, jamais les champs en cours de saisie.
    sync: (newState) => {
      for (const { p, slider } of rows) slider.value = newState[p];
    },
  };
}
