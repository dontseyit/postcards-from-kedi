// What the browser checks look at on the strip, as script to evaluate in the page, and how they report.

import { pack } from '../../next/js/travel/record.js';
import { LINES, line } from '../../js/content/lines.js';

/** What may be printed for an event: one of the owner's lines, or the plain words while there are none. */
export const tellings = (key, vars, plain) => (LINES[key]?.map((_, i, all) => line(key, vars, () => i / all.length)) ?? [plain]).map((text) => text.replace(/(^|[.!?] )(\p{Ll})/gu, (_, before, letter) => before + letter.toUpperCase()));

export const READY = `globalThis.kedi && document.querySelector('[data-name]').textContent`;
export const BUTTON = `document.querySelector('[data-act] button')?.textContent`;
export const LOG = `[...document.querySelectorAll('[data-log] span')].map((s) => s.textContent).join(' / ')`;
export const PAGE = `document.querySelector('[data-page]')`, OPEN = `(!${PAGE}.hidden && ${PAGE}.getAttribute('aria-label'))`;
export const STATUS = `document.querySelector('[data-status]').textContent`;
export const ANSWER = `(!document.querySelector('[data-answer]').hidden && document.querySelector('[data-answer]').textContent)`;
export const WORDS = `!document.querySelector('[data-words]').hidden`;
export const FOCUS = `(document.activeElement.getAttribute('aria-label') || document.activeElement.textContent || document.activeElement.tagName).trim()`;
export const NOT_KEPT = "This browser won't keep your cat after you leave.";

/* scripts that run before the page's own */
export const NO_STORAGE = `Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); };`;
/** A browser that already owns these cats, the first one out. */
export const owning = (...cats) => `try { if (!localStorage.getItem('next:kedi:me')) localStorage.setItem('next:kedi:me', '${JSON.stringify({ v: 1, out: cats[0].id, cats: cats.map((cat) => ({ code: pack(cat) })) })}'); } catch {}`;

/** check(name, ok, more) prints a line; end() prints the sum and sets the exit code. */
export function checks() {
  let bad = 0;
  return {
    check(name, ok, more = '') { if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok ? '' : `: ${more}`}`); },
    end() { console.log(bad ? `${bad} failed` : 'all good'); process.exitCode = bad ? 1 : 0; },
  };
}
