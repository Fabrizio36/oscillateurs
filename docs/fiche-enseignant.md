# Fiche enseignant — Oscillateurs MHS (pendule + masse-ressort)

**Niveau :** lycée · **Durée :** 1 h · **Matériel :** l'application installable en PWA (fonctionne hors ligne après la première visite), interface FR (défaut) ou EN, bascule dans l'en-tête.

## 1. Objectifs pédagogiques

- **G1** : Deux oscillateurs animés en temps réel : pendule simple et masse-ressort, bascule d'onglet instantanée.
- **G2** : Énergie en direct : barres Éc (bleue) / Ep (orange) + valeur numérique (J, mJ si < 0,1 J) + rappel « Éc + Ep = E_tot = constante ».
- **G3** : Flèches de grandeur instantanée : vitesse (verte dans les deux onglets), force de rappel F = −kx (rouge, ressort), angle θ affiché (pendule).
- **G4** : Équations horaires affichées sous chaque oscillateur avec les valeurs numériques calculées (ω, T, E_tot) qui suivent les paramètres.
- **G5** : Chaque paramètre = curseur + saisie numérique synchronisés (L, θ₀, m pour le pendule ; k, m, A pour le ressort).
- **G6** : Tableau de correspondance pendule ↔ ressort (θ↔x, ω² = g/L ↔ k/m, T, forces de rappel, énergies).
- **G7** : Mode exercices guidés : banque de 9 cartes (section 8), une à la fois, suivante/précédente.
- **G8** : Robustesse : toute saisie hors plage → recalage dans la plage + retour visuel ; aucune valeur ne peut faire crasher l'app.
- **G9** : Mobile-first, tactile : cibles ≥ 44 px, utilisable d'une main, lisible sur 320 px de large.
- **G10** : Installable (PWA) : manifest + icônes + service worker offline (fonctionne hors réseau une fois chargée).
- **G11** : Lecture d'état sous l'animation : phrase pédagogique (extrêmes → v = 0, Ep max ; équilibre → F = 0, Ec max ; sinon conversion Ep ↔ Ec).
- **G12** : Curseur « position » : place l'oscillateur n'importe où dans son cycle et affiche les grandeurs physiques (v, F, énergies) de cet instant (D14).
- **G13** : Deux langues : interface et exercices en français (défaut) et en anglais, bascule FR/EN dans l'en-tête, choix mémorisé sur l'appareil (D17).

## 2. Scénario de séance (1 h)

- **Exploration libre (5 min)** : onglets Pendule / Masse-ressort, curseurs, barres Éc/Ep, flèches.
- **E1 / E2 (10 min)** — période & paramètres.
- **E3 / E4 (10 min)** — grandeurs aux points notables, avec le curseur position.
- **E5 / E6 (10 min)** — problèmes inverses (trouver L ou m pour une T donnée).
- **E7 / E8 (10 min)** — comparaison des deux oscillateurs.
- **E9 (5 min)** — masse du pendule + conclusion.

Rappels pour l'animation :

- Les exercices s'affichent dans l'onglet **Exercices** : consigne affichée, navigation précédent/suivant, un exercice à la fois.
- E7 / E8 se font « les deux » : bascule d'onglet Pendule ↔ Masse-ressort (D16).
- Le curseur **position** place l'oscillateur n'importe où dans son cycle et est **indépendant de ω** (D14) : on peut le placer en x = 0 ou x = +A pour y lire v, F et les énergies.

## 3. Corrigés

- **E1** : T dépend de L — T croît avec L : T = 2π√(L/g) ; à L fixe, θ₀ n'a (presque) pas d'effet sur T (approximation des petits angles).
- **E2** : T (ressort) = 2π√(m/k) : elle augmente si m augmente, diminue si k augmente ; A ne change pas T.
- **E3** (x = 0, équilibre) : |v| maximale (ressort : v_max = A·√(k/m) ; pendule : v_max = |sin θ₀|·√(g/L)) ; **Ep = 0** (potentiel nul à l'équilibre) ; **F = 0**.
- **E4** (x = +A, extrême) : **v = 0** ; **F = −k·A** (amplitude max, dirigée contre l'élongation) ; **Ep = E_tot** (maximale : ressort = kA²/2 ; pendule = m·g·L·(1 − cos θ₀)).
- **E5** : L = g·(T/2π)² = 9,81 × (3,00/2π)² ≈ **2,24 m** (dans la borne 0,3 – 2,7 m ✓).
- **E6** : m = k·(T/2π)² = 10 × (1,00/2π)² ≈ **0,253 kg** (dans la borne 0,1 – 2,0 kg ✓).
- **E7** : même forme d'équation horaire θ(t) = θ₀·cos(ωt) / x(t) = A·cos(ωt) ; ω² = g/L ↔ k/m — seule la valeur de ω (donc de T) change.
- **E8** : v maximale **à l'équilibre** (x = 0 / θ = 0) — Ep y est nulle, donc Éc = E_tot ; flèches v les plus longues à l'équilibre.
- **E9** : changer m ne change **pas** T (pendule) mais **augmente E** (E = m·g·L·(1 − cos θ₀)).

## 4. Notes de modélisation

- **Petits angles** (D5) : le pendule est modélisé dans l'approximation des petits angles.
- **g = 9,81 m/s² fixe** (non paramétrable).
- Ep du ressort = ½kx² (x mesurée depuis l'équilibre).
- Ep du pendule = **m·g·L·(1 − cos θ)** — potentiel réel référencé à l'équilibre ; donc **E = m·g·L·(1 − cos θ₀)** (valeurs par défaut : ≈ 0,66 J).
- **Hors périmètre v1** : amortissement, oscillations forcées, tracés temporels (idée v2).

## 5. Tableau des bornes et défauts

Source : `js/physics.js` (L.2–9) — pour le calcul de correction et le recadrage (G8 : toute saisie hors plage est recalée automatiquement).

| Paramètre | Borne | Défaut |
|---|---|---|
| L (longueur pendule) | 0,3 – 2,7 m | 1,00 m |
| θ₀ (amplitude pendule) | 5° – 75° | 30° |
| m (les deux) | 0,1 – 2,0 kg | 0,50 kg |
| k (ressort) | 5 – 100 N/m | 10 N/m |
| A (amplitude ressort) | 0,02 – 0,25 m | 0,15 m |
| g | fixe 9,81 m/s² | — |
