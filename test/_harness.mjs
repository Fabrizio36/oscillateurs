let pass = 0, fail = 0;
export function test(name, fn) {
  try { fn(); pass++; console.log('  ✓ ' + name); }
  catch (e) { fail++; console.error('  ✗ ' + name + '\n    ' + e.message); }
}
export const assert = (c, m) => { if (!c) throw new Error(m || 'assertion'); };
export const assertEq = (a, b, m) => { if (a !== b) throw new Error((m || 'assertEq') + ` — attendu ${b}, obtenu ${a}`); };
export const assertClose = (a, b, tol = 1e-6, m) => { if (Math.abs(a - b) > tol) throw new Error((m || 'assertClose') + ` — |${a} − ${b}| > ${tol}`); };
export function finish() { console.log(`\n${pass} ok, ${fail} échec(s)`); process.exit(fail ? 1 : 0); }
