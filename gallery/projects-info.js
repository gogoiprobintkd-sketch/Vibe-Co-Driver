// What the gallery says about the four full projects. Each one lives in its own folder in "projects".
// "story" follows one real action through the code. "attacks" says what the project's own tests try to break.
export const PROJECTS = [
  {
    id: 'nahor',
    name: 'Nahor',
    about: 'A bold website for a tea brand. The whole page is a cup of chai you can stir.',
    request: 'A very fancy, modern website.',
    pictures: [
      { file: 'nahor-wide-1', words: 'The first screen on a computer, full of moving chai' },
      { file: 'nahor-phone-1', words: 'The first screen on a phone' },
    ],
    easyBecause: [
      'Choosing a chai changes the colour of the whole page, so you see that it worked.',
      'The form asks only for a name and a phone number.',
      'If your computer is set to less movement, the chai stands still.',
    ],
    files: [
      'server.js', 'lib/validation.js', 'lib/requestStore.js', 'lib/ownerSession.js', 'lib/rateLimiter.js',
      'lib/staticFiles.js', 'public/home.js', 'public/tasting-form.js', 'public/liquid.js', 'public/flower.js',
    ],
    story: [
      { say: 'You choose a chai, and the page takes its colour.', look: 'chooseChai' },
      { say: 'You ask for a tasting. The form checks its two boxes.', look: 'sendForm' },
      { say: 'The server checks everything again.', look: 'handleTastingRequest' },
      { say: 'It cleans the name and the phone number.', look: 'checkTastingRequest' },
      { say: 'It saves the request, and only once.', look: 'addRequest' },
      { say: 'Only the signed-in owner can read the list.', look: 'handleOwnerApi' },
    ],
    testCommand: 'node gallery/projects/nahor/test.mjs',
    attacks: [
      {
        name: 'Read the customer list',
        protection: 'The list opens only for a signed-in owner.',
        look: 'handleOwnerApi',
      },
      {
        name: 'Guess the owner password',
        protection: 'After a few wrong tries you must wait.',
        look: 'signIn',
      },
      {
        name: 'Read secret files of the server',
        protection: 'Only the public folder can be opened.',
        look: 'sendStaticFile',
      },
      {
        name: 'Send the same request twice',
        protection: 'The second copy is not saved.',
        look: 'isRecentDuplicate',
      },
      {
        name: 'Damage the data file',
        protection: 'The site goes on, and the damaged file is kept.',
        look: 'setDamagedFileAside',
      },
    ],
    beforeReal: [
      'Hosting with https, and a disk that keeps the data.',
      'A message to the owner when a new request arrives.',
      'A short privacy note, because it saves phone numbers.',
    ],
  },
  {
    id: 'sutradhar',
    name: 'Sutradhar',
    about: 'A quiet, clean shop for notebooks and pens. White space, one red thread.',
    request: 'A simple, professional online shop.',
    pictures: [
      { file: 'sutradhar-wide-1', words: 'The shop on a computer' },
      { file: 'sutradhar-phone-2', words: 'One product on a phone' },
    ],
    easyBecause: [
      'Price, stock and delivery cost are on the page before you add anything.',
      'You order without making an account.',
      'You track an order with its code and your phone number.',
    ],
    files: [
      'src/orders.js', 'src/orderValidation.js', 'src/shopRoutes.js', 'src/ownerAuth.js', 'src/ownerRoutes.js',
      'src/staticFiles.js', 'src/productDrawings.js', 'public/js/cart.js', 'public/js/cartPage.js',
      'public/js/checkoutPage.js',
    ],
    story: [
      { say: 'You press Add to cart.', look: 'addToCart' },
      { say: 'The cart adds up the prices and the delivery.', look: 'calculateTotals' },
      { say: 'You send the order.', look: 'submitOrder' },
      { say: 'The server checks how many you want of each item.', look: 'cleanCartLines' },
      { say: 'It saves the order with its own prices.', look: 'placeOrder' },
      { say: 'It takes the items out of the stock.', look: 'takeFromStock' },
    ],
    testCommand: 'node --test gallery/projects/sutradhar/test/*.test.js',
    attacks: [
      {
        name: 'Pay 1 rupee for a notebook',
        protection: 'The price comes from the shop, never from the browser.',
        look: 'placeOrder',
      },
      {
        name: 'Buy more than there is',
        protection: 'Stock can never go below zero.',
        look: 'takeFromStock',
      },
      {
        name: 'Read the order of a stranger',
        protection: 'You need the order code and the phone number.',
        look: 'lookUpOrderForCustomer',
      },
      {
        name: 'Open the owner pages',
        protection: 'Every owner action asks who you are.',
        look: 'requireOwner',
      },
      {
        name: 'Block the stock with many fake orders',
        protection: 'One phone number can keep only 3 orders waiting.',
        look: 'refuseIfTooManyWaitingOrders',
      },
    ],
    beforeReal: [
      'Hosting with https, and a copy of the backups in a second place.',
      'Online payment, if you do not want cash on delivery only.',
      'Return rules and a privacy note.',
    ],
  },
  {
    id: 'pahuncha',
    name: 'Pahuncha',
    about: 'A delivery app. The shop sends, the rider brings, the customer watches.',
    request: 'A delivery app.',
    pictures: [
      { file: 'pahuncha-wide-1', words: 'The page of the shop on a computer' },
      { file: 'pahuncha-phone-1', words: 'What the customer sees on a phone' },
      { file: 'pahuncha-phone-2', words: 'What the rider sees on a phone' },
    ],
    easyBecause: [
      'The scooter stands where the parcel really is.',
      'The rider sees one job in lime, with a large address.',
      'The customer needs no app and no password, only a link.',
    ],
    files: [
      'src/shop-deliveries.js', 'src/rider-deliveries.js', 'src/tracking.js', 'src/router.js', 'src/passwords.js',
      'src/staff-accounts.js', 'src/sessions.js', 'public/shop.js', 'public/rider.js', 'public/track.js',
      'public/street.js',
    ],
    story: [
      { say: 'The shop writes down a parcel.', look: 'createDelivery', file: 'public/shop.js' },
      {
        say: 'The server saves it with a secret link and a 4-digit code.',
        look: 'createDelivery',
        file: 'src/shop-deliveries.js',
      },
      { say: 'The shop chooses a rider.', look: 'assignRider' },
      { say: 'The rider picks it up.', look: 'markPickedUp' },
      { say: 'The customer sees the scooter on the way.', look: 'drawStreet' },
      { say: 'The right code at the door finishes the delivery.', look: 'markDelivered' },
    ],
    testCommand: 'node gallery/projects/pahuncha/test/smoke-test.mjs',
    attacks: [
      {
        name: 'Say "delivered" without going there',
        protection: 'Only the customer knows the code, and wrong tries are limited.',
        look: 'recordWrongCode',
      },
      {
        name: 'Read the code as the rider',
        protection: 'The server never sends the code to a rider.',
        look: 'toRiderView',
      },
      {
        name: 'Take the parcel of another rider',
        protection: 'A rider can touch only their own parcels.',
        look: 'getOwnDeliveryRow',
      },
      {
        name: 'Open the shop pages as a rider',
        protection: 'Every address checks the role first.',
        look: 'checkWhoMayUse',
      },
      {
        name: 'Stay signed in after the password changed',
        protection: 'A new password signs out every other phone.',
        look: 'signEveryoneOut',
      },
    ],
    beforeReal: [
      'Hosting with https, with practice data turned off.',
      'A try on real phones, outside, in the sun.',
      'Privacy rules for phone numbers and addresses.',
    ],
  },
  {
    id: 'godaam',
    name: 'Godaam',
    about: 'The stock of a shop, drawn as shelves. You see what runs out before it does.',
    request: 'An app that lets people understand the logistics of their shop.',
    pictures: [
      { file: 'godaam-wide-1', words: 'The shelves and the list for today on a computer' },
      { file: 'godaam-phone-1', words: 'The same shelves on a phone' },
    ],
    easyBecause: [
      'One box is two days of stock. Yellow is running low, red is finished.',
      'What needs you stands on the top shelf.',
      'Every task has one button that starts it.',
    ],
    files: [
      'src/app.js', 'src/routes-stock.js', 'src/routes-incoming.js', 'src/routes-account.js', 'src/stock-actions.js',
      'src/stock-rules.js', 'src/privacy.js', 'public/shelf.js', 'public/screen-today.js', 'public/screen-move.js',
    ],
    story: [
      { say: 'You write down what was sold.', look: 'buildMoveForm' },
      { say: 'The server checks the entry.', look: 'addStockMovement' },
      { say: 'It changes the stock and keeps the history.', look: 'recordMovement' },
      { say: 'It works out how much you sell in a day.', look: 'averageSoldPerDay' },
      { say: 'It writes the list for today.', look: 'buildTodayActions' },
      { say: 'The screen draws the boxes.', look: 'buildBoxes' },
    ],
    testCommand: 'node gallery/projects/godaam/tests/smoke-test.js',
    attacks: [
      {
        name: 'Read buying prices as staff',
        protection: 'The server removes them from every answer to staff.',
        look: 'hidePricesFromStaff',
      },
      {
        name: 'Do the work of the owner as staff',
        protection: 'Every address checks the role first.',
        look: 'handleApiRequest',
      },
      {
        name: 'Take out more than there is',
        protection: 'The server refuses and says how many are left.',
        look: 'recordMovement',
      },
      {
        name: 'Receive one delivery twice',
        protection: 'Only an open delivery can be received.',
        look: 'findOpenOrder',
      },
      {
        name: 'Hide a mistake',
        protection: 'An entry can be undone, but the old one stays in the list.',
        look: 'reverseMovement',
      },
    ],
    beforeReal: [
      'Hosting with https. On shop Wi-Fi alone, passwords travel unprotected.',
      'A ready login service, once it is online.',
      'A second place for the backups.',
    ],
  },
];
