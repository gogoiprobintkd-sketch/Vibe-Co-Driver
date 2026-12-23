// Runs the owner page: signs in, shows the tasting requests, and lets the owner mark them as called.
// Visitor text is always put on the page as plain text, never as HTML, so nobody can inject code.

const loginBox = document.getElementById('loginBox');
const requestsBox = document.getElementById('requestsBox');
const loadingMessage = document.getElementById('loadingMessage');
const loginMessage = document.getElementById('loginMessage');
const requestList = document.getElementById('requestList');
const emptyMessage = document.getElementById('emptyMessage');
const requestCount = document.getElementById('requestCount');

function showOnly(boxToShow) {
  loginBox.hidden = boxToShow !== loginBox;
  requestsBox.hidden = boxToShow !== requestsBox;
  loadingMessage.hidden = true;
}

async function sendJson(url, data) {
  const answer = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return answer;
}

function makeElement(tagName, className, text) {
  const element = document.createElement(tagName);
  if (className) {
    element.className = className;
  }
  if (text !== undefined) {
    element.textContent = text;
  }
  return element;
}

function makeRequestCard(request) {
  const card = makeElement('li', 'request-card' + (request.isCalled ? ' is-called' : ''));

  const nameLine = makeElement('h2', 'request-name', request.name);
  if (request.isPractice) {
    nameLine.append(makeElement('span', 'practice-tag', 'practice'));
  }

  const phoneLink = makeElement('a', 'request-phone', request.phone);
  phoneLink.href = 'tel:' + request.phone.replace(/[^+\d]/g, '');

  const timeLine = makeElement('p', 'request-time', 'Sent: ' + new Date(request.createdAt).toLocaleString());

  const buttonText = request.isCalled ? 'Not called yet' : 'Mark as called';
  const calledButton = makeElement('button', 'button button-small', buttonText);
  calledButton.type = 'button';
  calledButton.addEventListener('click', async () => {
    calledButton.disabled = true;
    await sendJson('/api/owner/called', { id: request.id, isCalled: !request.isCalled });
    loadRequests();
  });

  card.append(nameLine, phoneLink, timeLine, calledButton);
  return card;
}

async function loadRequests() {
  const answer = await fetch('/api/owner/requests');
  if (answer.status === 401) {
    showOnly(loginBox);
    return;
  }
  const { requests } = await answer.json();
  requestList.replaceChildren(...requests.map(makeRequestCard));
  const waitingCount = requests.filter(request => !request.isCalled).length;
  requestCount.textContent = requests.length + ' requests, ' + waitingCount + ' still to call';
  emptyMessage.hidden = requests.length > 0;
  showOnly(requestsBox);
}

document.getElementById('loginForm').addEventListener('submit', async event => {
  event.preventDefault();
  loginMessage.textContent = '';
  const passwordBox = document.getElementById('ownerPassword');
  let answer;
  try {
    answer = await sendJson('/api/owner/login', { password: passwordBox.value });
  } catch (error) {
    loginMessage.textContent = 'No internet? Please check your connection and try again.';
    return;
  }
  if (answer.ok) {
    passwordBox.value = '';
    loadRequests();
    return;
  }
  const result = await answer.json();
  loginMessage.textContent = result.error;
});

document.getElementById('logoutButton').addEventListener('click', async () => {
  await sendJson('/api/owner/logout', {});
  showOnly(loginBox);
});

loadRequests().catch(() => {
  loadingMessage.hidden = false;
  loadingMessage.textContent = 'Could not load. Please refresh the page.';
});
