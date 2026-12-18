# Plan d'implémentation — PWA « Oscillateurs MHS & Énergie »

**Date :** 18/12/2026 — **Statut :** prêt pour exécution
**Spécification (source de vérité, approuvée) :** `docs/superpowers/specs/2026-12-17-oscillateurs-mhs-design.md`
**Référence UI :** mockup v2 approuvé (`.superpowers/brainstorm/content.html` dans le repo parent)

## Conventions d'exécution

- Vanilla ES modules, zéro build, zéro npm, zéro dépendance externe (D12).
- Déploiement : dossier `oscillateurs/` → `git init` (tâche 1) ; commits fréquents, messages en FR.
- Contrats physiques : `g = 9,81 m/s²` fixe ; petits angles (D5).
- Contrats couleur (D3/A4) : `--ec:#0071e3`, `--ep:#ff9f0a`, `--f:#ff3b30`, `--v:#34c759`.
- i18n (D17) : FR par défaut, point d'entrée unique `t("clé")`, choix mémorisé en `localStorage("lang")`.
- Ordre TDD par tâche : **test → implémentation → exécution → commit**.

## Fichiers

| Fichier | Rôle | Testé sous |
|---|---|---|
| `index.html` | Squelette : header (titre + bascule FR/EN), 3 onglets, sections | navigateur |
| `css/styles.css` | Layout mobile-first, cibles ≥ 44 px, empilement < 860 px (D2) | navigateur |
| `js/physics.js` | Plages, défauts, ω/T, états θ(t)/x(t), énergies, format J/mJ | **Node** |
| `js/i18n.js` | Dictionnaires FR/EN, `t`, `setLang`, `fmt`, persistance | **Node** |
| `js/render.js` | Scènes SVG pendule/ressort, flèches v (verte) / F (rouge), θ | navigateur |
| `js/energy.js` | Barres Éc/Ep + valeurs + équations horaires numériques | navigateur |
| `js/readout.js` | Catégorie de phase + phrase pédagogique | **Node** (logique) + navigateur (chaînes) |
| `js/table.js` | Tableau de correspondance G6, toujours visible (D16) | navigateur |
| `js/controls.js` | Curseur + saisie synchronisés, clamp + flash, play/pause, curseur position (D14) | navigateur |
| `js/exercises.js` | 9 cartes + checks auto + reset à l'entrée (D15) | **Node** (checks) + navigateur |
| `js/app.js` | Onglets, boucle rAF, bascule langue, wiring exercices | navigateur |
| `manifest.webmanifest`, `sw.js`, `icons/*` | PWA (D11) | navigateur + script |
| `tools/make-icons.mjs`, `tools/serve.mjs` | Outils de dev (PNG maison, serveur local) | Node |
| `test/_harness.mjs`, `test/*.test.mjs`, `test/browser.html`, `test/browser.mjs` | Tests | — |

## Stratégie de test

- **Node** : `test/_harness.mjs` = mini-runner (`test(nom, fn)`, `assertEq`, rapport + exit code). Commande : `node test/<nom>.test.mjs`.
- **Navigateur** : `test/browser.html` + `test/browser.mjs` (mêmes assertions, rendu ✓/✗ dans la page). À servir : `node tools/serve.mjs 8080` puis ouvrir `http://localhost:8080/test/browser.html` (les ES modules refusent `file://` sous Chrome).
- Les modules Node (`physics`, `i18n`, `exercises.check`, `readout.phaseCategory`) sont importés par les deux mondes → un seul code.

---

## Task 1 — Squelette (scaffolding)

**Fichiers :** `index.html`, `css/styles.css`, `js/app.js` (module vide), `git init`.

1. `git init` dans `oscillateurs/` (dépôt propre, indépendant du repo parent).
2. `index.html` exact (la section spring est **symétrique**, ids `-spring` ; `#view-spring` contient : `#ex-banner-spring`, `#svg-spring`, `#readout-spring`, `#controls-spring`, `#play-spring`, `#pos-spring`, `#energy-spring`, `#equations-spring`) :

```html
<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Oscillateurs MHS & Énergie</title>
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icons/icon-192.png" type="image/png">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<meta name="theme-color" content="#0071e3">
<link rel="stylesheet" href="css/styles.css">
</head>
<body>
<header class="appbar">
  <h1 data-i18n="app.title">Oscillateurs MHS & Énergie</h1>
  <div class="lang" role="group">
    <button id="lang-fr" class="lang-btn" aria-pressed="true">FR</button>
    <button id="lang-en" class="lang-btn" aria-pressed="false">EN</button>
  </div>
</header>
<nav class="tabs" role="tablist">
  <button role="tab" id="tab-pendulum"  aria-selected="true"  data-i18n="tab.pendulum">🕰 Pendule simple</button>
  <button role="tab" id="tab-spring"    aria-selected="false" data-i18n="tab.spring">🌀 Masse-ressort</button>
  <button role="tab" id="tab-exercises" aria-selected="false" data-i18n="tab.exercises">📝 Exercices</button>
</nav>
<main>
  <section id="view-pendulum" role="tabpanel" aria-labelledby="tab-pendulum">
    <div id="ex-banner-pendulum" class="ex-banner" hidden></div>
    <div class="stage"><svg id="svg-pendulum" viewBox="0 0 400 300" role="img"></svg></div>
    <p id="readout-pendulum" class="readout" aria-live="polite"></p>
    <div id="controls-pendulum" class="controls"></div>
    <div class="transport">
      <button id="play-pendulum" class="btn transport-btn" aria-pressed="true"></button>
      <button id="reset-pendulum" class="btn transport-btn" data-i18n="reset">Réinitialiser</button>
      <label class="pos"><span data-i18n="pos.label">Position</span>
        <input type="range" id="pos-pendulum" min="0" max="359" step="1" value="0"></label>
    </div>
    <div id="energy-pendulum" class="energy"></div>
    <div id="equations-pendulum" class="equations"></div>
  </section>
  <section id="view-spring" role="tabpanel" aria-labelledby="tab-spring" hidden>
    <div id="ex-banner-spring" class="ex-banner" hidden></div>
    <div class="stage"><svg id="svg-spring" viewBox="0 0 400 300" role="img"></svg></div>
    <p id="readout-spring" class="readout" aria-live="polite"></p>
    <div id="controls-spring" class="controls"></div>
    <div class="transport">
      <button id="play-spring" class="btn transport-btn" aria-pressed="true"></button>
      <button id="reset-spring" class="btn transport-btn" data-i18n="reset">Réinitialiser</button>
      <label class="pos"><span data-i18n="pos.label">Position</span>
        <input type="range" id="pos-spring" min="0" max="359" step="1" value="0"></label>
    </div>
    <div id="energy-spring" class="energy"></div>
    <div id="equations-spring" class="equations"></div>
  </section>
  <section id="view-exercises" role="tabpanel" aria-labelledby="tab-exercises" hidden>
    <div id="ex-list" class="ex-list"></div>
  </section>
  <section id="corr" class="corr"><div id="corr-table"></div></section>
</main>
<script type="module" src="js/app.js"></script>
</body>
</html>
```

