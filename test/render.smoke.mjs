// ============================================================
// Smoke test du rendu SVG des deux scènes (js/render.js) — Task 5
// Exécuter : node test/render.smoke.mjs
//
// render.js dessine dans un élément SVG (DOM navigateur). Sous
// Node on utilise un stub DOM qui enregistre les éléments
// créés et REJETTE tout NaN/Infinity dans les valeurs
// numériques d'attributs (contrat « pas de nombre hors
// domaine » des bornes du brief).
//
// Contrat (brief T5 + rulings A–F) :
//  - COLORS = source unique du contrat B8
//    (Éc #0071e3, Ep #ff9f0a, F #ff3b30, v #34c759)
//  - Pendule : pivot (200,40), R = 70 + (L−0,3)/2,4·120 px,
//    bobine (200+R·sinθ, 40+R·cosθ), flèche v verte (B8),
//    étiquette « θ = …° »
//  - Ressort : mur x=40, axe y=150, équilibre 240,
//    X = 240 + (x/0,25)·120 px, masse ∝ m, flèche v verte,
//    flèche F = −kx rouge (B8), étiquette « x = 0 » / « x = … m »
//  - clear() avant chaque dessin (pas d'accumulation)
// ============================================================
import { test, assert, assertEq, assertClose, finish } from './_harness.mjs';
import { COLORS, clear, arrow, renderPendulum, renderSpring } from '../js/render.js';

// ---------- Stub DOM (rejette NaN/Infinity) --------------------
function makeEl(tag) {
  const el = { tagName: tag, attributes: {}, children: [], textContent: '' };
  el.setAttribute = (name, value) => {
    if (typeof value === 'number' && !Number.isFinite(value)) {
      throw new Error(`NaN/Infinity dans l'attribut ${name} (<${tag}>)`);
    }
    const v = String(value);
    if (name === 'points') {
      for (const tok of v.split(/[\s,]+/)) {
        if (tok && !Number.isFinite(Number(tok))) throw new Error(`NaN/Infinity dans points (<${tag}>): ${v}`);
      }
    }
    if (name === 'd') {
      for (const tok of v.split(/\s+/)) {
        if (/^[A-Za-z]/.test(tok)) continue; // commande de chemin
        if (!Number.isFinite(Number(tok))) throw new Error(`NaN/Infinity dans d (<${tag}>): ${v}`);
      }
    }
    el.attributes[name] = v;
  };
  el.appendChild = (child) => { el.children.push(child); return child; };
  el.removeChild = (child) => { const i = el.children.indexOf(child); if (i >= 0) el.children.splice(i, 1); };
  Object.defineProperty(el, 'firstChild', { get: () => el.children[0] || null });
  return el;
}
globalThis.document = { createElementNS: (_ns, tag) => makeEl(tag) };

// ---------- Aides de requête ------------------------------------
const makeSvg = () => makeEl('svg');
function* walk(node) { for (const c of node.children) { yield c; yield* walk(c); } }
const findAll = (svg, tag) => { const out = []; for (const n of walk(svg)) if (n.tagName === tag) out.push(n); return out; };
const find = (svg, tag) => findAll(svg, tag)[0] || null;
const attr = (el, name) => el.attributes[name];
const n = (el, name) => Number(attr(el, name));
const rad = (d) => (d * Math.PI) / 180;
const countColor = (svg, color) =>
  findAll(svg, 'line').concat(findAll(svg, 'polygon'))
    .filter((e) => e.attributes.stroke === color || e.attributes.fill === color).length;
const linesOf = (svg, color) => findAll(svg, 'line').filter((l) => attr(l, 'stroke') === color);
const rodOf = (svg) => findAll(svg, 'line').find((l) => attr(l, 'x1') === '200' && attr(l, 'y1') === '40') || null;
const bobOf = (svg, bx, by) =>
  findAll(svg, 'circle').find((c) => Math.abs(n(c, 'cx') - bx) < 0.05 && Math.abs(n(c, 'cy') - by) < 0.05) || null;
const massRect = (svg) => find(svg, 'rect');
const springPath = (svg) => find(svg, 'path');
const textOf = (svg) => findAll(svg, 'text').map((tx) => tx.textContent);

// ---------- COLORS (B8) ------------------------------------------
test('COLORS = source du contrat B8 : Éc #0071e3, Ep #ff9f0a, F #ff3b30, v #34c759', () => {
  assertEq(COLORS.ec, '#0071e3');
  assertEq(COLORS.ep, '#ff9f0a');
  assertEq(COLORS.f, '#ff3b30');
  assertEq(COLORS.v, '#34c759');
});

