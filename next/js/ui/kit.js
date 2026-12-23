// Small things the pages are made of.

/** An element: el('p', { textContent: 'Hello', 'data-x': '' }, ...children). Names with a dash become attributes. */
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) if (key.includes('-')) node.setAttribute(key, value); else node[key] = value;
  node.append(...children);
  return node;
}

export const button = (label, onclick, className = '') => el('button', { type: 'button', textContent: label, onclick, className });
