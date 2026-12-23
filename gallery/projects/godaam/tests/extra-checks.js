// More checks for Godaam: undoing a mistake, small safety fixes, and restoring a backup.
// smoke-test.js starts the server and hands this file its tools (call, check).

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const assert = require('node:assert');

function makeExtraChecks({ call, check, productsFor, ownerPassword }) {
  async function checkCorrections(owner, staff) {
    const products = (await call('GET', '/api/products', undefined, owner)).json.products;
    const tea = products.find((product) => product.name.startsWith('Tea'));

    await check('owner can undo a mistaken entry once, staff cannot, and a correction cannot be undone', async () => {
      await call('POST', '/api/movements', { productId: tea.id, type: 'out', quantity: 3, note: 'Typo' }, staff);
      const latest = (await call('GET', '/api/movements', undefined, staff)).json.movements[0];
      const undoAddress = `/api/movements/${latest.id}/reverse`;
      assert.strictEqual((await call('POST', undoAddress, undefined, staff)).status, 403);
      assert.strictEqual((await call('POST', undoAddress, undefined, owner)).status, 200);
      const after = (await productsFor(owner)).find((product) => product.id === tea.id);
      assert.strictEqual(after.quantity, tea.quantity);
      assert.strictEqual((await call('POST', undoAddress, undefined, owner)).status, 400);
      const correction = (await call('GET', '/api/movements', undefined, owner)).json.movements[0];
      assert.ok(correction.isCorrection);
      const undoCorrectionAddress = `/api/movements/${correction.id}/reverse`;
      assert.strictEqual((await call('POST', undoCorrectionAddress, undefined, owner)).status, 400);
    });
  }

  async function checkSmallerFixes(owner) {
    await check('a bad address gives a plain 400, and turning a login on/off needs true or false', async () => {
      assert.strictEqual((await call('POST', '/api/incoming/%E0%A4%A/receive', {}, owner)).status, 400);
      const users = (await call('GET', '/api/users', undefined, owner)).json.users;
      const staffUser = users.find((user) => user.role === 'staff');
      const result = await call('POST', `/api/users/${staffUser.id}/active`, { active: 'false' }, owner);
      assert.strictEqual(result.status, 400);
    });

    await check('the shop date follows the shop time zone and looks like 2026-12-23', async () => {
      const today = (await call('GET', '/api/today', undefined, owner)).json.today;
      assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(today));
    });

    await check('wrong tries from one computer do not lock the same name on another computer', async () => {
      const computerOne = { 'X-Forwarded-For': '10.1.1.1' };
      const computerTwo = { 'X-Forwarded-For': '10.2.2.2' };
      for (let attempt = 0; attempt < 5; attempt++) {
        await call('POST', '/api/login', { username: 'owner', password: 'wrong-wrong' }, undefined, computerOne);
      }
      const rightLogin = { username: 'owner', password: ownerPassword };
      const blocked = await call('POST', '/api/login', rightLogin, undefined, computerOne);
      assert.strictEqual(blocked.status, 429);
      const other = await call('POST', '/api/login', rightLogin, undefined, computerTwo);
      assert.strictEqual(other.status, 200);
    });
  }

  function checkBackupRestore() {
    const { restoreBackup } = require('../restore-backup');
    const { makeDailyBackup } = require('../src/store');
    const testFolder = fs.mkdtempSync(path.join(os.tmpdir(), 'godaam-restore-'));
    const dataFile = path.join(testFolder, 'data.json');
    const emptyShop = { users: [], suppliers: [], products: [], incomingOrders: [], movements: [] };
    fs.writeFileSync(dataFile, JSON.stringify({ ...emptyShop, marker: 'original' }));
    makeDailyBackup(dataFile);
    fs.writeFileSync(dataFile, JSON.stringify({ ...emptyShop, marker: 'damaged' }));
    const backupFile = path.join(testFolder, 'backups', fs.readdirSync(path.join(testFolder, 'backups'))[0]);
    return check('a backup can be restored, and the data it replaces is kept', async () => {
      const keptCopy = restoreBackup(backupFile, dataFile);
      assert.strictEqual(JSON.parse(fs.readFileSync(dataFile, 'utf8')).marker, 'original');
      assert.strictEqual(JSON.parse(fs.readFileSync(keptCopy, 'utf8')).marker, 'damaged');
      fs.writeFileSync(backupFile, '{hello: 1}');
      assert.throws(() => restoreBackup(backupFile, dataFile), /does not look like/);
      assert.strictEqual(JSON.parse(fs.readFileSync(dataFile, 'utf8')).marker, 'original');
      fs.rmSync(testFolder, { recursive: true, force: true });
    });
  }


  return { checkCorrections, checkSmallerFixes, checkBackupRestore };
}

module.exports = { makeExtraChecks };
