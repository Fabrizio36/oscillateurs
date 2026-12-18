# Design — « Oscillateurs MHS & Énergie »

**Date :** 17/12/2026 — **Statut :** à valider par le client
Un document de référence pour le builder : rien de ce qui suit ne devrait nécessiter de retour au client.

## 1. Intention & pourquoi

Une classe de physique travaille le mouvement harmonique simple (MHS) : pendule simple et masse-ressort.
Aujourd'hui les apprenants voient des figures statiques ; ce qui manque, c'est le *sentiment* du mouvement :
la position qui oscille, la force de rappel qui change de signe, et surtout **l'énergie qui se transforme
continûment entre cinétique et potentielle sans jamais se perdre** (conservation de l'énergie).

Objectif : une application web légère, installable, que **chaque apprenant utilise sur son propre
appareil** (Chromebook, iPhone, iPad, Android, Mac, Windows) pour :

- **réviser** (exercices guidés),
- **se préparer aux évaluations** (vérifier des affirmations numériques concrètes),
- **explorer librement** (curseurs, valeurs exactes, observations).

Message pédagogique central : *le pendule et la masse-ressort sont le même mouvement* ; l'énergie totale
est constante ; position, vitesse et force ont des phases opposées.

## 2. Goals (v1)

| # | Goal |
|---|------|
| G1 | Deux oscillateurs animés en temps réel : **pendule simple** et **masse-ressort**, bascule d'onglet instantanée. |
| G2 | **Énergie en direct** : barres Éc (bleue) / Ep (orange) + valeur numérique (J, mJ si < 0,1 J) + rappel « Éc + Ep = E_tot = constante ». |
| G3 | **Flèches de grandeur instantanée** : vitesse (vertes dans les deux onglets), force de rappel F = −kx (rouge, ressort), angle θ affiché (pendule). |
| G4 | **Équations horaires** affichées sous chaque oscillateur avec les valeurs numériques calculées (ω, T, E_tot) qui suivent les paramètres. |
| G5 | **Chaque paramètre = curseur + saisie numérique** synchronisés (L, θ₀, m pour le pendule ; k, m, A pour le ressort). |
| G6 | **Tableau de correspondance** pendule ↔ ressort (θ↔x, ω² = g/L ↔ k/m, T, forces de rappel, énergies). |
| G7 | **Mode exercices guidés** : banque de 9 cartes (section 8), une à la fois, suivante/précédente. |
| G8 | **Robustesse** : toute saisie hors plage → recalage dans la plage + retour visuel ; aucune valeur ne peut faire crasher l'app. |
| G9 | **Mobile-first, tactile** : cibles ≥ 44 px, utilisable d'une main, lisible sur 320 px de large. |
| G10 | **Installable (PWA)** : manifest + icônes + service worker offline (fonctionne hors réseau une fois chargée). |
| G11 | **Lecture d'état** sous l'animation : phrase pédagogique (extrêmes → v = 0, Ep max ; équilibre → F = 0, Ec max ; sinon conversion Ep ↔ Ec). |
| G12 | **Curseur « position »** : place l'oscillateur n'importe où dans son cycle et affiche les grandeurs physiques (v, F, énergies) de cet instant (D14). |
| G13 | **Deux langues** : interface et exercices en français (défaut) et en anglais, bascule FR/EN dans l'en-tête, choix mémorisé sur l'appareil (D17). |

## 3. Non-goals (v1)

- Pas d'amortissement, pas d'oscillations forcées, pas d'oscillateur non linéaire.
- Pas de tracés temporels x(t), v(t), E(t) en graphique (idée v2, notée mais pas à faire).
- Pas de compte utilisateur, pas de sauvegarde de progression, pas de multi-élèves synchronisé.
- Pas de backend : tout côté client.
- Pas de mode « prof » distinct de celui des apprenants.

## 4. Anti-goals (critère de non-livraison si violés)

- A1. L'app doit rester fluide (≥ 30 i/s) sur un Chromebook d'entrée de gamme (1 seule animation active à la fois).
- A2. Ne jamais bloquer l'interface : saisie de « −5 », « 9999 », vide → recadrage immédiat, jamais d'erreur bloquante.
- A3. Ne dépendre d'aucune ressource distante au chargement : l'app charge hors ligne après la première visite.
- A4. Le code couleur énergie est contractuel : **bleu = Éc, orange = Ep** (tout l'app).

## 5. Contraintes

- **Cibles** : Chromebook, iPhone, iPad, Android, Mac, Windows → navigateurs uniquement (Safari, Chrome, Firefox récents).
- **Langues** : français (défaut) et anglais (G13) ; formules et unités identiques dans les deux langues.
- **Réseau** : réseau d'établissement potentiellement limité → chargement < 2 s en 4G, < 1 Mo d'assets, offline ensuite.
- **Hébergement** : n'importe quel hébergeur statique (URL unique, permanente) ; aucune dépendance à un serveur.
- **Zéro build, zéro npm** : fichiers statiques ouvrables dans n'importe quel navigateur.
- **Zéro donnée collectée** (RGPD by design) : pas de tracking, pas de cookies.

## 6. Approaches envisagées

| # | Approach | Trade-offs | Verdict |
|---|----------|-----------|---------|
| 1 | **App web statique single-page** (HTML/CSS/JS vanilla + SVG, PWA) | Zéro build, hébergeable partout, identique au mockup déjà validé par le client ; pas d'écosystème de composants à maintenir | ✅ **Choisie** |
| 2 | React/Vue + bundler | Composants et état gérés « à la framework » ; contrepartie : chaîne de build, dépendances à maintenir, rien à gagner pour une page unique | ❌ surdimensionné |
| 3 | App native (Electron/Flutter) | Contrôle total ; mais 6 cibles à compiler, mises à jour lourdes, le navigateur couvre déjà les 6 plateformes | ❌ injustifié |

L'approche 1 est celle du mockup que le client a déjà validé : la bascule vers l'app finale est directe.

## 7. Décisions (validées en conversation avec le client)

| # | Décision |
|---|----------|
| D1 | Deux onglets : « 🕰 Pendule simple » / « 🌀 Masse-ressort » ; l'onglet actif seul s'anime. |
| D2 | Layout : panneau animation + panneau énergie côte à côte sur grand écran ; empilé verticalement sous 860 px (animation d'abord, énergie ensuite, équations en bas). |
| D3 | Couleurs contractuelles : **Éc = bleu #0071e3, Ep = orange #ff9f0a, force F = rouge #ff3b30, vitesse = verte #34c759** (les deux oscillateurs, pour une légende unique). |
| D4 | Plages de paramètres (curseurs bornés) : L ∈ [0,3 ; 2,7] m ; θ₀ ∈ [5° ; 75°] ; m pendule ∈ [0,1 ; 2,0] kg ; k ∈ [5 ; 100] N/m ; m ressort ∈ [0,1 ; 2,0] kg ; A ∈ [0,02 ; 0,25] m. |
| D5 | g = 9,81 m/s² fixé (cas terrestre, pas de paramètre gravité). Modèle : **petits angles** pour le pendule (θ en rad), c'est le cas MHS enseigné. |
| D6 | Panneau énergie : deux barres proportionnelles à E_tot + valeurs numériques + formule de l'énergie totale + équations horaires avec valeurs numériques (ω, T, F, v_max, E). |
| D7 | Lecture d'état sous l'animation (phrase pédagogique par phase du mouvement). |
| D8 | Mode exercices : onglet 3 « 📝 Exercices » (G7) ; l'exercice actif affiche automatiquement l'oscillateur requis. |
| D9 | Saisie : chaque valeur = champ numérique éditable à côté du curseur ; Enter/flèches valide ; hors plage → clamp + flash visuel. |
| D10 | Reset par oscillateur : L = 1,00 m, θ₀ = 30°, m = 0,50 kg ; k = 10 N/m, m = 0,50 kg, A = 0,15 m. |
| D11 | PWA : manifest (nom, icônes 192/512, theme-color #0071e3), service worker cache-first sur les assets. |
| D12 | Aucune dépendance externe : aucun CDN, aucune image tierce, icônes et dessins en SVG inline. |
| D13 | **Masse du pendule** : troisième curseur de l'onglet pendule (comme le ressort) ; elle permet l'exercice « m ne change pas T mais change E ». |
| D14 | **Curseur « position »** (G12) : sous l'animation, à côté de lecture/pause ; le glisser met l'animation en pause et place l'oscillateur à la phase correspondante, avec les grandeurs physiques de cet instant (flèches v, F, barres d'énergie) ; au relâchement, le mouvement reprend depuis cette phase. C'est l'outil des exercices E3/E4. |
| D15 | **Entrée d'un exercice** : l'oscillateur concerné est ramené à ses valeurs par défaut (D10) pour qu'aucun exercice ne puisse se valider sans action de l'élève. |
| D16 | **Exercices « les deux » (E7, E8)** : l'élève bascule entre onglets comme guidé par la consigne ; le tableau de correspondance (G6), toujours visible, affiche les deux équations. Pas de vue côte à côte (A1). |
| D17 | **i18n FR/EN** : dictionnaires de chaînes pures (vanilla JS, aucune lib) ; **FR par défaut** ; sélecteur dans l'en-tête (FR / EN) ; le choix est mémorisé en `localStorage` (local, rien n'est envoyé, compatible RGPD) ; bascule instantanée sans rechargement, y compris en plein exercice ; formules, unités et couleurs inchangées. |

## 8. Banque d'exercices (spécifiée)

| # | Osc. | Consigne | Vérification auto |
|---|------|----------|-------------------|
| E1 | Pendule | « Augmente L, observe T. Puis, à L fixe, augmente θ₀, observe T. Que dis-tu ? » | T varie avec L ; T reste identique quand θ₀ varie (modèle petits angles) |
| E2 | Ressort | « Change m puis k, observe T. Puis change A à m et k fixes, observe T. » | T = 2π√(m/k) varie avec m et k ; A n'a pas d'effet sur T |
| E3 | Ressort | « Place l'oscillateur en x = 0 avec le curseur position. Que vaut v ? Ep ? F ? » | |v| = v_max ; Ep = 0 ; F = 0 |
| E4 | Ressort | « Place l'oscillateur en x = +A avec le curseur position. Que vaut F ? v ? Ep ? » | v = 0 ; Ep = ½kA² ; F = −kA (module kA) |
| E5 | Pendule | « Trouve L pour que T = 3,00 s. » | L = g(T/2π)² ≈ 2,24 m → acceptée si T ∈ [2,95 ; 3,05] s |
| E6 | Ressort | « Trouve m pour que T = 1,00 s avec k = 10 N/m. » | m = k(T/2π)² ≈ 0,253 kg → acceptée si T ∈ [0,95 ; 1,05] s |
| E7 | Les deux | « Compare les équations horaires. Remplace g/L par k/m : qu'est-ce qui reste identique ? » | Réflexion — pas de vérification auto, retour par le prof |
| E8 | Les deux | « À quel moment la vitesse est-elle maximale ? Justifie avec les flèches. » | x = 0 / θ = 0 → |v| = v_max |
| E9 | Pendule | « Change m (masse du pendule). Observe T puis E. Que constates-tu ? » | T indépendant de m ; E_tot = ½·m·g·L·θ₀² proportionnel à m |

Notes de physique (valables dans tout l'app) :
- Pendule (petits angles) : θ(t) = θ₀·cos(ωt+φ), ω = √(g/L), T = 2π√(L/g), Ep ≈ ½·m·g·L·θ², E_tot ≈ ½·m·g·L·θ₀² ; la masse m n'affecte que les énergies, jamais T ni θ(t).
- Masse-ressort : x(t) = A·cos(ωt+φ), ω = √(k/m), T = 2π√(m/k), F = −kx, Ep = ½kx², E_tot = ½kA², v_max = A√(k/m).

## 9. Ce qui reste au builder

| # | Point |
|---|-------|
| B1 | **Structure des fichiers** : `index.html`, `styles.css`, `app.js` (ou modules), `manifest.webmanifest`, `sw.js`, `icons/`. |
| B2 | **Architecture** : un moteur d'animation par oscillateur (requestAnimationFrame, play/pause indépendant) ; séparation physique (fonctions pures θ(t), x(t), E(t)) / rendu (SVG) / UI (curseurs, saisie, exercices) / i18n (dictionnaires FR/EN, point d'entrée unique `t("clé")`). |
| B3 | **Accessibilité** : labels ARIA, navigation clavier complète, contrastes AA, `prefers-reduced-motion` → animation ralentie ou en pas à pas plutôt que continue. |
| B4 | **Cas limites testés** : θ₀ aux bornes 5° et 75°, k/m/A aux bornes, saisie hors plage / vide / négative / géante, curseur position (tactile + clavier), rotation d'écran, mode sombre OS (gérer proprement ou forcer le thème clair), bascule FR/EN en plein exercice (aucune chaîne française orpheline en mode EN, aucune anglaise orpheline en mode FR). |
| B5 | **Hébergement** : publier sur un hébergeur statique (GitHub Pages / Netlify / Cloudflare Pages) avec URL courte et mémorisable ; fallback documenté = serveur statique local (PC du prof + LAN). |
| B6 | **Docs d'accompagnement** : `README.md` (ouvrir, héberger) + fiche prof 1 page (utilisation en classe, banque d'exercices imprimable). |
| B7 | **Perf ciblées** : Lighthouse mobile ≥ 90 perf / 100 a11y / 100 best-practices (cible, non contractuel). |
| B8 | **Alignement de la flèche de vitesse du pendule** : le mockup l'avait en orange (couleur de l'Ep, source de confusion) ; elle devient **verte** comme celle du ressort (D3), pour une légende unique « verte = vitesse ». |

## 10. Critères de fin (définition du « fini »)

- [ ] Les 9 exercices de la banque sont jouables du début à la fin sur mobile et desktop.
- [ ] L'app est installable (home screen) et fonctionne hors ligne.
- [ ] Aucune saisie ne peut faire crasher l'app (testée : valeurs hors plage, vides, négatives, géantes).
- [ ] ≥ 30 i/s sur un appareil d'entrée de gamme.
- [ ] Chargement < 2 s en 4G, < 1 Mo d'assets au total.
- [ ] README + fiche prof présents.
- [ ] Les deux langues (FR par défaut, EN) sont complètes : UI, 9 exercices, lectures d'état, tableau de correspondance — bascule sans rechargement, choix mémorisé.