// ---------- clear() et arrow() ------------------------------------
test('clear(svg) : vide entièrement le svg', () => {
  const svg = makeSvg();
  svg.appendChild(makeEl('g'));
  svg.appendChild(makeEl('line'));
  clear(svg);
  assertEq(svg.children.length, 0);
});

test('arrow() : ligne + tête, dans la couleur demandée, pointe entre (x1,y1) et (x2,y2)', () => {
  const svg = makeSvg();
  arrow(svg, 100, 150, 160, 150, COLORS.f);
  const line = find(svg, 'line');
  assert(line, 'tige (line)');
  assertEq(attr(line, 'x1'), '100');
  assertEq(attr(line, 'y1'), '150');
  assert(n(line, 'x2') > 100 && n(line, 'x2') <= 160, `tige 100 → ≤160 (obtenue ${attr(line, 'x2')})`);
  const head = find(svg, 'polygon');
  assert(head, 'tête (polygon)');
  assertEq(head.attributes.fill, COLORS.f);
});

// ---------- Pendule : géométrie (bornes du brief) ------------------
test('pendule L=1,0 θ=0 : R = 105 px, bobine (200,145)', () => {
  // R = 70 + (1,0 − 0,3)/2,4 × 120 = 105 px → bobine y = 40 + 105 = 145
  const svg = makeSvg();
  renderPendulum(svg, { L: 1.0, theta: 0, v: 0 });
  const rod = rodOf(svg);
  assert(rod, 'verge pivot → bobine');
  assertClose(n(rod, 'x2'), 200, 0.01);
  assertClose(n(rod, 'y2'), 145, 0.01);
  assert(bobOf(svg, 200, 145), `bobine (200,145) — textes/cercles: ${textOf(svg).join('|')}`);
});

test('pendule L=0,3 (min) θ=0 : bobine (200,110) — R = 70', () => {
  const svg = makeSvg();
  renderPendulum(svg, { L: 0.3, theta: 0, v: 0 });
  assert(bobOf(svg, 200, 110), 'bobine (200,110)');
});

test('pendule L=2,7 (max) θ=0 : bobine (200,230) — R = 190', () => {
  const svg = makeSvg();
  renderPendulum(svg, { L: 2.7, theta: 0, v: 0 });
  assert(bobOf(svg, 200, 230), 'bobine (200,230)');
});

test('pendule L=2,7 θ=+75° (max) : bobine ≈ (383,53 ; 89,18)', () => {
  const svg = makeSvg();
  renderPendulum(svg, { L: 2.7, theta: rad(75), v: 0 });
  assert(bobOf(svg, 383.53, 89.18), 'bobine (200+190·sin75°, 40+190·cos75°)');
});

test('pendule L=2,7 θ=−75° : bobine ≈ (16,47 ; 89,18) — symétrique', () => {
  const svg = makeSvg();
  renderPendulum(svg, { L: 2.7, theta: rad(-75), v: 0 });
  assert(bobOf(svg, 16.47, 89.18), 'bobine symétrique');
});

test('pendule L=0,3 θ=5° (min de θ₀) : bobine ≈ (206,10 ; 109,73)', () => {
  const svg = makeSvg();
  renderPendulum(svg, { L: 0.3, theta: rad(5), v: 0 });
  assert(bobOf(svg, 206.1, 109.73), 'bobine (200+70·sin5°, 40+70·cos5°)');
});

// ---------- Pendule : étiquette θ ----------------------------------
test('pendule : étiquette « θ = 15° » (fmt + t(unit.deg))', () => {
  const svg = makeSvg();
  renderPendulum(svg, { L: 1.0, theta: rad(15), v: 0 });
  assert(textOf(svg).some((tx) => tx === 'θ = 15°'), `textes: ${textOf(svg).join(' | ')}`);
});

// ---------- Pendule : flèche v (verte, B8) --------------------------
test('pendule v>0 : flèche verte, dans le sens de θ croissant (à droite pour θ=+30°)', () => {
  const svg = makeSvg();
  renderPendulum(svg, { L: 1.0, theta: rad(30), v: 1 });
  const lines = linesOf(svg, COLORS.v);
  assert(lines.length >= 1, 'flèche verte présente');
  assert(n(lines[0], 'x2') > n(lines[0], 'x1'), 'v > 0 → se déplace vers la droite');
});

test('pendule v<0 : flèche verte en sens inverse (à gauche pour θ=+30°)', () => {
  const svg = makeSvg();
  renderPendulum(svg, { L: 1.0, theta: rad(30), v: -1 });
  const lines = linesOf(svg, COLORS.v);
  assert(lines.length >= 1, 'flèche verte présente');
  assert(n(lines[0], 'x2') < n(lines[0], 'x1'), 'v < 0 → se déplace vers la gauche');
});

