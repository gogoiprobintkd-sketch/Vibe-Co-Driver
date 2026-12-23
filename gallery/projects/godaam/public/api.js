// Talks to the Godaam server. If the server says "please sign in", we show the sign in screen again.

let whenSessionEnds = () => {};

export function onSessionEnded(callback) {
  whenSessionEnds = callback;
}

export async function callServer(method, urlPath, body) {
  const options = { method, headers: {} };
  if (body !== undefined) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(urlPath, options);
  } catch (error) {
    throw new Error('Cannot reach the server. Check that it is running and your internet or Wi-Fi is on.');
  }

  const answer = await response.json().catch(() => ({}));
  const isLoginAttempt = urlPath === '/api/login';
  if (response.status === 401 && !isLoginAttempt) {
    whenSessionEnds();
  }
  if (!response.ok) {
    throw new Error(answer.error || 'Something went wrong. Please try again.');
  }
  return answer;
}

export const getFromServer = (urlPath) => callServer('GET', urlPath);
export const sendToServer = (urlPath, body) => callServer('POST', urlPath, body ?? {});
