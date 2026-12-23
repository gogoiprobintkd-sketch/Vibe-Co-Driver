// The screens use this to ask the app for something: ask('GET', '/menu')
//
// Normally the question goes to the server (see start.mjs).
// On the gallery website there is no server, so with "?demo" in the address
// the very same rules run inside the page, with practice data.

export const isDemo = new URLSearchParams(location.search).has('demo');

export async function createAsk(createApp, practice) {
  if (!isDemo) return askServer;

  const app = createApp(practice.options);
  let session = (await practice.prepare?.(app)) ?? null;
  return async function askPage(method, path, body) {
    const answer = await app.handle({ method, path, body, session });
    if (answer.session !== undefined) session = answer.session;
    return bodyOrProblem(answer.status, answer.body);
  };
}

async function askServer(method, path, body) {
  let response;
  try {
    response = await fetch('/api' + path, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: method === 'GET' ? undefined : JSON.stringify(body ?? {}),
    });
  } catch {
    throw new Error('No connection. Check your internet and try again.');
  }
  return bodyOrProblem(response.status, await response.json());
}

function bodyOrProblem(status, body) {
  if (status >= 400) throw new Error(body.error);
  return body;
}