test('pendule v = 0 : zéro flèche verte', () => {
  const svg = makeSvg();
  renderPendulum(svg, { L: 1.0, theta: rad(30), v: 0 });
  assertEq(countColor(svg, COLORS.v), 0);
});

test('pendule v>0 : flèche verte au-dessus de la bobine (pas de chevauchement F)', () => {
  const svg = makeSvg();
  renderPendulum(svg, { L: 1.0, theta: rad(30), v: 1 });
  const bob = bobOf(svg, 252.5, 130.93);
  assert(bob, 'bobine (252.5, 130.93)');
  const lines = linesOf(svg, COLORS.v);
  assert(lines.length >= 1, 'flèche verte présente');
  assert(n(lines[0], 'y1') < n(bob, 'cy') - 5,
    `v au-dessus de la bobine (y1=${lines[0].attributes.y1} < cy−5)`);
});

test('pendule θ=+30° v=0 : flèche rouge F vers l\'équilibre (gauche), sous la bobine', () => {
  const svg = makeSvg();
  renderPendulum(svg, { L: 1.0, theta: rad(30), v: 0 });
  const bob = bobOf(svg, 252.5, 130.93);
  assert(bob, 'bobine (252.5, 130.93)');
  const lines = linesOf(svg, COLORS.f);
  assert(lines.length >= 1, 'flèche rouge présente');
  assert(n(lines[0], 'x2') < n(lines[0], 'x1'), 'F : rappel vers l\'équilibre (à gauche)');
  assert(n(lines[0], 'y1') > n(bob, 'cy') + 5,
    `F sous la bobine (y1=${lines[0].attributes.y1} > cy+5)`);
  assertEq(countColor(svg, COLORS.v), 0, 'pas de flèche verte (v = 0)');
});

test('pendule θ=0 : zéro flèche rouge F', () => {
  const svg = makeSvg();
  renderPendulum(svg, { L: 1.0, theta: 0, v: 0 });
  assertEq(countColor(svg, COLORS.f), 0);
});

test('pendule θ=15° : arc orange (couleur Ep, B8)', () => {
  const svg = makeSvg();
  renderPendulum(svg, { L: 1.0, theta: rad(15), v: 0 });
  const arc = find(svg, 'path');
  assert(arc, 'arc (path)');
  assertEq(attr(arc, 'stroke'), COLORS.ep, 'couleur Ep (B8)');
});

// ---------- Ressort : masse et ressort (bornes du brief) ------------
test('ressort x=0 m=0,5 : masse centrée sur 240, taille ≈ 34,11, ressort depuis le mur (40,150)', () => {
  const svg = makeSvg();
  renderSpring(svg, { x: 0, A: 0.15, v: 0, F: 0, m: 0.5 });
  const r = massRect(svg);
  assert(r, 'masse (rect)');
  assertClose(n(r, 'width'), 34.11, 0.05);
  assertClose(n(r, 'x'), 240 - 34.11 / 2, 0.05, 'centre x = 240');
  assertClose(n(r, 'y'), 150 - 34.11 / 2, 0.05, 'centre y = 150');
  const p = springPath(svg);
  assert(p, 'ressort (path)');
  assert(attr(p, 'd').trim().startsWith('M 40 150'), 'ressort part du mur (40,150)');
});

test('ressort : hachures du mur (traits diagonaux partant de x = 40)', () => {
  const svg = makeSvg();
  renderSpring(svg, { x: 0, A: 0.15, v: 0, F: 0, m: 0.5 });
  const hatches = findAll(svg, 'line').filter((l) =>
    n(l, 'x1') === 40 && n(l, 'x2') < 40
    && n(l, 'y1') >= 110 && n(l, 'y1') <= 190);
  assert(hatches.length >= 3, `hachures présentes (${hatches.length})`);
});

test('ressort x=+0,25 (max) : centre de la masse à 360', () => {
  const svg = makeSvg();
  renderSpring(svg, { x: 0.25, A: 0.25, v: 0, F: 0, m: 0.5 });
  const r = massRect(svg);
  assertClose(n(r, 'x') + n(r, 'width') / 2, 360, 0.05);
});

test('ressort x=−0,25 (min) : centre de la masse à 120', () => {
  const svg = makeSvg();
  renderSpring(svg, { x: -0.25, A: 0.25, v: 0, F: 0, m: 0.5 });
  const r = massRect(svg);
  assertClose(n(r, 'x') + n(r, 'width') / 2, 120, 0.05);
});

test('ressort m=0,1 (min) : taille de masse = 24 px', () => {
  const svg = makeSvg();
  renderSpring(svg, { x: 0, A: 0.15, v: 0, F: 0, m: 0.1 });
  assertClose(n(massRect(svg), 'width'), 24, 0.01);
});

