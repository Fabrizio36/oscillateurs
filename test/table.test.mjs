// ============================================================
// Tests du module table de correspondance (js/table.js) — Task 8
// Exécuter : node test/table.test.mjs
//
// Contrat (brief T8, G6/D16) :
//   - 6 lignes (1 en-tête + 5 données) × 3 colonnes
//     (grandeur | Pendule | Ressort)
//   - étiquettes via t() : table.title, table.col.*, table.row.*
//     (clés déjà présentes dans i18n.js — aucune nouvelle clé)
//   - contenu numérique = physics.js (source unique, ruling T6 M1) :
//     ω = √(g/L) / √(k/m) · T = 2π√(L/g) / 2π√(m/k)
//     · E = pendEnergy/springEnergy, formatées fmt/fmtE
//   - ligne position : θ (max θ₀) et x (max A) numérisés
//   - ligne force : formules F ≈ −mg θ / F = −kx
//   - contrat de rafraîchissement : changer L → T pendule change,
//     T ressort inchangé ; changer k → l'inverse
//   - pas de NaN (stub DOM qui rejette + scan des cellules)
//   - D17 : formules et unités neutres FR/EN, seules les
//     étiquettes passent par t()
//
// Valeurs de référence (DEFAULTS, calculées via physics.js) :
//   pendule L=1, θ₀=30°, m=0,5 → ω ≈ 3,13 s⁻¹ · T ≈ 2,01 s · E ≈ 0,66 J
//   ressort k=10, m=0,5, A=0,15 → ω ≈ 4,47 s⁻¹ · T ≈ 1,40 s · E ≈ 0,11 J
//   (E pendule = m·g·L·(1−cos θ₀) = 0,6571… J ; la source unique
//    reste physics.js — ruling T6 M1)
// ============================================================
import { test, assert, assertEq, finish } from './_harness.mjs';
import { renderTable } from '../js/table.js';
import {
  DEFAULTS, pendOmega, pendPeriod, springOmega, springPeriod,
  pendEnergy, springEnergy,
} from '../js/physics.js';
import { t, setLang, fmt, fmtE } from '../js/i18n.js';

// ---------- Stub DOM (rejette NaN/Infinity, pattern T5) ----------
function makeEl(tag) {
  const el = { tagName: tag, attributes: {}, children: [], textContent: '' };
  el.setAttribute = (name, value) => {
    if (typeof value === 'number' && !Number.isFinite(value)) {
      throw new Error(`NaN/Infinity dans l'attribut ${name} (<${tag}>)`);
    }
    el.attributes[name] = String(value);
  };
  el.appendChild = (child) => { el.children.push(child); return child; };
  el.removeChild = (child) => { const i = el.children.indexOf(child); if (i >= 0) el.children.splice(i, 1); };
  return el;
}
globalThis.document = { createElement: (tag) => makeEl(tag) };

// ---------- Aides ------------------------------------------------
const P = DEFAULTS.pendulum;   // { L: 1.00, theta0: 30, m: 0.50 }
const S = DEFAULTS.spring;     // { k: 10, m: 0.50, A: 0.15 }

function render(table = makeEl('table'), { pend = P, spr = S } = {}) {
  renderTable(table, { pend, spr });
  return table;
}
const rows = (table) => table.children.filter((c) => c.tagName === 'tr');
const cells = (tr) => tr.children;
const cell = (table, row, col) => cells(rows(table)[row])[col].textContent;
const caption = (table) => table.children.find((c) => c.tagName === 'caption') || null;

// ---------- 1. Structure ------------------------------------------
test('structure : 6 lignes (1 en-tête + 5 données) × 3 colonnes', () => {
  const table = render();
  const rs = rows(table);
  assertEq(rs.length, 6, '6 <tr>');
  for (let i = 0; i < 6; i++) assertEq(cells(rs[i]).length, 3, `ligne ${i} : 3 colonnes`);
});

