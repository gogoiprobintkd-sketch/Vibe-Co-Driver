// Draws the street on the sign-in and tracking pages: the shop, the customer's house and the scooter.
// The drawing always tells the truth: where the scooter stands depends on the parcel's status.

const SVG = 'http://www.w3.org/2000/svg';
const STOP_AT_THE_SHOP = 122;
const STOP_ON_THE_WAY = 212;

const CITY = `
  <circle cx="246" cy="78" r="46" fill="#7d5aff"/>
  <path d="M118 220 V146 H152 V124 H184 V160 H206 V138 H240 V168 H262 V150 H294 V220Z" fill="#4a1fe3"/>
  <path d="M128 158h8v9h-8z M160 138h8v9h-8z M160 156h8v9h-8z M216 152h8v9h-8z M272 164h8v9h-8z" fill="#7d5aff"/>`;

const SHOP = `
  <rect x="16" y="112" width="96" height="108" fill="#fff"/>
  <rect x="26" y="96" width="76" height="20" rx="4" fill="#150a33"/>
  <path d="M36 106 H92" stroke="#c9ff3b" stroke-width="5" stroke-linecap="round"/>
  <rect x="26" y="150" width="42" height="44" rx="3" fill="#cfc2ff"/>
  <path d="M32 194 v-14 h13 v14 M49 194 v-22 h12 v22" fill="#ff7aa8"/>
  <rect x="76" y="150" width="26" height="70" rx="3" fill="#150a33"/>
  <circle cx="96" cy="188" r="2.5" fill="#c9ff3b"/>
  <path d="M8 122 H120 L114 142 Q107 150 100 142 Q93 150 86 142 Q79 150 72 142 Q65 150 57 142
    Q50 150 43 142 Q36 150 29 142 Q22 150 14 142Z" fill="#c9ff3b"/>
  <path d="M36 122 H50 L43 142 Q36 150 29 142Z M64 122 H78 L72 142 Q65 150 57 142Z M92 122 H106 L100 142
    Q93 150 86 142Z" fill="#fff"/>`;

const TREE = `
  <rect x="277" y="186" width="6" height="34" fill="#150a33"/>
  <circle cx="280" cy="170" r="22" fill="#19c27c"/><circle cx="273" cy="163" r="8" fill="#5fe3a9"/>`;

const PARCEL = `
  <rect width="24" height="21" rx="3" fill="#ffb04d"/><rect x="9" width="6" height="21" fill="#fff"/>`;

const WIND = `
  <g class="wind" stroke="#fff" stroke-width="3" stroke-linecap="round">
    <path d="M-104 -84 h18 M-112 -58 h24 M-98 -32 h14"/>
  </g>`;

const SCOOTER_BODY = `
  <path d="M37 -16 L27 -84 H15" fill="none" stroke="#150a33" stroke-width="6"
    stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M-54 -26 Q-56 -56 -26 -56 H-8 Q-2 -56 -1 -46 L1 -28 H14 L25 -72 H37 L31 -24
    Q29 -14 18 -14 H-20 Q-34 -34 -54 -26Z" fill="#c9ff3b"/>
  <circle cx="35" cy="-68" r="6" fill="#fff"/>
  <rect x="-48" y="-63" width="48" height="9" rx="4.5" fill="#150a33"/>
  <rect x="-80" y="-106" width="42" height="42" rx="6" fill="#ffb04d"/>
  <rect x="-64" y="-106" width="10" height="42" fill="#fff"/>`;

const RIDER = `
  <g fill="none" stroke-linecap="round" stroke-linejoin="round">
    <path d="M-14 -66 H9 L12 -32 H20" stroke="#2a1766" stroke-width="13"/>
    <path d="M-15 -70 L-7 -104" stroke="#ff5b73" stroke-width="25"/>
    <path d="M-5 -100 L6 -82 L19 -84" stroke="#ff7f92" stroke-width="9"/>
  </g>
  <circle cx="20" cy="-84" r="5" fill="#8d5433"/>
  <circle cx="0" cy="-130" r="13" fill="#8d5433"/>
  <path d="M-15 -128 A15.5 15.5 0 0 1 15 -134 L15 -131 H-2 L-5 -122 H-13Z" fill="#fff"/>`;

function drawWheel(x) {
  return `<g class="wheel">
    <circle cx="${x}" cy="-15" r="13" fill="#fff" stroke="#3a2488" stroke-width="6"/>
    <path d="M${x - 10} -15 h20 M${x} -25 v20" stroke="#3a2488" stroke-width="2.5"/>
  </g>`;
}

const SCOOTER = `
  ${WIND}
  <g class="bounce">${SCOOTER_BODY}${RIDER}</g>
  ${drawWheel(-36)}${drawWheel(38)}`;

function drawHouse(hasArrived) {
  const door = hasArrived ? '#ffe37a' : '#5a2dff';
  return `
  <rect x="306" y="136" width="84" height="84" fill="#ff9fc2"/>
  <path d="M296 140 L348 94 L400 140Z" fill="#150a33"/>
  <rect x="316" y="154" width="24" height="24" rx="3" fill="${hasArrived ? '#ffe37a' : '#fff'}"/>
  <path d="M328 154 v24 M316 166 h24" stroke="#ff9fc2" stroke-width="3"/>
  <rect x="352" y="162" width="28" height="58" rx="3" fill="${door}"/>
  <circle cx="358" cy="192" r="2.5" fill="#fff"/>`;
}

// Returns the drawing for a status: "new", "assigned", "picked_up", "delivered" or "cancelled".
export function drawStreet(status) {
  const hasScooter = status === 'assigned' || status === 'picked_up';
  const isDriving = status === 'picked_up';
  const parcelPlaces = { new: 'translate(114 199)', delivered: 'translate(326 199)' };
  const parcelPlace = parcelPlaces[status];

  const scooterClass = isDriving ? 'scooter is-driving' : 'scooter';
  const scooter = `<g class="${scooterClass}"><g transform="translate(0 234)">${SCOOTER}</g></g>`;

  const picture = document.createElementNS(SVG, 'svg');
  picture.setAttribute('viewBox', '0 0 400 260'); // The road is wider, so that it fills a big screen.
  picture.setAttribute('class', 'street');
  picture.setAttribute('aria-hidden', 'true');
  // Only our own drawing goes in here, never anything a person typed.
  picture.innerHTML = `
    ${CITY}${SHOP}${TREE}${drawHouse(status === 'delivered')}
    <rect x="-1500" y="220" width="3400" height="60" fill="#150a33"/>
    <path d="M-1500 241 H1900" stroke="#7d5aff" stroke-width="3" stroke-dasharray="22 16"/>
    ${parcelPlace ? `<g transform="${parcelPlace}">${PARCEL}</g>` : ''}
    ${hasScooter ? scooter : ''}`;
  picture.style.setProperty('--stop', `${isDriving ? STOP_ON_THE_WAY : STOP_AT_THE_SHOP}px`);
  return picture;
}
