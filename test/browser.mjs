// test/browser.mjs — Tests navigateur (Task 12) : régression DOM des modules
// de rendu (render.js, energy.js, table.js) + fumigène de la chaîne ES.
//
// Servir avec : node tools/serve.mjs 8080
// Ouvrir     : http://127.0.0.1:8080/test/browser.html
// Résultat   : le <div id="results"> contient « N ok, M échec(s) ».
//
// Signatures d'API (source de vérité : js/render.js, js/energy.js,
// js/table.js, js/physics.js) :
//   - COLORS : clés MINUSCULES { ec, ep, f, v }
//   - renderPendulum(svg, { L, theta, v }) — PAS de paramètre F (flèche F
//     calculée en interne, « direction seule », absente si θ ≈ 0)
//   - renderSpring(svg, { x, A, v, F, m }) — m OBLIGATOIRE (taille de la masse)
//   - renderEnergy(box, { Ec, Ep, E })
//   - renderEquations(box, type, params) — pendule : { L, theta0 (DEGRÉS), m }
//   - renderTable(table, { pend, spr }) — idempotent (6 <tr> après 2 appels)
import { test, assert, assertEq, assertClose, finish } from './_harness.browser.mjs';
import { rad, pendPeriod } from '../js/physics.js';
import { COLORS, renderPendulum, renderSpring } from '../js/render.js';
import { renderEnergy, renderEquations } from '../js/energy.js';
import { renderTable } from '../js/table.js';

const SVGNS = 'http://www.w3.org/2000/svg';

// Nouveau <svg> viewBox 400×300, branché dans le DOM.
function svgEl() {
  const svg = document.createElementNS(SVGNS, 'svg');
  svg.setAttribute('viewBox', '0 0 400 300');
  document.body.appendChild(svg);
  return svg;
}

// « Couleur présente » sur un attribut (stroke OU fill) d'au moins un
// élément descendant. getAttribute renvoie la chaîne posée telle quelle.
function hasColor(svg, color, attr) {
  return [...svg.querySelectorAll('*')].some(
    (e) => (e.getAttribute(attr) || '').trim() === color);
}
const hasColorEither = (svg, color) =>
  hasColor(svg, color, 'stroke') || hasColor(svg, color, 'fill');

