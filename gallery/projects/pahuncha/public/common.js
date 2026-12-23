// Small helpers shared by every page: talking to the server, building page pieces,
// and showing times and status names in plain English.

export const STATUS_LABELS = {
  new: 'Waiting for a rider',
  assigned: 'Rider chosen',
  picked_up: 'On the way',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

// Sends a request to the server and returns its answer.
// If the server says no, this throws an Error with the server's plain message.
export async function callApi(path, method = 'GET', body = undefined) {
  const options = { method, headers: {} };
  if (method === 'POST') {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body || {});
  }
  let response;
  try {
    response = await fetch(path, options);
  } catch {
    throw new Error('No internet connection. Please check it and try again.');
  }
  const answer = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(answer.error || 'Something went wrong. Please try again.');
    error.status = response.status;
    throw error;
  }
  return answer;
}

// Builds one page element. Text is always added as plain text, never as HTML,
// so nothing a customer types can run as code on the page.
export function makeElement(tagName, properties = {}, ...children) {
  const element = document.createElement(tagName);
  for (const [name, value] of Object.entries(properties)) {
    if (name === 'className') {
      element.className = value;
    } else if (name.startsWith('on')) {
      element.addEventListener(name.slice(2).toLowerCase(), value);
    } else {
      element.setAttribute(name, value);
    }
  }
  for (const child of children) {
    element.append(child);
  }
  return element;
}

export function formatTime(isoText) {
  if (!isoText) {
    return '';
  }
  return new Date(isoText).toLocaleString([], {
    day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
  });
}

export function makeStatusChip(status) {
  return makeElement('span', { className: `status ${status}` }, STATUS_LABELS[status] || status);
}

// Shows a message in the box with the given id. Pass no text to hide it.
export function showNotice(boxId, text, kind = 'error') {
  const box = document.getElementById(boxId);
  box.textContent = text || '';
  box.className = text ? `notice ${kind}` : '';
  box.hidden = !text;
}

export async function signOut() {
  try {
    await callApi('/api/logout', 'POST');
  } finally {
    window.location.href = '/';
  }
}

// Makes sure a signed-in person of the right role is on this page.
// Sends everyone else to the login page. Returns the person's details.
export async function requireRole(role) {
  try {
    const currentUser = await callApi('/api/me');
    if (currentUser.role !== role) {
      window.location.href = '/';
      return null;
    }
    return currentUser;
  } catch {
    window.location.href = '/';
    return null;
  }
}

export function fillTopBar(displayName) {
  document.getElementById('who').textContent = displayName;
  document.getElementById('sign-out').addEventListener('click', signOut);
}

// Lets the phone "install" the app and open the shell without internet.
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/service-worker.js').catch(() => {});
}
