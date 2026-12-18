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
