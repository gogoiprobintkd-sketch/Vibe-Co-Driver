// What the gallery says about each app. "story" follows one real action through the code, function by function.
export const APPS = [
  {
    id: 'dabba',
    name: 'Dabba',
    about: 'Order a home-cooked lunch. The thali fills up as you choose.',
    map: 'order-taking',
    tryThis: [
      'Add three dishes and watch the thali.',
      'Order with a wrong phone number, and see what it says.',
      'Place an order, then open Kitchen and move it along.',
    ],
    easyBecause: [
      'The picture of your thali is the cart. Nothing to open or look for.',
      'No sign-up. A private link follows the order.',
      'The button says the full price before you press it.',
    ],
    files: ['app.js', 'screen.js', 'kitchen.js', 'food-pictures.js'],
    story: [
      { say: 'You press + on a dish.', look: 'changeQuantity' },
      { say: 'You press Order. It sends your dishes, never the prices.', look: 'placeOrder', file: 'screen.js' },
      { say: 'The kitchen reads the cart and takes prices from its own menu.', look: 'readCart' },
      { say: 'It adds everything up.', look: 'addUp' },
      { say: 'You see the order and where it is now.', look: 'followOrder' },
    ],
    beforeReal: [
      'Save orders in a database, so a restart does not lose them.',
      'Tell the cook about new orders by message.',
      'Limit how many orders one visitor can send.',
    ],
  },
  {
    id: 'kesh',
    name: 'Kesh',
    about: 'Book a salon chair. The day is a comb, and a broken tooth is a taken time.',
    map: 'booking',
    tryThis: [
      'Switch from Haircut to Colour. Long services have fewer free teeth.',
      'Book a time. The code arrives on top, like an SMS.',
      'Open My bookings and cancel it.',
    ],
    easyBecause: [
      'You see the whole day at once, free and taken.',
      'It asks for your number only when you book.',
      'After signing in, it goes on with the booking you wanted.',
    ],
    files: ['app.js', 'screen.js'],
    story: [
      { say: 'You choose a service, and the page asks for its times.', look: 'showTimes', file: 'screen.js' },
      { say: 'Two bookings clash when each starts before the other ends.', look: 'isTimeFree' },
      { say: 'You press Book, and it sends a code to your phone.', look: 'sendCode' },
      { say: 'The right code signs you in.', look: 'signIn' },
      { say: 'It checks the time once more and saves the booking.', look: 'book', file: 'app.js' },
    ],
    beforeReal: [
      'Connect a real SMS or login service.',
      'Save bookings in a database with a rule against overlapping times.',
      'Give the salon its own screen.',
    ],
  },
  {
    id: 'rekha',
    name: 'Rekha',
    about: 'Learn to draw, one line at a time. Draw on the sheet with your finger.',
    map: 'members',
    tryThis: [
      'Open the sleepy cat and draw over it.',
      'Get the full course. Use any made-up email.',
      'Write a note with <b>code</b> in it.',
    ],
    easyBecause: [
      'Two lessons are open before it asks for anything.',
      'One line, one sentence, one button at a time.',
      'Closed lessons say why they are closed.',
    ],
    files: ['app.js', 'passwords.js', 'payments.js', 'lessons.js', 'screen.js', 'lesson-screen.js'],
    story: [
      { say: 'You join. The app keeps a scrambled form of your password.', look: 'hashPassword' },
      { say: 'You start a payment for the price the app decides.', look: 'startPayment' },
      { say: 'The payment company sends a signed message: paid.', look: 'hearFromPaymentCompany' },
      { say: 'Before every lesson, the app asks: may this person open it?', look: 'mustOpen' },
      { say: 'The lesson arrives and grows line by line.', look: 'goTo' },
    ],
    beforeReal: [
      'Connect a real payment company and use its own signature check.',
      'Add "forgot password" and confirm the email.',
      'Save members in a database.',
    ],
  },
  {
    id: 'hisaab',
    name: 'Hisaab',
    about: 'Share the cost of a trip and see who pays whom.',
    map: 'members',
    tryThis: [
      'Add 100 rupees shared by three people.',
      'Untick a friend who did not eat, and watch the payments change.',
      'Remove a spend you added.',
    ],
    easyBecause: [
      'The answer comes first: who pays whom, and how much.',
      'Your own payments are the largest.',
      'Everybody is ticked already, so most spends need two boxes.',
    ],
    files: ['app.js', 'money.js', 'screen.js'],
    story: [
      { say: 'You save a spend. The app checks the amount and the people.', look: 'addSpend' },
      { say: 'It splits the amount in whole paise.', look: 'splitEvenly' },
      { say: 'It works out who is owed and who owes.', look: 'findBalances' },
      { say: 'It finds a short list of payments.', look: 'whoPaysWhom' },
      { say: 'You see your own payments first.', look: 'drawPayments' },
    ],
    beforeReal: [
      'Save trips in a database.',
      'Let people get back in on a new phone.',
      'Limit how many trips one visitor can start.',
    ],
  },
];
