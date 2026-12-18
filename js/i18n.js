// i18n FR/EN (D17, G13) — dictionnaires de chaînes pures, FR par défaut.
// Bascule instantanée sans rechargement (t()), choix mémorisé (store).
// Formules, unités et couleurs sont identiques dans les deux langues (D17) :
// seules les libellés passent par t(). Aucune chaîne orpheline (B4).

export const DICTS = {
  fr: {
    'app.title': 'Oscillateurs MHS & Énergie',
    'tab.pendulum': '🕰 Pendule simple',
    'tab.spring': '🌀 Masse-ressort',
    'tab.exercises': '📝 Exercices',
    'reset': 'Réinitialiser',
    'pos.label': 'Position',
    'play': 'Lecture',
    'pause': 'Pause',
    'param.L': 'L — longueur',
    'param.theta0': 'θ₀ — amplitude',
    'param.m': 'm — masse',
    'param.k': 'k — raideur',
    'param.A': 'A — amplitude',
    'unit.m': 'm',
    'unit.deg': '°',
    'unit.kg': 'kg',
    'unit.Nm': 'N/m',
    'energy.ec': 'Éc — cinétique',
    'energy.ep': 'Ep — potentielle',
    'energy.total': 'Énergie totale',
    'energy.conservation': 'Éc + Ep = E_tot = constante',
    'eq.title': 'Équations horaires',
    'readout.extreme': 'Extrême : v = 0, Ep max, force de rappel max',
    'readout.equilibrium': 'Équilibre : F = 0, Ec max, |v| = v_max',
    'readout.converting': "Conversion Ep ↔ Ec — l'énergie totale est constante.",
    'table.title': 'Correspondance pendule ↔ ressort',
    'table.col.pendulum': 'Pendule',
    'table.col.spring': 'Ressort',
    'table.row.pos': 'Position',
    'table.row.omega': 'ω²',
    'table.row.T': 'Période T',
    'table.row.force': 'Force de rappel',
    'table.row.energy': 'Énergie',
    'ex.prev': '← Précédent',
    'ex.next': 'Suivant →',
    'ex.ok': "✓ C'est ça !",
    'ex.ko': '✗ Pas encore — continue',
    'ex.reflect': 'Réflexion — à vérifier avec le prof',
    'ex.do': 'Faire cet exercice',
    'ex.E1': 'Augmente L, observe T. Puis, à L fixe, augmente θ₀, observe T. Que dis-tu ?',
    'ex.E2': 'Change m puis k, observe T. Puis change A à m et k fixes, observe T.',
    'ex.E3': "Place l'oscillateur en x = 0 avec le curseur position. Que vaut v ? Ep ? F ?",
    'ex.E4': "Place l'oscillateur en x = +A avec le curseur position. Que vaut F ? v ? Ep ?",
    'ex.E5': 'Trouve L pour que T = 3,00 s.',
    'ex.E6': 'Trouve m pour que T = 1,00 s avec k = 10 N/m.',
    'ex.E7': "Compare les équations horaires. Remplace g/L par k/m : qu'est-ce qui reste identique ?",
    'ex.E8': 'À quel moment la vitesse est-elle maximale ? Justifie avec les flèches.',
    'ex.E9': 'Change m (masse du pendule). Observe T puis E. Que constates-tu ?',
  },
  en: {
    'app.title': 'SHM Oscillators & Energy',
    'tab.pendulum': '🕰 Simple pendulum',
    'tab.spring': '🌀 Mass–spring',
    'tab.exercises': '📝 Exercises',
    'reset': 'Reset',
    'pos.label': 'Position',
    'play': 'Play',
    'pause': 'Pause',
    'param.L': 'L — length',
    'param.theta0': 'θ₀ — amplitude',
    'param.m': 'm — mass',
    'param.k': 'k — stiffness',
    'param.A': 'A — amplitude',
    'unit.m': 'm',
    'unit.deg': '°',
    'unit.kg': 'kg',
    'unit.Nm': 'N/m',
    'energy.ec': 'Ec — kinetic',
    'energy.ep': 'Ep — potential',
    'energy.total': 'Total energy',
    'energy.conservation': 'Ec + Ep = E_tot = constant',
    'eq.title': 'Equations of motion',
    'readout.extreme': 'Extreme: v = 0, Ep max, restoring force max',
    'readout.equilibrium': 'Equilibrium: F = 0, Ec max, |v| = v_max',
    'readout.converting': 'Converting Ep ↔ Ec — total energy is constant.',
    'table.title': 'Pendulum ↔ spring correspondence',
    'table.col.pendulum': 'Pendulum',
    'table.col.spring': 'Spring',
    'table.row.pos': 'Position',
    'table.row.omega': 'ω²',
    'table.row.T': 'Period T',
    'table.row.force': 'Restoring force',
    'table.row.energy': 'Energy',
    'ex.prev': '← Previous',
    'ex.next': 'Next →',
    'ex.ok': "✓ That's it!",
    'ex.ko': '✗ Not yet — keep going',
    'ex.reflect': 'Reflection — check with your teacher',
    'ex.do': 'Try this exercise',
    'ex.E1': 'Increase L, watch T. Then, with L fixed, increase θ₀, watch T. What do you conclude?',
    'ex.E2': 'Change m then k, watch T. Then change A with m and k fixed, watch T.',
    'ex.E3': 'Use the position slider to place the oscillator at x = 0. What are v, Ep, F?',
    'ex.E4': 'Use the position slider to place the oscillator at x = +A. What are F, v, Ep?',
    'ex.E5': 'Find L so that T = 3.00 s.',
    'ex.E6': 'Find m so that T = 1.00 s with k = 10 N/m.',
    'ex.E7': 'Compare the equations of motion. Replace g/L with k/m: what stays the same?',
    'ex.E8': 'When is the speed maximal? Justify with the arrows.',
    'ex.E9': 'Change m (pendulum mass). Watch T then E. What do you notice?',
  },
};

// Persistance du choix de langue (D17 : localStorage ; repli Map sous Node pour les tests).
export const store = (typeof localStorage !== 'undefined') ? localStorage : (() => {
  const m = new Map();
  return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, v) };
})();

let lang = DICTS[store.getItem('lang')] ? store.getItem('lang') : 'fr';   // FR par défaut

export const getLang = () => lang;

export function setLang(l) { if (DICTS[l]) { lang = l; store.setItem('lang', l); } }

export const t = k => DICTS[lang][k] ?? DICTS.fr[k] ?? k;

export const fmt = (x, d = 2) => Number(x).toLocaleString(lang === 'fr' ? 'fr-FR' : 'en-US',
  { minimumFractionDigits: d, maximumFractionDigits: d });

export function fmtE(j) { return Math.abs(j) < 0.1 ? fmt(j * 1000, 0) + ' mJ' : fmt(j, 2) + ' J'; }
