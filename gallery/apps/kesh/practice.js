// Practice settings for trying the app. No real message is sent.
import { nextDays } from './app.js';

// The screen shows these as a phone notification. A live app sends an SMS here,
// and never shows or logs the code anywhere else.
export function sendMessage(phone, text) {
  const isInBrowser = typeof document !== 'undefined';
  if (isInBrowser) document.dispatchEvent(new CustomEvent('practice-message', { detail: text }));
  else console.log(`Practice SMS to ${phone}: ${text}`);
}

function busy(daysAhead, start, minutes) {
  const day = nextDays(Date.now())[daysAhead];
  return { id: `busy-${daysAhead}-${start}`, phone: 'someone else', day, start, minutes, service: 'Haircut' };
}

export const options = {
  sendMessage,
  busyTimes: [
    busy(0, 660, 30), busy(0, 780, 90), busy(0, 1020, 60),
    busy(1, 600, 60), busy(1, 720, 30), busy(1, 840, 90), busy(1, 1050, 30),
    busy(2, 690, 60), busy(2, 900, 30),
    busy(3, 600, 90), busy(3, 780, 60), busy(3, 960, 90),
    busy(4, 720, 60), busy(5, 630, 30), busy(5, 870, 60),
  ],
};
