export const $ = (id) => document.getElementById(id);
/** Baut ein Element: h('p', { class: 'x' }, 'Text', kind) */
export function h(tag, attr = {}, ...kinder) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attr)) if (k.startsWith('on')) e[k] = v; else if (v === true) e.setAttribute(k, ''); else if (v !== false && v != null) e.setAttribute(k, v);
  e.append(...kinder.flat().filter((x) => x != null && x !== false)); return e;
}
export const zahl = (n) => (n >= 1e9 ? n.toExponential(2).replace('.', ',').replace('e+', ' × 10^') : Math.round(n).toLocaleString('de-AT').replace(/\s/g, ' '));
export const muenzen = (n) => (n === 1 ? '1 Münze' : `${n} Münzen`);