test('titre : <caption> = t(\'table.title\')', () => {
  const table = render();
  assert(caption(table), '<caption> présent');
  assertEq(caption(table).textContent, t('table.title'));
});

// ---------- 2. Étiquettes (t() uniquement) -------------------------
test('en-tête : t(\'table.col.pendulum\') / t(\'table.col.spring\')', () => {
  const table = render();
  assertEq(cells(rows(table)[0])[1].textContent, t('table.col.pendulum'));
  assertEq(cells(rows(table)[0])[2].textContent, t('table.col.spring'));
});

test('1re cellule de chaque ligne = t(\'table.row.*\')', () => {
  const table = render();
  const keys = ['table.row.pos', 'table.row.omega', 'table.row.T', 'table.row.force', 'table.row.energy'];
  keys.forEach((k, i) => {
    assertEq(cells(rows(table)[i + 1])[0].textContent, t(k), `ligne ${i + 1} : ${k}`);
  });
});

// ---------- 3. Cohérence numérique avec physics.js ------------------
test('ligne position : θ (max θ₀) = 30° et x (max A) = 0,15 m', () => {
  const table = render();
  assert(cell(table, 1, 1).includes(fmt(P.theta0, 0) + '°'),
    `pendule : « ${fmt(P.theta0, 0)}° » — obtenu « ${cell(table, 1, 1)} »`);
  assert(cell(table, 1, 2).includes(fmt(S.A, 2) + ' m'),
    `ressort : « ${fmt(S.A, 2)} m » — obtenu « ${cell(table, 1, 2)} »`);
});

test('ligne ω : √(g/L) et √(k/m) numérisés (physics.js)', () => {
  const table = render();
  const pc = cell(table, 2, 1), sc = cell(table, 2, 2);
  assert(pc.includes('√(g/L)') && pc.includes(fmt(pendOmega(P.L), 2) + ' s⁻¹'),
    `pendule « ${pc} » (attendu « ${fmt(pendOmega(P.L), 2)} s⁻¹ »)`);
  assert(sc.includes('√(k/m)') && sc.includes(fmt(springOmega(S.k, S.m), 2) + ' s⁻¹'),
    `ressort « ${sc} » (attendu « ${fmt(springOmega(S.k, S.m), 2)} s⁻¹ »)`);
});

test('ligne T : périodes numérisées (physics.js)', () => {
  const table = render();
  const pc = cell(table, 3, 1), sc = cell(table, 3, 2);
  assert(pc.includes(fmt(pendPeriod(P.L), 2) + ' s'),
    `pendule « ${pc} » (attendu « ${fmt(pendPeriod(P.L), 2)} s »)`);
  assert(sc.includes(fmt(springPeriod(S.k, S.m), 2) + ' s'),
    `ressort « ${sc} » (attendu « ${fmt(springPeriod(S.k, S.m), 2)} s »)`);
});

test('ligne force : formules F ≈ −mg θ / F = −kx', () => {
  const table = render();
  assert(cell(table, 4, 1).includes('F ≈ −mg θ'), `pendule — obtenu « ${cell(table, 4, 1)} »`);
  assert(cell(table, 4, 2).includes('F = −kx'), `ressort — obtenu « ${cell(table, 4, 2)} »`);
});

test('ligne énergie : E via pendEnergy/springEnergy, formatée fmtE', () => {
  const Epend = pendEnergy({ L: P.L, m: P.m, theta0: P.theta0, theta: 0 }).E;
  const Espr = springEnergy({ k: S.k, x: S.A, A: S.A }).E;
  // Ancrage des valeurs de référence (DEFAULTS) :
  assertEq(fmtE(Epend), '0,66 J', 'E pendule (m·g·L·(1−cos θ₀) = 0,6571… J)');
  assertEq(fmtE(Espr), '0,11 J', 'E ressort (½·k·A² = 0,1125 J)');
  const table = render();
  assert(cell(table, 5, 1).includes('mgL(1−cos θ₀)') && cell(table, 5, 1).includes(fmtE(Epend)),
    `pendule « ${cell(table, 5, 1)} » (attendu « ${fmtE(Epend)} »)`);
  assert(cell(table, 5, 2).includes('½kA²') && cell(table, 5, 2).includes(fmtE(Espr)),
    `ressort « ${cell(table, 5, 2)} » (attendu « ${fmtE(Espr)} »)`);
});

