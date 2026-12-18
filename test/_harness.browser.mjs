// test/_harness.browser.mjs — clone du harnais Node (test/_harness.mjs) pour
// le navigateur : même API (test, assert, assertEq, assertClose, finish),
// mais finish() n'appelle PAS process.exit : il écrit le résultat dans
// document.getElementById('results') et pose window.__TESTS_DONE__ = true.
// Les console.log / console.error sont conservés (lisibles dans la console).
let pass = 0, fail = 0;
export function test(name, fn) {
  try { fn(); pass++; console.log('  ✓ ' + name); }
  catch (e) { fail++; console.error('  ✗ ' + name + '\n    ' + e.message); }
}
export const assert = (c, m) => { if (!c) throw new Error(m || 'assertion'); };
export const assertEq = (a, b, m) => { if (a !== b) throw new Error((m || 'assertEq') + ` — attendu ${b}, obtenu ${a}`); };
export const assertClose = (a, b, tol = 1e-6, m) => { if (Math.abs(a - b) > tol) throw new Error((m || 'assertClose') + ` — |${a} − ${b}| > ${tol}`); };
export function finish() {
  console.log(`\n${pass} ok, ${fail} échec(s)`);
  document.getElementById('results').textContent = `${pass} ok, ${fail} échec(s)`;
  window.__TESTS_DONE__ = true;
}
