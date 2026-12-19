# Oscillateurs MHS

Oscillateurs MHS — pendule simple + masse-ressort, énergies en direct. PWA vanilla (zéro dépendance), FR/EN.

## Ce que c'est / usage

English — A classroom web app for simple harmonic motion: an animated simple pendulum and a mass–spring oscillator with live kinetic/potential energy bars, a pendulum↔spring correspondence table and nine guided exercises (E1–E9). Run the dev server with `node tools/serve.mjs`, open `http://localhost:8080`, and install it as a PWA from your browser menu (Install app). It works offline after the first visit. Use the header toggle to switch between French (default) and English; the choice is remembered on the device.

Une application pédagogique de poche pour le lycée :

- onglets **Pendule** / **Masse-ressort** / **Exercices** (E1–E9) ;
- animation temps réel, barres d'énergie Éc (bleue) / Ep (orange), flèches v (verte) / F (rouge), équations horaires numérisées ;
- bascule FR/EN dans l'en-tête, choix mémorisé sur l'appareil ;
- PWA installable : menu du navigateur → « Installer l'application ».

L'ouvrir : `http://localhost:8080` (ou l'adresse LAN affichée par le serveur de dev). Elle fonctionne **hors ligne après la première visite**.

## Serveur de dev

Node ≥ 16, **zéro `npm install`** (aucune dépendance) :

```
node tools/serve.mjs [port]
```

Port par défaut **8080** ; le serveur affiche aussi l'adresse LAN.

## Tests

Les **9 suites Node**, chacune exécutée individuellement (pas de `node --test test/` — non recommandé ici) :

```
node test/physics.test.mjs
node test/energy.test.mjs
node test/table.test.mjs
node test/readout.test.mjs
node test/controls.test.mjs
node test/exercises.test.mjs
node test/i18n.test.mjs
node test/app.test.mjs
node test/render.smoke.mjs
```

Chacune affiche `N ok, 0 échec(s)`.

Suite navigateur (T12) : serveur démarré puis ouvrir `http://localhost:8080/test/browser.html` → `4 ok, 0 échec(s)`.

## Icônes

`node tools/make-icons.mjs` régénère `icons/icon-192.png`, `icons/icon-512.png` et `icons/apple-touch-icon.png` (180 px).

Avertissement : si les PNG changent, **buzzer le cache** — incrémenter `CACHE` dans `sw.js` (`oscillateurs-vNN`).

## Architecture

Modules ES dans `js/*` : `physics.js` (formules + bornes/défauts, g = 9,81 m/s² fixe), `energy.js` (barres Éc/Ep, E_tot, équations horaires), `render.js` (animation SVG 400×300, flèches v/F), `table.js` (tableau de correspondance pendule ↔ ressort), `readout.js` (phrase pédagogique sous l'animation), `controls.js` (curseurs + saisie numérique synchronisés + recadrage), `exercises.js` (exercices guidés E1–E9), `i18n.js` (dictionnaires FR/EN, choix de langue en `localStorage`), `app.js` (orchestration et boucle d'animation).

**Contrat couleurs B8** — source unique `js/render.js` → `COLORS` : Éc = `#0071e3` (bleu), Ep = `#ff9f0a` (orange), F = `#ff3b30` (rouge), v = `#34c759` (vert).

**2 couches de tests** : fonctions pures en Node (9 suites ci-dessus) + DOM/SVG en navigateur (`test/browser.html`).

PWA : `manifest.webmanifest` + `sw.js` (cache `oscillateurs-v12`).

## Budget & performance

- Total des assets PWA **≈ 58 Ko** mesurés (le plus gros fichier : `app.js` ≈ 11,7 Ko ; tous les PNG ≤ 20 Ko).
- **A3** : aucune ressource distante au chargement → l'app fonctionne hors ligne après la première visite.
- **A4** (fluidité ≥ 30 i/s sur Chromebook d'entrée de gamme) :

— i/s mesuré : **60,5 i/s** (152 images / 2,5 s) via sonde headless Chrome 159 sur **machine de développement** — mesuré sur poste de dev, pas sur Chromebook d'entrée de gamme ; l'objectif est ≥ 30 i/s sur cible.

## RGPD

Aucune donnée collectée, aucune requête externe, aucun tracking (D17). La seule donnée stockée est le choix de langue FR/EN, **localement** sur l'appareil (`localStorage`), jamais envoyée nulle part.