3. `js/app.js` : `/* app — câblé en tâche 15 */` (module vide).
4. `css/styles.css` — socle (complété aux tâches 7–13) :

```css
:root { --ec:#0071e3; --ep:#ff9f0a; --f:#ff3b30; --v:#34c759;
        --ink:#1c1c1e; --line:#e5e5ea; --bg:#fff; }
* { box-sizing:border-box }
body { margin:0; font-family:system-ui,Segoe UI,Roboto,sans-serif; color:var(--ink); background:var(--bg) }
.appbar { display:flex; justify-content:space-between; align-items:center;
          padding:10px 16px; background:var(--ec); color:#fff; }
.appbar h1 { font-size:1.05rem; margin:0 }
.lang-btn { min-width:44px; min-height:44px; margin-left:8px; border:2px solid #fff;
            background:transparent; color:#fff; border-radius:10px; font-weight:600; cursor:pointer }
.lang-btn[aria-pressed="true"] { background:#fff; color:var(--ec) }
.tabs { display:flex }
.tabs [role=tab] { flex:1; min-height:48px; border:0; background:#fff; font-size:.95rem;
                   border-bottom:3px solid transparent; cursor:pointer }
.tabs [role=tab][aria-selected="true"] { border-bottom-color:var(--ec); font-weight:700 }
main { max-width:1080px; margin:0 auto; padding:12px 16px 48px }
.stage svg { width:100%; height:auto; display:block }
.btn { min-height:44px; min-width:44px; border-radius:10px; border:1px solid var(--line);
       background:#fff; font-size:1rem; cursor:pointer }
.pos input[type=range] { min-height:44px }
[hidden] { display:none !important }
```

**Vérification :** ouvrir `http://localhost:8080/` (serveur de la tâche 2, ou n'importe quel serveur) → 3 onglets, sous-titre de section vides mais squelette visible, aucun `console.error`.
**Commit :** `chore: squelette HTML/CSS + dépôt git`

## Task 2 — PWA : manifest, service worker, icônes, serveur de dev

**Fichiers :** `manifest.webmanifest`, `sw.js`, `tools/make-icons.mjs`, `tools/serve.mjs`, `icons/*.png` (générés), ajouts dans `index.html`.

1. `tools/make-icons.mjs` — PNG générés à la main (zéro npm) : `node:zlib` pour l'IDAT, encodeur minimal (~80 lignes : table CRC32, chunks IHDR/IDAT/IEND, scanlines filtre 0, buffer RGBA).
   **Design de l'icône** (carré bleu `#0071e3`) : pivot blanc (50 %, 22 %), tige blanche vers le boulet, boulet = disque blanc bas à droite, arc orange (`#ff9f0a`, couleur Ep) autour du pivot. Dessin par remplissage pixel simple (disques + segments épais).
   Sorties : `icons/icon-192.png`, `icons/icon-512.png`, `icons/apple-touch-icon.png` (180 px) — chacune < 20 kB (budget A3/1 Mo).

2. `manifest.webmanifest` :

```json
{
  "name": "Oscillateurs MHS & Énergie",
  "short_name": "Oscillateurs",
  "lang": "fr",
  "start_url": "./",
  "scope": "./",
  "display": "standalone",
  "background_color": "#ffffff",
  "theme_color": "#0071e3",
  "icons": [
    { "src": "icons/icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any" },
    { "src": "icons/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any" },
    { "src": "icons/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
  ]
}
```

3. `sw.js` — cache-first (D11/A3) : `CACHE = 'oscillateurs-v1'` ; `install` → `caches.addAll` de TOUT l'app (assets + 3 icônes) ; `activate` → purge des vieux caches + `clients.claim()` ; `fetch` → navigation : `./index.html` depuis le cache sinon réseau ; tout le reste : cache sinon réseau (et mise en cache de la réponse).
   **Règle de version** : tout changement d'asset → incrémenter `CACHE` (v2, v3…) au prochain déploiement.

4. `tools/serve.mjs` — serveur statique sans dépendance (`node:http`) : `node tools/serve.mjs [port]` (défaut 8080), écoute `0.0.0.0`, affiche l'IP LAN pour le téléphone, MIME corrects (`text/javascript` pour `.js`, `text/webmanifest` pour `.webmanifest`, `image/png`, `text/css`), `index.html` par défaut, 404 propre.

5. Ajouts dans `<head>` d'`index.html` :
   - `<meta name="color-scheme" content="light">` (B4 : thème clair forcé, pas de mode sombre à gommer) ;
   - enregistrement du SW après chargement :
     ```html
     <script>if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js')); </script>
     ```

**Vérification :** `node tools/make-icons.mjs` → 3 PNG valides (ouvrables, tailles affichées) ; `node tools/serve.mjs` → Chrome → « Installer l'application » → icône + nom corrects ; DevTools → Network → *Offline* → rechargement → l'app fonctionne intégralement (A3).
**Commit :** `feat: PWA (manifest, service worker, icônes, serveur de dev)`

---

## Task 3 — Moteur physique pur (TDD, testé sous Node)

**Fichiers :** `test/_harness.mjs`, `test/physics.test.mjs`, `js/physics.js`, **+ `package.json`** (ratifié, voir R8).

> **Ratification R8 — `package.json` requis.** Sans `{"type":"module"}`, Node 18.17.1 charge `js/physics.js` (ESM `.js`) en CommonJS → `node test/physics.test.mjs` échoue (`SyntaxError: Named export 'DEFAULTS' not found`). C'est le fichier minimal toléré : 3 lignes, 0 dépendance, 0 script. Inerte pour la PWA (non servi, non référencé par le navigateur) et **exclu du pré-cache SW**. Ne pas le ré-flagger en revue.

**Étapes TDD :** 1) écrire le mini-runner ; 2) écrire `test/physics.test.mjs` **en entier** ; 3) `node test/physics.test.mjs` → échec (pas de `physics.js`) ; 4) implémenter `js/physics.js` ; 5) → tout vert ; 6) commit.