// ---------- 4. Contrat de rafraîchissement (plan) -------------------
test('rafraîchissement : L = 2,0 m → T pendule change (2,84 s), T ressort inchangé', () => {
  const table = makeEl('table');
  render(table, { pend: P, spr: S });
  const Tpend1 = cell(table, 3, 1), Tspr = cell(table, 3, 2);
  render(table, { pend: { ...P, L: 2.0 }, spr: S });
  const Tpend2 = cell(table, 3, 1), Tspr2 = cell(table, 3, 2);
  assert(Tpend2.includes(fmt(pendPeriod(2.0), 2) + ' s'),
    `T pendule L=2 — obtenu « ${Tpend2} » (attendu « ${fmt(pendPeriod(2.0), 2)} s »)`);
  assert(Tpend2 !== Tpend1, 'T pendule a changé');
  assertEq(Tspr2, Tspr, 'T ressort inchangée');
});

test('rafraîchissement : k = 20 N/m → T ressort change, T pendule inchangé', () => {
  const table = makeEl('table');
  render(table, { pend: P, spr: S });
  const Tspr1 = cell(table, 3, 2), Tpend = cell(table, 3, 1);
  render(table, { pend: P, spr: { ...S, k: 20 } });
  const Tspr2 = cell(table, 3, 2), Tpend2 = cell(table, 3, 1);
  assert(Tspr2.includes(fmt(springPeriod(20, S.m), 2) + ' s'),
    `T ressort k=20 — obtenu « ${Tspr2} » (attendu « ${fmt(springPeriod(20, S.m), 2)} s »)`);
  assert(Tspr2 !== Tspr1, 'T ressort a changé');
  assertEq(Tpend2, Tpend, 'T pendule inchangée');
});

test('re-rendu : pas d\'accumulation des lignes (6 <tr> après 2 appels)', () => {
  const table = makeEl('table');
  render(table, { pend: P, spr: S });
  render(table, { pend: { ...P, L: 2.0 }, spr: S });
  assertEq(rows(table).length, 6, 'encore 6 <tr>');
});

// ---------- 5. Robustesse -------------------------------------------
test('aucun NaN/Infinity dans aucune cellule', () => {
  const table = render();
  for (const tr of rows(table)) {
    for (const c of cells(tr)) {
      assert(!/NaN|Infinity/.test(c.textContent), `cellule « ${c.textContent} »`);
    }
  }
});

// ---------- D17 : FR/EN — seules les étiquettes changent -------------
test('EN : étiquettes traduites, formules et valeurs identiques (D17)', () => {
  try {
    setLang('en');
    const table = render();
    assertEq(caption(table).textContent, t('table.title'), 'caption EN');
    assertEq(cells(rows(table)[0])[1].textContent, 'Pendulum', 'en-tête EN');
    assertEq(cells(rows(table)[1])[0].textContent, 'Position', 'ligne pos EN');
    // Formules/valeurs : identiques à la version FR, hors libellés
    assert(cell(table, 2, 1).includes('√(g/L)') && cell(table, 2, 1).includes(fmt(pendOmega(P.L), 2) + ' s⁻¹'),
      `ω EN — obtenu « ${cell(table, 2, 1)} »`);
    assert(cell(table, 5, 2).includes('½kA²') && cell(table, 5, 2).includes(fmtE(springEnergy({ k: S.k, x: S.A, A: S.A }).E)),
      `E EN — obtenu « ${cell(table, 5, 2)} »`);
  } finally {
    setLang('fr');
  }
});

finish();