// Comparaison de couleurs CSS indépendante du format de lecture
// (hex « #0071e3 » vs « rgb(0, 113, 227) » selon le navigateur).
function toRgbParts(c) {
  c = String(c || '').trim().toLowerCase();
  if (c.startsWith('#')) {
    const n = parseInt(c.slice(1), 16);
    return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
  }
  const m = c.match(/(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
  return m ? `${m[1]},${m[2]},${m[3]}` : c;
}

// ---------- A — imports / fumigène -----------------------------------------
test('A — imports / fumigène : rad est une fonction, pendPeriod(1) ≈ 2,01 s', () => {
  assertEq(typeof rad, 'function', 'rad doit être une fonction');
  assertEq(typeof pendPeriod, 'function', 'pendPeriod doit être une fonction');
  assert(Number.isFinite(pendPeriod(1)), 'pendPeriod(1) doit être fini');
  assertClose(pendPeriod(1), 2.01, 0.01, 'pendPeriod(1) ≈ 2,01 s');
});

// ---------- B — pendule : contrat B8 + viewBox -----------------------------
test('B — pendule : arc Ep, flèches v/F (B8), boulet dans le viewBox 400×300', () => {
  const svg = svgEl();
  // Pas de paramètre F (contrat de signature — flèche F interne).
  renderPendulum(svg, { L: 1, theta: rad(30), v: 0.1 });

  assert(hasColor(svg, COLORS.ep, 'stroke'),
    'arc Ep manquant (élément avec stroke = COLORS.ep)');
  assert(hasColorEither(svg, COLORS.v),
    'flèche v manquante (élément stroke/fill = COLORS.v)');
  assert(hasColorEither(svg, COLORS.f),
    'flèche F manquante (élément stroke/fill = COLORS.f)');

  const c = svg.querySelector('circle');
  assert(c, 'boulet (<circle>) manquant');
  const cx = Number(c.getAttribute('cx'));
  const cy = Number(c.getAttribute('cy'));
  assert(Number.isFinite(cx) && Number.isFinite(cy),
    'cx/cy du boulet doivent être numériques');
  assert(cx >= 0 && cx <= 400 && cy >= 0 && cy <= 300,
    `boulet (${cx}, ${cy}) hors du viewBox [0,400]×[0,300]`);
});

// ---------- C — ressort : contrat B8 + bornes ------------------------------
test('C — ressort : masse entre le mur (x=40) et le bord (x<400), flèches v/F', () => {
  const svg = svgEl();
  // m est OBLIGATOIRE (taille de la masse 24→72 px ∝ m).
  renderSpring(svg, { x: 0.1, A: 0.15, v: 0.05, F: -1, m: 0.5 });

  const r = svg.querySelector('rect');
  assert(r, 'masse (<rect>) manquante');
  const rx = Number(r.getAttribute('x'));
  const rw = Number(r.getAttribute('width'));
  assert(Number.isFinite(rx) && Number.isFinite(rw),
    'x/width de la masse doivent être numériques');
  assert(rx >= 40, `masse x = ${rx} doit être ≥ 40 (mur)`);
  assert(rx + rw < 400, `masse x + width = ${rx + rw} doit être < 400 (bord)`);

  assert(hasColorEither(svg, COLORS.v),
    'flèche v manquante (élément stroke/fill = COLORS.v)');
  assert(hasColorEither(svg, COLORS.f),
    'flèche F manquante (élément stroke/fill = COLORS.f)');
});

// ---------- D — énergie / équations / table dans le DOM --------------------
test('D — énergie, équations, table : valeurs et structure dans le DOM', () => {
  // Énergie : 2 barres + « J » dans le texte.
  const box = document.createElement('div');
  document.body.appendChild(box);
  renderEnergy(box, { Ec: 0.5, Ep: 0.157, E: 0.657 });
  assert(box.textContent.includes('J'),
    'énergie : le texte doit contenir « J »');
  const fills = box.querySelectorAll('.energy-fill');
  assertEq(fills.length, 2, 'énergie : 2 .energy-fill attendues');
  assertEq(toRgbParts(fills[0].style.background), toRgbParts(COLORS.ec),
    'énergie : background de la 1re .energy-fill = COLORS.ec');
  assertEq(toRgbParts(fills[1].style.background), toRgbParts(COLORS.ep),
    'énergie : background de la 2e .energy-fill = COLORS.ep');

  // Équations horaires (pendule, θ₀ en DEGRÉS) : T = 2,01 s, ω = 3,13,
  // v_max = 1,57 m/s, E en J (formats FR : virgule décimale).
  const box2 = document.createElement('div');
  document.body.appendChild(box2);
  renderEquations(box2, 'pendulum', { L: 1, theta0: 30, m: 0.5 });
  for (const re of [/T = 2,01 s/, /3,13/, /1,57 m\/s/, /J/]) {
    assert(re.test(box2.textContent),
      `équations : /${re.source}/ ne correspond pas au texte rendu`);
  }

  // Table : 6 <tr> (1 en-tête + 5 données) + <caption>, idempotent.
  const table = document.createElement('table');
  document.body.appendChild(table);
  const params = {
    pend: { L: 1, theta0: 30, m: 0.5 },
    spr: { k: 10, m: 0.5, A: 0.15 },
  };
  renderTable(table, params);
  assertEq(table.querySelectorAll('tr').length, 6,
    'table : 6 <tr> attendus (1 en-tête + 5 données)');
  assert(table.querySelector('caption'), 'table : <caption> manquant');
  renderTable(table, params);
  assertEq(table.querySelectorAll('tr').length, 6,
    'table : toujours 6 <tr> après un 2e appel (idempotence)');
});

finish();
