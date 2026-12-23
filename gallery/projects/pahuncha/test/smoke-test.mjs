// Starts Pahuncha on a spare port with a throw-away database, then walks through the whole job
// as the shop, a rider and a customer, and tries things that must be refused.
// Run it with:  node test/smoke-test.mjs      (prints PASS or FAIL for each check)

import {
  check, send, signIn, makeParcel, startServer, stopServer, removeTempFolder, failedChecks,
} from './test-helpers.mjs';
import { runAccountChecks } from './account-checks.mjs';

async function testPagesAndSafety() {
  const home = await send(null, 'GET', '/');
  check('home page opens and says Pahuncha', home.status === 200 && home.text.includes('Pahuncha'));
  const manifest = await send(null, 'GET', '/manifest.webmanifest');
  check('app manifest is served', manifest.status === 200);
  const secret = await send(null, 'GET', '/src/database.js');
  check('source code files are not served', secret.status === 404);
  const traversal = await send(null, 'GET', '/..%2fserver.js');
  check('path tricks do not reach server.js', traversal.status === 404);
  check('safety headers are set', Boolean(home.headers.get('content-security-policy')));
  const noLogin = await send(null, 'GET', '/api/deliveries');
  check('shop list needs sign-in (401)', noLogin.status === 401);
  const health = await send(null, 'GET', '/api/health');
  check('health address answers ok', health.status === 200 && health.json.ok === true);
}

async function testShopSide(shop, rider1) {
  const created = await send(shop, 'POST', '/api/deliveries', makeParcel('test-request-0001'));
  check('shop creates a delivery', created.status === 201);
  const again = await send(shop, 'POST', '/api/deliveries', makeParcel('test-request-0001'));
  const sameDelivery = again.json.delivery.id === created.json.delivery.id;
  check('pressing Create twice makes only one delivery', sameDelivery);
  const noName = makeParcel('test-request-0002', { customerName: '  ' });
  const noNameAnswer = await send(shop, 'POST', '/api/deliveries', noName);
  check('empty customer name is refused (400)', noNameAnswer.status === 400);
  const badPhone = makeParcel('test-request-0003', { customerPhone: 'abc' });
  const badPhoneAnswer = await send(shop, 'POST', '/api/deliveries', badPhone);
  check('nonsense phone number is refused (400)', badPhoneAnswer.status === 400);
  const list = await send(shop, 'GET', '/api/deliveries');
  check('shop list never contains the customer code', !list.text.includes('handover'));
  const riders = await send(shop, 'GET', '/api/riders');
  check('shop can see the riders', riders.json.riders.length === 2);
  const wrongRole = await send(rider1, 'GET', '/api/deliveries');
  check('a rider cannot open the shop list (403)', wrongRole.status === 403);
  const riderCreates = await send(rider1, 'POST', '/api/deliveries', makeParcel('test-request-0004'));
  check('a rider cannot create deliveries (403)', riderCreates.status === 403);
  return created.json.delivery;
}

async function findRiderId(shop, displayName) {
  const answer = await send(shop, 'GET', '/api/riders');
  return answer.json.riders.find((rider) => rider.displayName === displayName).id;
}

async function testRiderSide(shop, rider1, rider2, delivery) {
  const riderId = await findRiderId(shop, 'Imran');
  const assigned = await send(shop, 'POST', `/api/deliveries/${delivery.id}/rider`, { riderId });
  check('shop chooses a rider', assigned.json.delivery.status === 'assigned');

  const mine = await send(rider1, 'GET', '/api/my-deliveries');
  const ownDelivery = mine.json.deliveries.find((item) => item.id === delivery.id);
  check('rider sees the delivery', Boolean(ownDelivery));
  const leaksSecrets = mine.text.includes('handover') || mine.text.includes('trackingToken');
  check('rider never receives the code or the tracking link', !leaksSecrets);

  const pickupPath = `/api/my-deliveries/${delivery.id}/pickup`;
  const otherRider = await send(rider2, 'POST', pickupPath);
  check("another rider cannot pick up someone else's parcel (404)", otherRider.status === 404);
  const deliverPath = `/api/my-deliveries/${delivery.id}/deliver`;
  const early = await send(rider1, 'POST', deliverPath, { code: '0000' });
  check('cannot deliver before pickup (409)', early.status === 409);
  const pickedUp = await send(rider1, 'POST', pickupPath);
  check('rider marks picked up', pickedUp.status === 200);
}