**Runner** `test/_harness.mjs` :

```js
let pass = 0, fail = 0;
export function test(name, fn) {
  try { fn(); pass++; console.log('  ✓ ' + name); }
  catch (e) { fail++; console.error('  ✗ ' + name + '\n    ' + e.message); }
}
export const assert = (c, m) => { if (!c) throw new Error(m || 'assertion'); };
export const assertEq = (a, b, m) => { if (a !== b) throw new Error((m || 'assertEq') + ` — attendu ${b}, obtenu ${a}`); };
export const assertClose = (a, b, tol = 1e-6, m) => { if (Math.abs(a - b) > tol) throw new Error((m || 'assertClose') + ` — |${a} − ${b}| > ${tol}`); };
export function finish() { console.log(`\n${pass} ok, ${fail} échec(s)`); process.exit(fail ? 1 : 0); }
```

**Contrat d'API** de `js/physics.js` (toutes les tâches suivantes l'utilisent — le tenir à jour) :

```js
export const G = 9.81;
export const RANGES = {
  pendulum: { L: [0.3, 2.7], theta0: [5, 75], m: [0.1, 2.0] },
  spring:   { k: [5, 100],   m: [0.1, 2.0],  A: [0.02, 0.25] },
};
export const DEFAULTS = {
  pendulum: { L: 1.00, theta0: 30, m: 0.50 },
  spring:   { k: 10,    m: 0.50,   A: 0.15 },
};
export const rad = d => d * Math.PI / 180;

// Pendule, petits angles (D5) — theta en rad, v = dθ/dt
export const pendOmega  = L => Math.sqrt(G / L);
export const pendPeriod = L => 2 * Math.PI * Math.sqrt(L / G);
export function pendState(t, { L, theta0 }) {
  const w = pendOmega(L), a0 = rad(theta0);
  return { theta: a0 * Math.cos(w * t), v: -a0 * w * Math.sin(w * t) };
}
export function pendEnergy({ L, m, theta0, theta }) {
  const Ep = m * G * L * (1 - Math.cos(theta));          // potentiel réel
  const E  = m * G * L * (1 - Math.cos(rad(theta0)));    // constante par construction
  return { Ep, E, Ec: E - Ep };                          // → Éc + Ep = E, exact
}

// Masse-ressort
export const springOmega  = (k, m) => Math.sqrt(k / m);
export const springPeriod = (k, m) => 2 * Math.PI * Math.sqrt(m / k);
export function springState(t, { k, m, A }) {
  const w = springOmega(k, m);
  const x = A * Math.cos(w * t);
  return { x, v: -A * w * Math.sin(w * t), F: -k * x };
}
export function springEnergy({ k, x, A }) {
  const Ep = 0.5 * k * x * x;
  const E  = 0.5 * k * A * A;
  return { Ep, E, Ec: E - Ep };
}

// Robustesse saisie (G8/A2) : "9999" → max ; "" / "abc" → null (on garde l'ancienne valeur)
export function parseAndClamp(raw, { min, max }) {
  const n = typeof raw === 'number' ? raw : parseFloat(String(raw).replace(',', '.'));
  if (!Number.isFinite(n)) return null;
  return Math.min(max, Math.max(min, n));
}
```

