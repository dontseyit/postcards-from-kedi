// The strip of paper: a name, the time, a log that new lines feed into, and one button.

const WIDE = '(min-width: 900px), (min-width: 640px) and (max-height: 500px)', KEEP = { phone: 4, wide: 12 };
const clock = () => { const d = new Date(); return [d.getHours(), d.getMinutes()].map((n) => String(n).padStart(2, '0')).join(':'); };

/** @param {HTMLElement} root the element with data-strip, as written in index.html */
export function createStrip(root) {
  const [title, time, log, act] = ['name', 'clock', 'log', 'act'].map((part) => root.querySelector(`[data-${part}]`)), wide = matchMedia(WIDE);
  const showTime = () => { time.textContent = clock(); };
  showTime(); setInterval(showTime, 5000);

  return {
    name(text) { title.textContent = text; },
    /** Add a line with the time. Only the last few stay. */
    print(text) {
      const line = document.createElement('li'), at = document.createElement('time'), words = document.createElement('span');
      at.textContent = clock(); words.textContent = text;
      line.append(at, words); log.append(line);
      while (log.children.length > (wide.matches ? KEEP.wide : KEEP.phone)) log.firstElementChild.remove();
      log.scrollTop = log.scrollHeight;
    },
    /** Show one button, or with null none. */
    action(label, fn) {
      const held = act.contains(document.activeElement);
      act.replaceChildren(); act.hidden = !label;
      if (label) {
        const button = document.createElement('button');
        button.type = 'button'; button.textContent = label; button.addEventListener('click', fn);
        act.append(button);
      } else if (held) title.focus();   // a keyboard would otherwise start again from the top of the page
    },
    /** What the paper covers of the window, in CSS pixels from each side. */
    inset() {
      const r = root.getBoundingClientRect(), none = { top: 0, right: 0, bottom: 0, left: 0 };
      return wide.matches ? { ...none, right: innerWidth - r.left } : { ...none, bottom: innerHeight - r.top };
    },
  };
}
