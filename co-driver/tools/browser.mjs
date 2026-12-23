// Starts the Chrome or Edge that is already on this computer, without a visible window, and steers it.
// It gets its own empty folder, so it never sees the user's logins, history or open tabs.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';

const LONGEST_WAIT = 20_000;
const wait = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));

export async function openBrowser() {
  const program = findBrowser();
  if (!program) return null;
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'co-driver-look-'));
  const browser = spawn(program, [
    '--headless=new', '--remote-debugging-port=0', '--no-first-run', '--hide-scrollbars',
    '--user-data-dir=' + folder, 'about:blank',
  ], { stdio: 'ignore' });
  const send = await connect(folder);

  return {
    openTab: screen => openTab(send, screen),
    async close() {
      const hasStopped = new Promise(resolve => browser.once('exit', resolve));
      await send('Browser.close');
      await Promise.race([hasStopped, wait(LONGEST_WAIT)]);
      fs.rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
    },
  };
}

function findBrowser() {
  const { PROGRAMFILES, LOCALAPPDATA, BROWSER_PROGRAM } = process.env;
  const programFolders = [PROGRAMFILES, process.env['PROGRAMFILES(X86)'], LOCALAPPDATA].filter(Boolean);
  const places = [
    BROWSER_PROGRAM,
    ...programFolders.map(folder => path.join(folder, 'Google/Chrome/Application/chrome.exe')),
    ...programFolders.map(folder => path.join(folder, 'Microsoft/Edge/Application/msedge.exe')),
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/microsoft-edge',
  ];
  return places.find(place => place && fs.existsSync(place));
}

// The browser writes its address into a file. We connect to it and send it numbered messages.
async function connect(folder) {
  const socket = new WebSocket(await readAddress(folder));
  await new Promise((resolve, reject) => {
    socket.onopen = resolve;
    socket.onerror = () => reject(new Error('The browser did not answer.'));
  });
  const waiting = new Map();
  let lastNumber = 0;

  const send = (method, params = {}, sessionId = undefined) => new Promise((resolve, reject) => {
    lastNumber += 1;
    waiting.set(lastNumber, { resolve, reject });
    socket.send(JSON.stringify({ id: lastNumber, method, params, sessionId }));
  });
  send.listeners = new Set();

  socket.onmessage = event => {
    const message = JSON.parse(event.data);
    const question = waiting.get(message.id);
    waiting.delete(message.id);
    if (message.error) question?.reject(new Error(message.error.message));
    else if (question) question.resolve(message.result);
    else for (const listener of send.listeners) listener(message);
  };
  return send;
}

async function readAddress(folder) {
  const file = path.join(folder, 'DevToolsActivePort');
  const started = Date.now();
  while (Date.now() - started < LONGEST_WAIT) {
    const [port, address] = fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split('\n') : [];
    if (address) return `ws://127.0.0.1:${port}${address}`;
    await wait(100);
  }
  throw new Error('The browser did not start.');
}

async function openTab(send, screen) {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const ask = (method, params) => send(method, params, sessionId);
  const state = { errors: [], isLoaded: false };
  const listen = message => {
    if (message.sessionId !== sessionId) return;
    if (message.method === 'Page.loadEventFired') state.isLoaded = true;
    const error = readError(message);
    if (error) state.errors.push(error);
  };
  send.listeners.add(listen);
  await ask('Page.enable');
  await ask('Runtime.enable');
  await ask('Log.enable');
  const { width, height, isPhone } = screen;
  await ask('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: isPhone });

  const close = async () => {
    send.listeners.delete(listen);
    await send('Target.closeTarget', { targetId });
  };
  return { ...makeTabActions(ask, state, screen), errors: state.errors, close };
}

function makeTabActions(ask, state, screen) {
  return {
    wait,
    run: async (task, ...details) => {
      const expression = `(${task})(...${JSON.stringify(details)})`;
      const answer = await ask('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (answer.exceptionDetails) throw new Error(answer.exceptionDetails.exception.description);
      return answer.result.value;
    },
    async setCookie(url, cookie) {
      const [name, ...value] = cookie.split('=');
      await ask('Network.setCookie', { url, name, value: value.join('=') });
    },
    async goTo(url) {
      const { errorText } = await ask('Page.navigate', { url });
      const started = Date.now();
      while (!errorText && !state.isLoaded && Date.now() - started < LONGEST_WAIT) await wait(100);
      return !errorText;
    },
    // Some parts appear only when you scroll to them, so we visit the whole page before the long picture.
    async scrollThrough(pageHeight) {
      for (let place = 0; place < pageHeight; place += screen.height / 2) {
        await ask('Runtime.evaluate', { expression: `window.scrollTo({ top: ${place}, behavior: 'instant' })` });
        await wait(150);
      }
      await ask('Runtime.evaluate', { expression: 'window.scrollTo({ top: 0, behavior: "instant" })' });
      await wait(600);
    },
    async takePicture(height = screen.height) {
      const clip = { x: 0, y: 0, width: screen.width, height, scale: 1 };
      const { data } = await ask('Page.captureScreenshot', { clip, captureBeyondViewport: height > screen.height });
      return Buffer.from(data, 'base64');
    },
  };
}

function readError({ method, params }) {
  if (method === 'Runtime.exceptionThrown') {
    const { exception, text } = params.exceptionDetails;
    return (exception?.description ?? text).split('\n')[0];
  }
  if (method === 'Log.entryAdded' && params.entry.level === 'error') {
    return `${params.entry.text} ${params.entry.url ?? ''}`;
  }
  return null;
}
