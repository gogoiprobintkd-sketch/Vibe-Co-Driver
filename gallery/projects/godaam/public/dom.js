// Small helpers to build screen parts. Text is always put in as plain text (never as HTML),
// so nothing a person types can run as code on the page.

export function html(tagName, attributes = {}, ...children) {
  const element = document.createElement(tagName);
  for (const [name, value] of Object.entries(attributes)) {
    if (name === 'class') {
      element.className = value;
    } else if (name.startsWith('on')) {
      element.addEventListener(name.slice(2), value);
    } else if (value === true) {
      element.setAttribute(name, '');
    } else if (value !== false && value !== null && value !== undefined) {
      element.setAttribute(name, value);
    }
  }
  for (const child of children.flat()) {
    if (child === null || child === undefined || child === false) {
      continue;
    }
    element.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return element;
}

export function formatMoney(amount) {
  return `₹${Number(amount).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

// 2026-12-23 becomes "23 Dec 2026".
export function formatDay(dayText) {
  const [year, month, day] = dayText.split('-').map(Number);
  const dayFormat = { day: 'numeric', month: 'short', year: 'numeric' };
  return new Date(year, month - 1, day).toLocaleDateString('en-GB', dayFormat);
}

export function formatDateAndTime(isoText) {
  const timeFormat = { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' };
  return new Date(isoText).toLocaleString('en-GB', timeFormat);
}

export function daysLeftText(daysLeft) {
  if (daysLeft === null) {
    return 'Not enough sales yet to guess';
  }
  if (daysLeft < 1) {
    return 'Less than 1 day left';
  }
  return `About ${daysLeft} day${daysLeft === 1 ? '' : 's'} left`;
}

export const STATUS_WORDS = { ok: 'OK', low: 'Running low', out: 'Finished' };

// A coloured word. The word is always there, so colour is never the only clue.
export function statusBadge(status) {
  return html('span', { class: `badge badge-${status}` }, STATUS_WORDS[status]);
}

// A text field with a label above it. Returns the whole block; the input is on .input.
export function field(labelText, inputElement) {
  const block = html('label', { class: 'field' }, html('span', { class: 'field-label' }, labelText), inputElement);
  return block;
}