async function testCustomerSide(rider1, delivery) {
  const trackPath = `/api/track/${delivery.trackingToken}`;
  const customerView = await send(null, 'GET', trackPath);
  const seesParcel = customerView.status === 200 && customerView.json.status === 'picked_up';
  check('customer sees tracking without login', seesParcel);
  const showsPrivateDetails = customerView.text.includes('555') || customerView.text.includes('Test Road');
  check('customer view hides phone and address', !showsPrivateDetails);
  const code = customerView.json.handoverCode;
  check('customer sees a 4 digit code', /^\d{4}$/.test(code));
  const unknown = await send(null, 'GET', '/api/track/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa');
  check('unknown tracking link gives 404', unknown.status === 404);

  const deliverPath = `/api/my-deliveries/${delivery.id}/deliver`;
  const wrongGuess = code === '0000' ? '1111' : '0000';
  const wrongCode = await send(rider1, 'POST', deliverPath, { code: wrongGuess });
  check('wrong code is refused (400)', wrongCode.status === 400);
  const done = await send(rider1, 'POST', deliverPath, { code });
  check('right code marks it delivered', done.status === 200 && done.json.delivery.status === 'delivered');
  const afterwards = await send(null, 'GET', trackPath);
  const finished = afterwards.json.status === 'delivered' && afterwards.json.handoverCode === null;
  check('customer sees Delivered and no code any more', finished);
}

async function testCodeGuessingIsStopped(shop, rider2) {
  const riderId = await findRiderId(shop, 'Kavya');
  const parcel = makeParcel('test-request-0005', { riderId });
  const created = await send(shop, 'POST', '/api/deliveries', parcel);
  const deliveryId = created.json.delivery.id;
  await send(rider2, 'POST', `/api/my-deliveries/${deliveryId}/pickup`);
  const trackPath = `/api/track/${created.json.delivery.trackingToken}`;
  const realCode = (await send(null, 'GET', trackPath)).json.handoverCode;
  const guess = realCode === '1234' ? '4321' : '1234';
  const deliverPath = `/api/my-deliveries/${deliveryId}/deliver`;
  let lastStatus = 0;
  for (let tryNumber = 1; tryNumber <= 5; tryNumber++) {
    lastStatus = (await send(rider2, 'POST', deliverPath, { code: guess })).status;
  }
  check('5 wrong codes lock the delivery (429)', lastStatus === 429);
  const rightButLocked = await send(rider2, 'POST', deliverPath, { code: realCode });
  check('even the right code is refused while locked', rightButLocked.status === 429);
}

async function runAllChecks() {
  const server = await startServer();
  try {
    await testPagesAndSafety();
    const shop = await signIn('shop');
    const rider1 = await signIn('rider1');
    const rider2 = await signIn('rider2');
    const delivery = await testShopSide(shop, rider1);
    await testRiderSide(shop, rider1, rider2, delivery);
    await testCustomerSide(rider1, delivery);
    await testCodeGuessingIsStopped(shop, rider2);
    await runAccountChecks(shop);
  } finally {
    await stopServer(server);
    removeTempFolder();
  }
  const summary = failedChecks === 0 ? 'All checks passed.' : `${failedChecks} check(s) FAILED.`;
  console.log(`\n${summary}`);
  process.exit(failedChecks === 0 ? 0 : 1);
}

runAllChecks();