test('ressort m=2,0 (max) : taille de masse = 72 px', () => {
  const svg = makeSvg();
  renderSpring(svg, { x: 0, A: 0.15, v: 0, F: 0, m: 2.0 });
  assertClose(n(massRect(svg), 'width'), 72, 0.01);
});

test('ressort : le chemin zigzag finit sur le bord gauche de la masse', () => {
  const svg = makeSvg();
  renderSpring(svg, { x: 0, A: 0.15, v: 0, F: 0, m: 0.5 });
  const toks = attr(springPath(svg), 'd').trim().split(/\s+/);
  assertClose(Number(toks[toks.length - 2]), n(massRect(svg), 'x'), 0.05);
});

// ---------- Ressort : étiquette x -----------------------------------
test('ressort : étiquette « x = 0 » à l\'équilibre', () => {
  const svg = makeSvg();
  renderSpring(svg, { x: 0, A: 0.15, v: 0, F: 0, m: 0.5 });
  assert(textOf(svg).some((tx) => tx === 'x = 0'), `textes: ${textOf(svg).join(' | ')}`);
});

test('ressort : étiquette « x = 0,15 m » pour x = 0,15 (fmt + t(unit.m))', () => {
  const svg = makeSvg();
  renderSpring(svg, { x: 0.15, A: 0.25, v: 0, F: 0, m: 0.5 });
  assert(textOf(svg).some((tx) => tx === 'x = 0,15 m'), `textes: ${textOf(svg).join(' | ')}`);
});

// ---------- Ressort : flèches v (verte) et F (rouge) -----------------
test('ressort v>0 : flèche verte au-dessus de la masse (haut − 8 px), vers la droite', () => {
  const svg = makeSvg();
  renderSpring(svg, { x: 0, A: 0.15, v: 1, F: 0, m: 0.5 });
  const top = n(massRect(svg), 'y');
  const lines = linesOf(svg, COLORS.v);
  assert(lines.length >= 1, 'flèche verte présente');
  assert(n(lines[0], 'x2') > n(lines[0], 'x1'), 'v > 0 → vers la droite');
  assertClose(n(lines[0], 'y1'), top - 8, 0.01, `au-dessus de la masse (y1=${lines[0].attributes.y1}, haut=${top})`);
});

test('ressort v<0 : flèche verte vers la gauche', () => {
  const svg = makeSvg();
  renderSpring(svg, { x: 0, A: 0.15, v: -1, F: 0, m: 0.5 });
  const lines = linesOf(svg, COLORS.v);
  assert(lines.length >= 1, 'flèche verte présente');
  assert(n(lines[0], 'x2') < n(lines[0], 'x1'), 'v < 0 → vers la gauche');
});

test('ressort v=0 et F=0 : zéro flèche verte ni rouge', () => {
  const svg = makeSvg();
  renderSpring(svg, { x: 0.1, A: 0.15, v: 0, F: 0, m: 0.5 });
  assertEq(countColor(svg, COLORS.v), 0, 'pas de verte');
  assertEq(countColor(svg, COLORS.f), 0, 'pas de rouge');
});

test('ressort F>0 (masse déplacée à gauche) : flèche rouge vers la droite (rappel), sous la masse (bas + 10 px)', () => {
  const svg = makeSvg();
  renderSpring(svg, { x: -0.25, A: 0.25, v: 0, F: 2.5, m: 0.5 });
  const r = massRect(svg);
  const bottom = n(r, 'y') + n(r, 'height');
  const lines = linesOf(svg, COLORS.f);
  assert(lines.length >= 1, 'flèche rouge présente');
  assert(n(lines[0], 'x2') > n(lines[0], 'x1'), 'F > 0 → vers la droite');
  assertClose(n(lines[0], 'y1'), bottom + 10, 0.01, `sous la masse (y1=${lines[0].attributes.y1}, bas=${bottom})`);
});

test('ressort F<0 (masse déplacée à droite) : flèche rouge vers la gauche (rappel)', () => {
  const svg = makeSvg();
  renderSpring(svg, { x: 0.25, A: 0.25, v: 0, F: -2.5, m: 0.5 });
  const lines = linesOf(svg, COLORS.f);
  assert(lines.length >= 1, 'flèche rouge présente');
  assert(n(lines[0], 'x2') < n(lines[0], 'x1'), 'F < 0 → vers la gauche');
});

// ---------- Pas d'accumulation ---------------------------------------
test('pas d\'accumulation : deux dessins successifs → nombre d\'éléments stable', () => {
  const svg = makeSvg();
  renderPendulum(svg, { L: 1.0, theta: 0.5, v: 1 });
  const c1 = [...walk(svg)].length;
  renderPendulum(svg, { L: 2.0, theta: 0.3, v: 2 });
  assertEq([...walk(svg)].length, c1, 'clear() avant chaque dessin');
});

finish();
