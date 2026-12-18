// ============================================================
// Tests du module i18n FR/EN (js/i18n.js) — Task 4 (D17, G13)
// Exécuter : node test/i18n.test.mjs
//
// Contrat (D17) : dictionnaires pures, FR par défaut, choix
// mémorisé (localStorage / repli Map sous Node), bascule
// instantanée, aucune chaîne orpheline (B4).
//
// R-T4-B : fmt(1.5, 2) ancré sur '1,50' (FR) / '1.50' (EN)
// (minimumFractionDigits = maximumFractionDigits = d),
// l'essentiel du test restant la virgule FR vs point EN.
//
// Ordre des tests significatif : l'état module (lang) évolue
// au fil de la bascule FR → EN ; le test de défaut FR est premier.
// ============================================================
import { DICTS, store, t, fmt, fmtE, getLang, setLang } from '../js/i18n.js';
import { test, assert, assertEq, finish } from './_harness.mjs';

// ---------- Langue par défaut (D17, FR) ------------------------
test("défaut : getLang() = 'fr' au départ", () => {
  assertEq(getLang(), 'fr');
});

// ---------- Complétude B4 : aucune chaîne orpheline ------------
test('complétude : ensembles de clés FR et EN strictement identiques', () => {
  const fr = Object.keys(DICTS.fr).sort();
  const en = Object.keys(DICTS.en).sort();
  assert(fr.length > 0, 'DICTS.fr non vide');
  assertEq(fr.length, en.length, 'nb de clés');
  fr.forEach((k, i) => assertEq(k, en[i], `clé n°${i + 1} (attendue ${k}, obtenue ${en[i]})`));
});

test('les 9 clés ex.E1…ex.E9 existent (non vides) dans les deux dictionnaires', () => {
  for (let i = 1; i <= 9; i++) {
    const k = `ex.E${i}`;
    assert(typeof DICTS.fr[k] === 'string' && DICTS.fr[k].length > 0, `${k} manquante en FR`);
    assert(typeof DICTS.en[k] === 'string' && DICTS.en[k].length > 0, `${k} manquante en EN`);
  }
});

// ---------- t() et fmt() en FR ----------------------------------
test("t('app.title') FR = 'Oscillateurs MHS & Énergie'", () => {
  assertEq(t('app.title'), 'Oscillateurs MHS & Énergie');
});

test('fmt(1.5, 2) FR = "1,50" (virgule décimale FR — R-T4-B)', () => {
  assertEq(fmt(1.5, 2), '1,50');
});

// ---------- Bascule EN (G13) ------------------------------------
test("setLang('en') → t('app.title') change (EN = 'SHM Oscillators & Energy')", () => {
  const avant = t('app.title');
  setLang('en');
  assertEq(getLang(), 'en');
  assert(t('app.title') !== avant, `t('app.title') doit changer (avant = ${avant})`);
  assertEq(t('app.title'), 'SHM Oscillators & Energy');
});

test("persistance : après setLang('en'), store.getItem('lang') = 'en'", () => {
  setLang('en');
  assertEq(store.getItem('lang'), 'en');
});

test("setLang('zz') ignoré : langue et traductions inchangées", () => {
  setLang('zz');
  assertEq(getLang(), 'en');
  assertEq(t('app.title'), 'SHM Oscillators & Energy');
});

test('fmt(1.5, 2) EN = "1.50" (point décimal EN — R-T4-B)', () => {
  assertEq(fmt(1.5, 2), '1.50');
});

// ---------- fmtE : J / mJ (G2) -----------------------------------
test('fmtE(0.05) se termine par "mJ" (< 0,1 J → millijoules)', () => {
  assert(fmtE(0.05).endsWith('mJ'), `fmtE(0.05) = ${fmtE(0.05)}`);
});

test('fmtE(0.5) se termine par " J" (≥ 0,1 J → joules)', () => {
  assert(fmtE(0.5).endsWith(' J'), `fmtE(0.5) = ${fmtE(0.5)}`);
});

finish();
