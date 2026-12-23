// Keeps the tasting requests in one file: data/requests.json.
// The first time, it fills the file with made-up practice requests so the owner page is not empty.

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// The test file sets NAHOR_DATA_FOLDER, so tests never touch real requests.
const DATA_FOLDER = process.env.NAHOR_DATA_FOLDER || path.join(__dirname, '..', 'data');
const REQUESTS_FILE = path.join(DATA_FOLDER, 'requests.json');
const MAX_SAVED_REQUESTS = 2000;
const ONE_HOUR = 60 * 60 * 1000;
const DUPLICATE_WINDOW = 10 * 60 * 1000;

function makePracticeRequests() {
  const now = Date.now();
  const samples = [
    { name: 'Practice Visitor One', phone: '9000000001', hoursAgo: 30, isCalled: true },
    { name: 'Practice Visitor Two', phone: '9000000002', hoursAgo: 5, isCalled: false },
    { name: 'Practice Visitor Three', phone: '+919000000003', hoursAgo: 1, isCalled: false },
  ];
  return samples.map(sample => ({
    id: crypto.randomUUID(),
    name: sample.name,
    phone: sample.phone,
    createdAt: new Date(now - sample.hoursAgo * ONE_HOUR).toISOString(),
    isCalled: sample.isCalled,
    isPractice: true,
  }));
}

function saveAllRequests(requests) {
  fs.mkdirSync(DATA_FOLDER, { recursive: true });
  // Write to a side file first, so a crash cannot leave a half-written list.
  const sideFile = REQUESTS_FILE + '.tmp';
  fs.writeFileSync(sideFile, JSON.stringify(requests, null, 2));
  fs.renameSync(sideFile, REQUESTS_FILE);
}

// On a live website (NODE_ENV=production) the list starts empty, with no practice requests.
function makeFirstList() {
  const isLiveWebsite = process.env.NODE_ENV === 'production';
  const firstList = isLiveWebsite ? [] : makePracticeRequests();
  saveAllRequests(firstList);
  return firstList;
}

// If the file is damaged (for example after a power cut), keep it for inspection and start a new list.
function setDamagedFileAside() {
  const asideName = REQUESTS_FILE + '.damaged-' + Date.now();
  fs.renameSync(REQUESTS_FILE, asideName);
  console.error('requests.json was damaged. It was kept as ' + asideName + ' and a new list was started.');
  saveAllRequests([]);
  return [];
}

function readAllRequests() {
  if (!fs.existsSync(REQUESTS_FILE)) {
    return makeFirstList();
  }
  try {
    const requests = JSON.parse(fs.readFileSync(REQUESTS_FILE, 'utf8'));
    if (Array.isArray(requests)) {
      return requests;
    }
  } catch (error) {
    // Falls through to the damaged-file handling below.
  }
  return setDamagedFileAside();
}

// The same person pressing "Send" twice should give one request, not two.
function isRecentDuplicate(requests, name, phone) {
  const now = Date.now();
  return requests.some(request =>
    !request.isPractice &&
    request.name === name &&
    request.phone === phone &&
    now - Date.parse(request.createdAt) < DUPLICATE_WINDOW
  );
}

// Returns false when the list is full.
function addRequest(name, phone) {
  const requests = readAllRequests();
  if (isRecentDuplicate(requests, name, phone)) {
    return true;
  }
  if (requests.length >= MAX_SAVED_REQUESTS) {
    return false;
  }
  requests.push({
    id: crypto.randomUUID(),
    name,
    phone,
    createdAt: new Date().toISOString(),
    isCalled: false,
    isPractice: false,
  });
  saveAllRequests(requests);
  return true;
}

// Newest first, for the owner page.
function listRequestsNewestFirst() {
  const requests = readAllRequests();
  return requests.sort((first, second) => second.createdAt.localeCompare(first.createdAt));
}

function setCalled(requestId, isCalled) {
  const requests = readAllRequests();
  const foundRequest = requests.find(request => request.id === requestId);
  if (!foundRequest) {
    return false;
  }
  foundRequest.isCalled = isCalled;
  saveAllRequests(requests);
  return true;
}

module.exports = { addRequest, listRequestsNewestFirst, setCalled };
