// Runs every test at the same time. Do this before you save a change.
//
//   node test/all.mjs
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const folder = path.dirname(fileURLToPath(import.meta.url));
const TESTS = ['repo', 'brake-start', 'tools', 'check', 'gallery'];

const results = await Promise.all(TESTS.map(run));
for (const { name, code, text } of results) {
  const answer = code === 0 ? 'OK  ' : 'FAIL';
  console.log(`${answer}  ${name}\n${showFailures(text)}`);
}
process.exitCode = results.every(result => result.code === 0) ? 0 : 1;

function run(name) {
  return new Promise(resolve => {
    const test = spawn(process.execPath, [path.join(folder, `${name}.test.mjs`)]);
    let text = '';
    test.stdout.on('data', part => { text += part; });
    test.stderr.on('data', part => { text += part; });
    test.on('exit', code => resolve({ name, code, text }));
  });
}

function showFailures(text) {
  const lines = text.split('\n').filter(line => line.trim() !== '' && !line.startsWith('ok'));
  return lines.map(line => '      ' + line).join('\n');
}
