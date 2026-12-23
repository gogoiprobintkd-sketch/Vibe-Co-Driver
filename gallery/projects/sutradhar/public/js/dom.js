// Small tools for building page elements safely.
// Text is always added as plain text (never as HTML), so a customer cannot sneak code into a page.

// Makes an element. Example: makeElement('button', { class: 'button', onclick: save }, 'Save')
export function makeElement(tagName, attributes = {}, ...children) {
  const element = document.createElement(tagName);
  for (const [name, value] of Object.entries(attributes)) {
    if (name.startsWith('on')) {
      element.addEventListener(name.slice(2), value);
    } else if (value === true) {
      element.setAttribute(name, '');
    } else if (value !== false && value !== null && value !== undefined) {
      element.setAttribute(name, value);
    }
  }
  appendChildren(element, children);
  return element;
}

function appendChildren(element, children) {
  for (const child of children.flat()) {
    if (child === null || child === undefined || child === false) {
      continue;
    }
    const isText = typeof child === 'string' || typeof child === 'number';
    element.append(isText ? document.createTextNode(String(child)) : child);
  }
}

export function showInside(container, ...children) {
  container.replaceChildren();
  appendChildren(container, children);
}

export function formatMoney(rupees) {
  return `₹${Number(rupees).toLocaleString('en-IN')}`;
}

export function formatDateTime(isoText) {
  return new Date(isoText).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
}

export function messageBox(kind, text) {
  return makeElement('p', { class: `message ${kind}`, role: kind === 'error' ? 'alert' : 'status' }, text);
}

export function stockNote(stock) {
  if (stock === 0) {
    return makeElement('span', { class: 'stock-note out' }, 'Out of stock');
  }
  if (stock <= 5) {
    return makeElement('span', { class: 'stock-note low' }, `Only ${stock} left`);
  }
  return null; // Most things are in stock. We only speak up when it matters.
}
