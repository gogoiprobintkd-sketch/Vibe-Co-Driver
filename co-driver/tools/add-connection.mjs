// Prepares one connection (MCP) between the AI tool and a service such as Supabase.
// It only writes settings. The AI tool asks the person before it uses them.
import path from 'node:path';
import { readJson, writeJson } from './files.mjs';

export function addConnection(root, name, projectId, connections) {
  const connection = Object.hasOwn(connections, name) ? connections[name] : null;
  if (!connection) stop('Choose one of: ' + Object.keys(connections).join(', '));
  if (projectId && !/^[\w-]{3,64}$/.test(projectId)) {
    stop('That does not look like a project id. Do not put a key here.');
  }
  const address = fullAddress(connection, projectId);
  const settings = readSettings(root, connection, address);
  for (const { file, content, entry } of settings) saveSettings(root, file, content, name, entry);
  showNextSteps(name, connection, address, projectId);
}

function stop(message) {
  console.error(message);
  process.exit(1);
}

function fullAddress(connection, projectId) {
  if (!connection.url) return null; // This one runs on the person's own computer.
  if (!connection.ref || !projectId) return connection.url;
  return `${connection.url}&${connection.ref}=${projectId}`;
}

// Reads every file before writing any, so a broken file stops us in time.
function readSettings(root, connection, address) {
  const onThisComputer = { command: connection.command, args: connection.args };
  const entries = {
    '.mcp.json': address ? { type: 'http', url: address } : onThisComputer,
    '.cursor/mcp.json': address ? { url: address } : onThisComputer,
    '.gemini/settings.json': address ? { httpUrl: address } : onThisComputer,
  };
  return Object.entries(entries).map(([file, entry]) => {
    try {
      return { file, entry, content: readJson(path.join(root, file)) };
    } catch {
      return stop(`${file} is not valid JSON. Nothing was changed.`);
    }
  });
}

function saveSettings(root, file, content, name, entry) {
  content.mcpServers ??= {};
  if (content.mcpServers[name]) {
    console.log(`${file}: ${name} was already there, not changed`);
    return;
  }
  content.mcpServers[name] = entry;
  writeJson(path.join(root, file), content);
  console.log(`${file}: ${name} added`);
}

function showNextSteps(name, connection, address, projectId) {
  const target = address ? `--url "${address}"` : `-- ${[connection.command, ...connection.args].join(' ')}`;
  console.log(`Codex: codex mcp add ${name} ${target}`);
  console.log(`\nBe careful: ${connection.note}`);
  if (connection.ref && !projectId) {
    console.log('No project id given, so it can see every project in the account. Better: add --ref <project id>.');
  }
  console.log('Restart your AI tool in this folder. It will ask you to approve the connection.');
  console.log('Sign in on the service\'s own page, never in the chat.');
  console.log('Instructions: ' + connection.docs);
}
