// The strip of paper: a name, the time, and below them either the day and a log that new lines feed into with a button or
// two, or a page. At its foot the prompt, where words are typed and answered, and the most used words as buttons.
// A page can also be a sheet: then the paper has a title of its own and lies in the middle, where there is room for that.

const WIDE = '(min-width: 900px), (min-width: 640px) and (max-height: 500px)', KEEP = { phone: 4, wide: 12 };
const ANSWER_MS = 3000, STALLED_MS = 4000;
const clock = (ms) => { const d = new Date(ms); return [d.getHours(), d.getMinutes()].map((n) => String(n).padStart(2, '0')).join(':'); };

/** @param {HTMLElement} root the element with data-strip, as written in index.html @param {() => number} now */
export function createStrip(root, now = Date.now) {
  const [title, time, today, log, act, page, prompt, words, answer, status] = ['name', 'clock', 'today', 'log', 'act', 'page', 'prompt', 'words', 'answer', 'status'].map((part) => root.querySelector(`[data-${part}]`));
  const wide = matchMedia(WIDE), field = prompt.querySelector('input');
  let name = '', sheet = null, away = false;               // sheet: its title, and which step it is, in the place of the time
  const head = () => { title.textContent = sheet?.[0] ?? name; time.textContent = sheet ? sheet[1] ?? '' : clock(now()); };
  head(); setInterval(head, 5000);
  const appear = () => { if (away) { away = false; root.classList.remove('sheet', 'away'); } };

  /* what a screen reader says: everything that comes up within a moment, in one go */
  let heard = [], sayAt = 0;
  function aloud(text) {
    heard.push(text); clearTimeout(sayAt);
    sayAt = setTimeout(() => { status.textContent = heard.join('. '); heard = []; }, 100);
  }

  /* a page opened by a key takes the focus along; one that was tapped doesn't */
  let byKey = false;
  root.addEventListener('keydown', () => { byKey = true; }, true);
  root.addEventListener('pointerdown', () => { byKey = false; }, true);
  /** Take something away that may hold the focus: a keyboard would otherwise start again from the top of the page. @param {HTMLElement} part of the strip @param {() => void} change */
  function removing(part, change) { const held = part.contains(document.activeElement); change(); if (held && (part.hidden || !part.contains(document.activeElement))) title.focus(); }

  /* a phone's keyboard covers the page without making it smaller */
  const view = globalThis.visualViewport;
  function lift() {
    const covered = Math.abs(view.scale - 1) < 0.01 ? Math.max(0, Math.round(innerHeight - view.height - view.offsetTop)) : 0;
    root.style.setProperty('--keyboard', `${covered}px`);
    return covered;
  }
  view?.addEventListener('scroll', lift);
  view?.addEventListener('resize', () => { if (lift() && root.contains(document.activeElement)) document.activeElement.scrollIntoView({ block: 'nearest' }); });

  let begun = false, answerAt = 0, waits = false;          // waits: the answer stays until a page or another answer comes
  const showToday = () => { removing(today, () => { today.hidden = !begun || !page.hidden || !today.children.length; }); log.scrollTop = log.scrollHeight; };
  const foot = () => { words.hidden = !begun || !!sheet; prompt.hidden = words.hidden && answer.hidden; };
  function hush() { clearTimeout(answerAt); waits = false; answer.hidden = true; foot(); }
  field.addEventListener('input', hush);
  function reply(text, until = !begun && page.hidden) {
    hush(); appear();
    answer.textContent = text; answer.hidden = false; prompt.hidden = false; aloud(text);
    waits = until; if (!until) answerAt = setTimeout(hush, ANSWER_MS);
  }

  return {
    removing,
    name(text) { name = text; head(); },
    /** Not to be seen before a page or an answer comes, and from the start where a sheet will lie. A connection may stall: then it comes without one. */
    away() { away = true; root.classList.add('sheet', 'away'); setTimeout(() => { if (away) reply('Still loading'); }, STALLED_MS); },
    /** Add a line with the time. Only the last few stay. @param {boolean} [loud] whether a screen reader says it @param {number} [when] the time it is about */
    print(text, loud = false, when = now()) {
      const line = document.createElement('li'), at = document.createElement('time'), said = document.createElement('span');
      at.textContent = clock(when); said.textContent = text;
      line.append(at, said); log.append(line);
      while (log.children.length > (wide.matches ? KEEP.wide : KEEP.phone)) log.firstElementChild.remove();
      log.scrollTop = log.scrollHeight;
      if (loud) aloud(text);
    },
    /** What stands above the log once the words are there. @param {Node[]} nodes */
    today(nodes) { today.replaceChildren(...nodes); showToday(); },
    /** The buttons under the log, none for an empty list. The first is red. @param {{label:string, fn:() => void, quiet?:boolean}[]} list @param {string} [lead] what is said above them @returns {Element|null} the first */
    actions(list, lead = '') {
      removing(act, () => {
        act.replaceChildren(...lead ? [Object.assign(document.createElement('p'), { className: 'lead', textContent: lead })] : [], ...list.map(({ label, fn, quiet }) => {
          const button = Object.assign(document.createElement('button'), { type: 'button', textContent: label, className: quiet ? 'quiet' : '' });
          button.addEventListener('click', fn);
          return button;
        }));
      });
      act.hidden = !list.length || !page.hidden;
      if (list.length) aloud(lead || list[0].label);
      return act.querySelector('button');
    },
    /** Whether the words are there and no button is under the log. */
    free: () => begun && !act.children.length,
    /** Show a page in place of the log and the buttons; null brings those back. @param {Node[]|null} nodes @param {string} [word] the one that opened it @param {[title: string, step?: string]|null} [as] a sheet: with this title, and without the prompt and the words */
    show(nodes, word = '', as = null) {
      if (waits) hush();
      appear(); sheet = as; root.classList.toggle('sheet', !!as); head(); foot();
      removing(page, () => { page.replaceChildren(...nodes ?? []); page.hidden = !nodes; });
      log.hidden = !!nodes; act.hidden = !!nodes || !act.children.length; showToday();
      page.setAttribute('aria-label', word); page.scrollTop = 0;
      for (const button of words.children) button.setAttribute('aria-pressed', String(button.textContent.toLowerCase() === word));
      if (nodes && byKey) page.focus();
      if (as) aloud(as[0]);
    },
    /** Answer in the prompt's line, for a moment. @type {(text: string, until?: boolean) => void} until: until a page or another answer comes. So it is before the words are there: with the line gone, the buttons would move under a finger */
    answer: reply,
    /** Show the prompt and the words. @param {string[]} list the words that are buttons; the last is the main one @param {(text:string) => void} run */
    begin(list, run) {
      if (begun) return;
      begun = true; field.hidden = false; foot(); showToday();
      words.replaceChildren(...list.map((label, i) => {
        const button = Object.assign(document.createElement('button'), { type: 'button', textContent: label, className: i === list.length - 1 ? 'go' : '' });
        button.setAttribute('aria-pressed', 'false');
        button.addEventListener('click', () => run(button.getAttribute('aria-pressed') === 'true' ? 'today' : label));   // tapped again, a page closes
        return button;
      }));
      prompt.addEventListener('submit', (e) => { e.preventDefault(); const text = field.value; field.value = ''; run(text); });
      root.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !page.hidden) run('today'); });
    },
    /** What the paper covers of the window, in CSS pixels from each side. */
    inset() {
      const r = root.getBoundingClientRect(), none = { top: 0, right: 0, bottom: 0, left: 0 };
      return wide.matches ? { ...none, right: innerWidth - r.left } : { ...none, bottom: innerHeight - r.top };
    },
  };
}