**Note physique (contrat pédagogique)** : l'énergie du pendule est calculée avec le potentiel réel `mgL(1 − cos θ)` et **Éc = E_tot − Ep** : la somme Éc + Ep est alors **exactement** constante dans l'app (message « conservation de l'énergie »), même aux bords 5°/75° (B4). L'équation affichée reste la MHS θ(t) = θ₀·cos(ωt) (modèle enseigné, D5).

**Tests** `test/physics.test.mjs` (extraits obligatoires) :
- `pendPeriod(1)` ≈ 2,0061 s ; `springPeriod(10, 0.5)` ≈ 1,40496 s (tol 1e-4). — **Ratification R9** : la valeur initiale « 1,4046 » était une coquille (hors de sa propre tolérance) ; la vraie valeur est `2π·√(0,5/10) = 1,4049630… s`. Le test est ancré à la valeur correcte.
- `pendState(0, …)` → θ = rad(30), v = 0 ; à t = T/4 → θ ≈ 0 et v ≈ −θ₀·ω.
- **Conservation (contrat)** : pour t ∈ {0, T/8, T/4, 3T/8, T/2}, `Ec + Ep === E` (tol 1e-9), pendule ET ressort.
- Ressort en x = 0 → Ep = 0, Ec = E, F = 0 ; en x = +A → Ep = E, Ec = 0, F = −kA.
- Bordes (B4) : `pendEnergy` avec θ₀ = 5° et 75° → somme conservée ; `springEnergy` avec A = 0,02 et 0,25 m → mêmes invariants.
- `parseAndClamp` : `"9999"` → 2,7 ; `"-5"` → 0,3 ; `""` → null ; `"abc"` → null ; `"1,2"` → 1,2 (virgule FR) ; `1.5` (number) → 1,5.

**Commit :** `feat: moteur physique pur (tests Node verts)`

## Task 4 — i18n FR/EN (D17, G13) — TDD Node

**Fichiers :** `test/i18n.test.mjs`, `js/i18n.js`.

**Étapes TDD :** test → rouge → implémentation → vert → commit.

```js
// js/i18n.js
const DICTS = { fr: { /* … */ }, en: { /* … */ } };
const store = (typeof localStorage !== 'undefined') ? localStorage : (() => {
  const m = new Map(); return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, v) };
})();
let lang = DICTS[store.getItem('lang')] ? store.getItem('lang') : 'fr';   // FR par défaut
export const getLang = () => lang;
export function setLang(l) { if (DICTS[l]) { lang = l; store.setItem('lang', l); } }
export const t = k => DICTS[lang][k] ?? DICTS.fr[k] ?? k;
export const fmt = (x, d = 2) => Number(x).toLocaleString(lang === 'fr' ? 'fr-FR' : 'en-US',
  { minimumFractionDigits: d, maximumFractionDigits: d });
export function fmtE(j) { return Math.abs(j) < 0.1 ? fmt(j * 1000, 0) + ' mJ' : fmt(j, 2) + ' J'; }
```

**Liste de clés exhaustive** (une seule source — `index.html` n'utilise que `data-i18n` avec ces clés) :

| Clé | FR | EN |
|---|---|---|
| `app.title` | Oscillateurs MHS & Énergie | SHM Oscillators & Energy |
| `tab.pendulum` / `tab.spring` / `tab.exercises` | 🕰 Pendule simple / 🌀 Masse-ressort / 📝 Exercices | 🕰 Simple pendulum / 🌀 Mass–spring / 📝 Exercises |
| `reset` · `pos.label` | Réinitialiser · Position | Reset · Position |
| `play` · `pause` | Lecture · Pause | Play · Pause |
| `param.L` · `param.theta0` · `param.m` · `param.k` · `param.A` | L — longueur · θ₀ — amplitude · m — masse · k — raideur · A — amplitude | L — length · θ₀ — amplitude · m — mass · k — stiffness · A — amplitude |
| `unit.m` · `unit.deg` · `unit.kg` · `unit.Nm` | m · ° · kg · N/m | m · ° · kg · N/m |
| `energy.ec` · `energy.ep` | Éc — cinétique · Ep — potentielle | Ec — kinetic · Ep — potential |
| `energy.total` · `energy.conservation` | Énergie totale · Éc + Ep = E_tot = constante | Total energy · Ec + Ep = E_tot = constant |
| `eq.title` | Équations horaires | Equations of motion |
| `readout.extreme` | Extrême : v = 0, Ep max, force de rappel max | Extreme: v = 0, Ep max, restoring force max |
| `readout.equilibrium` | Équilibre : F = 0, Ec max, \|v\| = v_max | Equilibrium: F = 0, Ec max, \|v\| = v_max |
| `readout.converting` | Conversion Ep ↔ Ec — l'énergie totale est constante. | Converting Ep ↔ Ec — total energy is constant. |
| `table.title` | Correspondance pendule ↔ ressort | Pendulum ↔ spring correspondence |
| `table.col.pendulum` · `table.col.spring` | Pendule · Ressort | Pendulum · Spring |
| `table.row.pos` · `table.row.omega` · `table.row.T` · `table.row.force` · `table.row.energy` | Position · ω² · Période T · Force de rappel · Énergie | Position · ω² · Period T · Restoring force · Energy |
| `ex.prev` · `ex.next` | ← Précédent · Suivant → | ← Previous · Next → |
| `ex.ok` · `ex.ko` · `ex.reflect` | ✓ C'est ça ! · ✗ Pas encore — continue · Réflexion — à vérifier avec le prof | ✓ That's it! · ✗ Not yet — keep going · Reflection — check with your teacher |
| `ex.E1` … `ex.E9` | (consignes de la doc §8) | traductions ci-dessous |

Consignes EN : E1 « Increase L, watch T. Then, with L fixed, increase θ₀, watch T. What do you conclude? » · E2 « Change m then k, watch T. Then change A with m and k fixed, watch T. » · E3 « Use the position slider to place the oscillator at x = 0. What are v, Ep, F? » · E4 « … at x = +A. What are F, v, Ep? » · E5 « Find L so that T = 3.00 s. » · E6 « Find m so that T = 1.00 s with k = 10 N/m. » · E7 « Compare the equations of motion. Replace g/L with k/m: what stays the same? » · E8 « When is the speed maximal? Justify with the arrows. » · E9 « Change m (pendulum mass). Watch T then E. What do you notice? »

**Formules et unités identiques dans les deux langues** (D17) : les cellules du tableau et les équations sont neutres, seules les libellés passent par `t()`.

**Tests** `test/i18n.test.mjs` :
- `getLang()` = `'fr'` au départ (défaut, B4/FR) ;
- **complétude** : `Object.keys(DICTS.fr)` et `Object.keys(DICTS.en)` sont strictement les mêmes ensembles (B4 : aucune chaîne orpheline possible) ;
- `setLang('en')` → `t('app.title')` change ; `setLang('zz')` → ignoré ;
- persistance : après `setLang('en')`, `store.getItem('lang')` = `'en'` ;
- `fmt(1.5, 2)` → `'1,5'` en FR, `'1.5'` en EN ;
- `fmtE(0.05)` se termine par `'mJ'` ; `fmtE(0.5)` se termine par `' J'` ;
- les 9 clés `ex.E*` existent dans les deux dictionnaires.

**Commit :** `feat: i18n FR/EN (dictionnaires, fmt, persistance — tests verts)`

---

## Task 5 — Renderers SVG (navigateur)

**Fichier :** `js/render.js` (testé en tâche 12).

Deux fonctions pures DOM (aucun état global), API :

```js
export const COLORS = { ec: '#0071e3', ep: '#ff9f0a', v: '#22c55e', F: '#ef4444' };  // contrat B8, unique source
export function renderPendulum(svg, { L, theta, v })   // theta en rad
export function renderSpring(svg, { x, A, v, F })
export function arrow(parent, x1, y1, x2, y2, color, width = 4)  // trait + pointe
```

**Pendule** (viewBox 400×300) : pivot (200, 40) ; rayon visuel `R = 70 + (L − 0,3) / 2,4 · 120` px (L = 0,3 → 70 px ; L = 2,7 → 190 px ; le boulet reste dans le viewBox pour θ jusqu'à 75°) ; boulet (200 + R·sin θ, 40 + R·cos θ), rayon 14 px, couleur encre ; tige gris ; **arc orange** (couleur Ep) de la verticale à θ, rayon 40 px, avec l'étiquette « θ = 30° » (via `t()`/`fmt`) ; **flèche v verte** (B8 : verte comme le ressort) tangente au mouvement, longueur ∝ |v| (max 60 px), **flèche F rouge** tangente, direction opposée au déplacement (rappel vers l'équilibre) ; au repos (v = 0) la flèche verte n'existe pas (longueur 0 → non dessinée).

**Ressort** (viewBox 400×300) : mur vertical gris à x = 40 (hachures) ; équilibre de la masse en X = 240 ; position du centre de la masse `X = 240 + (x / 0,25) · 120` px (x = ±0,25 m → 360 / 120 px, toujours > mur + largeur masse) ; ressort en zigzag (8 spires, chemin recalculé à chaque frame) du mur au bord gauche de la masse ; masse = carré de côté `18 + (m − 0,1) / 1,9 · 14` px ; **ligne verticale pointillée** en x = 240 + étiquette « x = 0 » ; **flèche v verte** et **flèche F rouge** horizontales, au centre de la masse, longueurs ∝ |v| (max 60 px) et |F| (max 60 px), directions par le signe.

**Règles communes** : `clear(svg)` avant chaque dessin ; aucune valeur hors plage possible (les entrées passent par `parseAndClamp`) ; aucun `console.error` aux bornes θ₀ = 5°/75°, x = ±A.

**Vérification (manuelle, navigateur) :** `node tools/serve.mjs` → les deux scènes se dessinent aux valeurs par défaut ; flèches v/F aux bonnes couleurs (B8/D3) ; pas d'exception console.
**Commit :** `feat: scènes SVG pendule et ressort (flèches v/F contractuelles)`

## Task 6 — Énergie + équations horaires numériques (partie pure testée Node)

**Fichiers :** `test/energy.test.mjs`, `js/energy.js`.

```js
// js/energy.js — import { fmt, fmtE, t } from './i18n.js'
export function barPercents(E, Ec, Ep) {          // pur, testable Node
  if (E <= 0) return { ec: 0, ep: 0 };
  const cl = v => Math.max(0, Math.min(100, (v / E) * 100));
  return { ec: cl(Ec), ep: cl(Ep) };
}
export const vMaxPend = ({ L, theta0 }) => Math.abs(Math.sin(rad(theta0))) * Math.sqrt(G / L);   // m/s
export const vMaxSpring = (k, m, A) => A * Math.sqrt(k / m);                                      // m/s
export function renderEnergy(box, { Ec, Ep, E })   // 2 barres (Éc bleu #0071e3, Ep orange #ff9f0a)
  // + valeurs fmtE(Ec), fmtE(Ep), fmtE(E) + phrase « Éc + Ep = E_tot = constante » (data-i18n)
export function renderEquations(box, type, params) // θ(t) = θ₀ cos(ωt) avec θ₀, ω, T numériqués
  // ressort : x(t) = A cos(ωt) avec A, ω, T numériqués ; v_max et E affichés
```

**Tests** `test/energy.test.mjs` :
- `barPercents(1, 0.4, 0.6)` → `{ec: 40, ep: 60}` ; `barPercents(1, 0.7, 0.3)` → 70/30 ;
- `barPercents(0, 0, 0)` → `{ec: 0, ep: 0}` (pas de NaN — E = 0 possible si A → 0 via clamp non, mais garde) ;
- `vMaxSpring(10, 0.5, 0.15)` ≈ 0,30 m/s (tol 1e-6) ; `vMaxPend({L:1, theta0:30})` ≈ sin(30°)·√9,81 ≈ 0,493 ;
- invariants : pour tout θ, `Ec + Ep` constant (déjà couvert tâche 3, ici on vérifie que `barPercents` reflète le contrat : `ec + ep` ≈ 100 ± 1e-6 sur 10 positions).

**Commit :** `feat: barres d'énergie + équations numériques (partie pure testée)`

---

## Task 7 — Lecture pédagogique de l'instant (logique pure testée Node)

**Fichier :** `js/readout.js` (logique) + rendu DOM.

```js
export function phase({ x, A, xIsPosMax = false }) {  // pur : x/A ∈ [−1, 1]
  const r = A > 0 ? x / A : 0;
  if (Math.abs(r) > 0.95) return 'extreme';
  if (Math.abs(r) < 0.05) return 'equilibrium';
  return 'converting';
}
export function renderReadout(box, phaseKey)  // t('readout.' + phaseKey), couleur de la pastille
```

**Tests** `test/readout.test.mjs` :
- `phase({x: 0.15, A: 0.15})` → `'extreme'` ; `phase({x: -0.15, A: 0.15})` → `'extreme'` ;
- `phase({x: 0, A: 0.15})` → `'equilibrium'` ;
- `phase({x: 0.05, A: 0.15})` → `'converting'` (0,05/0,15 ≈ 0,33) ;
- bornes : `phase({x: 0.143, A: 0.15})` → `'extreme'` (0,95) ; `phase({x: 0.142, A: 0.15})` → `'converting'` ;
- `phase({x: 0, A: 0})` → `'equilibrium'` (A = 0, pas de division par zéro).

**Commit :** `feat: lecture pédagogique de l'instant (phase — tests verts)`

## Task 8 — Table de correspondance pendule ↔ ressort (G6, D16)

**Fichier :** `js/table.js` (DOM ; le contenu numérique vient de `physics.js`).

```js
export function renderTable(table, { pend, spr })
// pend = { L, theta0, m }, spr = { k, m, A }
```

Colonnes : grandeur | Pendule | Ressort — 5 lignes, cellules numériquées via `fmt`/`fmtE` :

| Ligne (clé) | Pendule | Ressort |
|---|---|---|
| `table.row.pos` | θ (max θ₀) | x (max A) |
| `table.row.omega` | ω = √(g/L) = **…** s⁻¹ | ω = √(k/m) = **…** s⁻¹ |
| `table.row.T` | T = **…** s | T = **…** s |
| `table.row.force` | F ≈ −mg θ (tangentiel) | F = −kx |
| `table.row.energy` | E = mgL(1−cos θ₀) = **…** J | E = ½kA² = **…** J |

Toujours visible dans les deux onglets (D16) : une instance par onglet, rafraîchie à chaque changement de paramètre. La bascule d'onglet suffit à comparer (pas de vue côte à côte).

**Vérification (manuelle, navigateur)** : changer L → T pendule change, T ressort inchangé ; changer k → l'inverse ; les valeurs correspondent à `physics.js`.
**Commit :** `feat: table de correspondance (G6/D16)`

---

## Task 9 — Contrôles : curseurs + champs synchronisés, transport, curseur position

**Fichier :** `js/controls.js` (DOM, testé en tâche 12).

API : `attachControls(type, state, onChange)` — `state` = `{ L, theta0, m }` ou `{ k, m, A }`, muté en place ; `onChange()` appelé après chaque changement.

**Par paramètre** (5 total) : curseur + `<input inputmode="decimal">` dans la même ligne (G8, D9) :
- curseur `input` → écrit dans le champ (`fmt(v, 2)`), appel `onChange()` ;
- champ `input` → `parseAndClamp(raw, RANGES[type][p])` : si `null` on ne change rien (on garde l'ancienne valeur, G8/A2) ; sinon clamp → curseur, `onChange()` ;
- `change` / `blur` : si la valeur saisie a été clampée, le champ affiche la valeur clampée et la ligne fait un **flash** (classe `.flash` 600 ms, B5) ;
- cibles tactiles ≥ 44 px (A1) ; l'espacement entre curseur et champ ≥ 12 px.

**Transport** : `#play-type` bascule `aria-pressed` + icône play/pause (SVG inline, pas de police) ; `#reset-type` → état aux défauts (`DEFAULTS[type]`) + `onChange()` (D2) ; le **curseur position** `#pos-type` (D14) : 0–359 « degrés de phase », valeur = instant t tel que la phase = ωt mod 2π — en lecture l'app gèle sur cet instant, en pause un glissier repositionne directement l'instant (B2).

**Règles** : aucune écriture hors plage (tous les flux passent par `parseAndClamp`) ; pas de `console.error` sur saisie « 9999 » ou « abc » (B5) ; la langue des libellés est gérée par `data-i18n` (les valeurs numériques se ré-écrivent à chaque bascule via `fmt`).

**Vérification (manuelle, navigateur)** : chaque paramètre modifiable par les deux voies, synchronisé ; « 9999 » → clamp + flash ; « abc » → rien ne change.
**Commit :** `feat: contrôles (curseurs+champs synchronisés, transport, position)`

## Task 10 — Exercices E1–E9 (logique de check testée Node)

**Fichiers :** `test/exercises.test.mjs`, `js/exercises.js`.

**Modèle de données** (une seule source) :

```js
export const EXERCISES = [
  { id: 'E1', type: 'pendulum', text: 'ex.E1', check: 'E1' },
  { id: 'E2', type: 'spring',   text: 'ex.E2', check: 'E2' },
  { id: 'E3', type: 'spring',   text: 'ex.E3', check: 'E3' },
  { id: 'E4', type: 'spring',   text: 'ex.E4', check: 'E4' },
  { id: 'E5', type: 'pendulum', text: 'ex.E5', check: 'E5' },
  { id: 'E6', type: 'spring',   text: 'ex.E6', check: 'E6' },
  { id: 'E7', type: 'both',     text: 'ex.E7', check: 'reflect' },
  { id: 'E8', type: 'both',     text: 'ex.E8', check: 'reflect' },
  { id: 'E9', type: 'pendulum', text: 'ex.E9', check: 'E9' },
];

// snapshot = { pend: {L, theta0, m, pos}, spr: {k, m, A, pos} }  (pos : 0–359, D14)
export function exerciseCheck(check, snap) → 'ok' | 'ko' | 'reflect'
```

**Critères de check** (valeurs par défaut = D2 ; tolérances pédagogiques) :
- **E1** (pendule) : `ok` si L > 1,00 ET θ₀ > 30° ; `ko` sinon.
- **E2** (ressort) : `ok` si A ≠ 0,15 ET (m ≠ 0,50 ou k ≠ 10) ; `ko` sinon.
- **E3** (ressort, position) : `ok` si pos ∈ {90, 270} (x = 0) ; `ko` sinon.
- **E4** (ressort, position) : `ok` si pos ≤ 1 ou pos ≥ 359 (x = +A) ; `ko` sinon.
- **E5** (pendule) : `ok` si T(pend) ∈ [2,95 ; 3,05] s (L ≈ 2,24 m) ; `ko` sinon.
- **E6** (ressort, k fixé à 10) : `ok` si k = 10 ET m ∈ [0,24 ; 0,27] kg (T ≈ 1,00 s) ; `ko` sinon.
- **E7/E8** : toujours `reflect` (exercice d'observation, pas de réponse unique — consigne à valider avec le prof, B7).
- **E9** (pendule) : `ok` si m ≠ 0,50 kg (T invariance à observer) ; `ko` sinon.

**Comportement UI** :
- onglet Exercices : liste des 9 cartes (titre = `t(text)`), bouton « Faire cet exercice » par carte ;
- à l'entrée dans un exercice (D15) : l'oscillateur concerné est **réinitialisé aux défauts** (D2), l'onglet correspondant est activé, l'exercice reste visible en bandeau au-dessus de l'oscillateur avec sa consigne et son résultat ;
- résultat recalculé à chaque `onChange` (curseurs/champs/position) et affiché : `ex.ok` / `ex.ko` / `ex.reflect` (B4 : la bascule FR/EN pendant l'exercice ne fait qu'appeler `t()` de nouveau — aucun état perdu) ;
- navigation ← Précédent / Suivant → (pas de page, pas de rechargement).

**Tests** `test/exercises.test.mjs` :
- E5 : snapshot L = 2,24 → `ok` ; L = 1,0 → `ko` ; L = 0,5 → `ko`.
- E6 : k = 10, m = 0,253 → `ok` ; k = 10, m = 0,5 → `ko` ; k = 20, m = 0,253 → `ko` (k modifié).
- E3 : pos = 90 → `ok` ; pos = 0 → `ko` ; E4 : pos = 0 → `ok` ; pos = 180 → `ko`.
- E7/E8 : tout snapshot → `reflect`.
- E1 : L = 1,2, θ₀ = 40 → `ok` ; L = 1,0, θ₀ = 40 → `ko`.
- E9 : m = 1,0 → `ok` ; m = 0,5 → `ko`.

**Commit :** `feat: exercices E1–E9 (checks — tests verts)`

## Task 11 — Wiring : onglets, boucle rAF, bascule FR/EN, position

**Fichier :** `js/app.js` (remplace le fichier vide de la tâche 1).

**Boucle d'animation** (≥ 30 i/s, A4) : `requestAnimationFrame` ; `t` global par oscillateur ; si `playing[type]` → `t += dt` (dt depuis `performance.now()`, borné à 100 ms pour éviter les sauts après onglet en arrière-plan) ; sinon `t` gèle sur `tForPos(pos)` (D14 : phase = ωt mod 2π = pos/360·2π → t = pos/360·T ; l'instant est donc **indépendant de ω** — glisser la position change l'instant, pas ω).

**Chaque frame** (si l'onglet est visible et l'état a bougé) : `renderPendulum/renderSpring` → `renderEnergy` (Ec/Ep/E via `physics.js`) → `renderEquations` → `renderReadout` → `renderTable` → `syncControls` (curseurs seulement, pas de réécriture des champs en cours de saisie).

**Bascule FR/EN** (D17) : `#lang-toggle` (FR|EN) dans le header → `setLang()` → `applyI18n(document)`: parcourt `[data-i18n]` → `textContent = t(clé)` ; re-régit tous les textes dynamiques (énergie, équations, readout, table, exercices) ; **aucun rechargement**, aucun état perdu (B4) ; choix persisté en `localStorage('lang')`.

**Onglets** : `#tab-pendulum / #tab-spring / #tab-exercises` — `hidden` sur les sections ; l'onglet actif porte `aria-selected`, `role="tablist"`/`tab`/`tabpanel` accessibles au clavier (flèches ← →).

**Init** : chargement → `applyI18n` → défauts D2 → premier rendu → SW déjà enregistré (tâche 2).

**Vérification (manuelle, navigateur)** : lecture fluide (pas de lag visible) ; pause → curseur position → l'image change ; bascule EN en pleine lecture → tous les labels changent, la lecture continue sans interruption.
**Commit :** `feat: wiring (onglets, boucle rAF, bascule FR/EN, position D14)`

---

## Task 12 — Tests navigateur (regression de fin)

**Fichiers :** `test/browser.html`, `test/browser.mjs`, route dans `tools/serve.mjs` (déjà statique).

`test/browser.mjs` réutilise `test/_harness.mjs` (même API, mais `finish()` écrit le résultat dans le DOM au lieu de `process.exit`) :

```js
// test/browser.mjs — importé par browser.html, tourne dans le navigateur
import { test, assert, assertClose, finish } from './_harness.browser.mjs';
import { pendPeriod, springEnergy, parseAndClamp } from '../js/physics.js';
import { phase } from '../js/readout.js';
import { exerciseCheck } from '../js/exercises.js';
import { renderPendulum, renderSpring, COLORS } from '../js/render.js';
// … (mêmes assertions que Node + 3 tests DOM réels)
```

**Tests DOM** (spécifique navigateur) :
1. `renderPendulum(svg, {L:1, theta: rad(30), v: 0.1})` → le SVG contient l'arc Ep (`COLORS.ep`), la flèche v (`COLORS.v`) et la flèche F (`COLORS.F`) — **contrat B8** — et le boulet est dans le viewBox (x ∈ [0,400], y ∈ [0,300]).
2. `renderSpring(svg, {x:0.1, A:0.15, v:0.05, F:-1})` → la masse est entre le mur (x=40) et le bord droit (x<400), les flèches v/F existent.
3. `renderEnergy` + `renderEquations` + `renderTable` : les valeurs numériques sont dans le DOM (regex `/T\s*=\s*\d/`, `/J/` ou `/mJ/`).

`test/_harness.browser.mjs` : identique à `_harness.mjs` sauf `finish()` → `document.getElementById('results').textContent = …` + `window.__TESTS_DONE__ = true`.

`test/browser.html` : `<div id="results"></div>` + `<script type="module" src="./browser.mjs">` — servi par `node tools/serve.mjs 8080` (ES modules, pas `file://`).

**Vérification** : ouvrir `http://192.168.0.190:8080/test/browser.html` → tous les tests verts (✓), aucun ✗, aucun `console.error`.
**Commit :** `feat: tests navigateur (SVG, énergie, table — verts)`

## Task 13 — README + fiche enseignant (B6)

**Fichiers :** `README.md`, `docs/fiche-enseignant.md`.

**`README.md`** (FR, avec paragraphe EN) :
- ce que c'est, comment l'installer (PWA) ou juste l'ouvrir ;
- lancement serveur de dev : `node tools/serve.mjs [port]` (node ≥ 16, zéro `npm install`) ;
- commandes : `node test/physics.test.mjs` (etc.) pour chaque test Node ; `node tools/make-icons.mjs` pour régénérer les icônes ;
- architecture en 10 lignes (modules `js/*`, contrat couleurs B8, couches testées Node vs navigateur) ;
- budget : total des assets mesuré (A3) + mesure i/s (A4) à noter ici après vérification ;
- RGPD : aucune donnée collectée, `localStorage` local uniquement (D17).

**`docs/fiche-enseignant.md`** (B6) — 2 pages imprimables :
- objectifs pédagogiques (G1–G13 en une liste) ;
- scénario de séance 1 h : exploration libre (5 min) → E1/E2 (10) → E3/E4 avec le curseur position (10) → E5/E6 (10) → E7/E8 comparaison (10) → E9 + conclusion (5) ;
- corrigés : E5 → L = (T/2π)²·g ≈ 2,24 m ; E6 → m = k·(T/2π)² ≈ 0,253 kg ; E3/E4 → grandeurs à x = 0 / x = +A ;
- notes de modélisation : petits angles (D5), g = 9,81 m/s² fixe, énergie du pendule par le potentiel réel (note physique tâche 3), hors périmètre (amortissement, forçage) ;
- tableau des bornes et défauts (D2/D9) pour le calcul de correction.

**Vérification** : README sans faute de commande (les 4 commandes exécutées une à une) ; fiche lisible (pas de référence à un élément non existant).
**Commit :** `docs: README + fiche enseignant`

---

## Task 14 — Vérification finale (definition-of-done) + livraison

1. **Tests** : `node test/physics.test.mjs && node test/i18n.test.mjs && node test/energy.test.mjs && node test/readout.test.mjs && node test/exercises.test.mjs` → tous verts ; `test/browser.html` → tous verts.
2. **PWA** : Chrome (PC) → installer → icône + nom ; *Offline* → l'app complète fonctionne (A3) ; iPhone/iPad/Android → cible ≥ 44 px, lisible à 320 px (A1/A2) ; ≥ 30 i/s sur la machine la plus lente disponible (A4).
3. **i18n** : bascule EN → FR en pleine lecture et en plein exercice → aucun texte orpheline, aucun `undefined` dans le DOM (B4) ; rechargement → la langue choisie persiste.
4. **Budget** : `du -sh` des assets (ou taille affichée par le serveur) < 1 Mo (A3) ; poids de chaque PNG < 20 kB.
5. **Qualité** : aucun `console.error` dans aucune interaction ; `grep -rn "undefined\|NaN" index.html` → rien ; commit final.

**Commit final :** `chore: vérification DoD complète — app livrable`
**Livraison** : l'app est statique → elle se déploie n'importe où (GitHub Pages, nginx, `tools/serve.mjs`) ; le `CACHE` du service worker est prêt pour les v2+ (règle de version, tâche 2).

<!-- FIN DU PLAN -->
