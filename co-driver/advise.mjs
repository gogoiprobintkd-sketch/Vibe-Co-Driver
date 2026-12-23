#!/usr/bin/env node
// Looks at the project and says which hosting and which connections (MCP) fit. Uses no AI.
//
//   node co-driver/advise.mjs                               show advice
//   node co-driver/advise.mjs add supabase --ref project-id   prepare one connection
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { findProjectFolder, readJson } from './tools/files.mjs';
import { lookAtProject } from './tools/look-at-project.mjs';
import { addConnection } from './tools/add-connection.mjs';

const TOO_LARGE_FOR_CODE_FOLDER = 25_000_000;
const LARGE_FILES_TO_SHOW = 5;

const ourFolder = path.dirname(fileURLToPath(import.meta.url));
const { list: connections, checked } = readJson(path.join(ourFolder, 'connections.json'));
const project = findProjectFolder();
const DAYS_UNTIL_OLD = 180;
const [command, name = '', ...options] = process.argv.slice(2);

if (command === 'add') addConnection(project, name, valueAfter('--ref'), connections);
else showAdvice(lookAtProject(project));

function valueAfter(option) {
  const place = options.indexOf(option);
  return place >= 0 ? options[place + 1] ?? '' : '';
}

function showAdvice(project) {
  console.log(`Project: ${project.fileCount} files, ${readableSize(project.totalSize)}. ${describe(project)}.`);
  showLargeFiles(project.largeFiles);
  console.log('\nHosting: ' + hostingAdvice(project));
  if (project.savesInFiles) {
    console.log('  Careful: it seems to save data in files. Many hosts erase those at every update.');
    console.log('  Use a permanent disk or a database.');
  }
  showConnections(findConnections(project));
  console.log(`\nAddresses were checked on ${checked}. Prices and limits change, so look at the official page.`);
  const daysOld = (Date.now() - new Date(checked)) / 86_400_000; // Milliseconds in a day.
  if (daysOld > DAYS_UNTIL_OLD) console.log('That is long ago. Check every address here before you use it.');
}

function describe(project) {
  const parts = [];
  if (project.isMobileApp) parts.push('mobile app');
  if (project.usesWebFramework) parts.push('web framework');
  if (project.hasOwnServer) parts.push('own server');
  if (parts.length === 0) parts.push('pages only');
  if (project.savesInFiles) parts.push('may save data in files');
  return parts.join(', ');
}

function showLargeFiles(largeFiles) {
  if (largeFiles.length === 0) return;
  const shown = largeFiles.slice(0, LARGE_FILES_TO_SHOW).map(file => `${file.name} (${readableSize(file.size)})`);
  const hidden = largeFiles.length - shown.length;
  console.log('Large files: ' + shown.join(', ') + (hidden > 0 ? ` and ${hidden} more` : ''));
  if (largeFiles[0].size > TOO_LARGE_FOR_CODE_FOLDER) {
    console.log('  Files over 25 MB: keep them in storage, not in the code folder.');
    console.log('  Many hosts and GitHub limit single files.');
  }
}

function hostingAdvice(project) {
  if (project.hosting) return `already set up for ${project.hosting}. Stay there unless there is a real problem.`;
  if (project.hasOwnServer || (project.savesInFiles && !project.usesWebFramework)) {
    return 'needs a server that stays on, such as Render, Railway or a VPS.';
  }
  if (project.usesWebFramework) return 'Vercel, Netlify or Cloudflare. Vercel\'s free plan is not for business use.';
  if (project.isMobileApp) return 'the app goes to the stores. Its server or database is hosted separately.';
  return 'pages only: Netlify, Cloudflare or GitHub Pages.';
}

function findConnections(project) {
  const { uses, hasFile, hosting } = project;
  const usedServices = {
    supabase: uses(/^@supabase\//) || hasFile('supabase'),
    neon: uses(/^@neondatabase\//),
    firebase: uses(/^firebase(-admin)?$/) || hasFile('firebase.json'),
    stripe: uses(/^stripe$|^@stripe\//),
    razorpay: uses(/^razorpay$/),
  };
  const found = [];
  for (const [service, isUsed] of Object.entries(usedServices)) {
    if (isUsed) found.push({ service, reason: 'the project uses it' });
  }
  if (['Vercel', 'Netlify', 'Cloudflare'].includes(hosting)) {
    found.push({ service: hosting.toLowerCase(), reason: 'the project is hosted there' });
  }
  const hasScreens = !project.isMobileApp && project.fileCount > 2;
  if (hasScreens) found.push({ service: 'playwright', reason: 'to test the screens like a person' });
  return found;
}

function showConnections(found) {
  console.log('\nConnections (MCP) that fit, add one only when a step needs it:');
  if (found.length === 0) console.log('  none yet');
  for (const { service, reason } of found) {
    const { for: purpose, note } = connections[service];
    console.log(`  ${service}: ${purpose}. Because ${reason}. ${note[0].toUpperCase()}${note.slice(1)}`);
  }
}

function readableSize(bytes) {
  if (bytes > 1_000_000) return (bytes / 1_000_000).toFixed(1) + ' MB';
  return Math.ceil(bytes / 1000) + ' KB';
}
