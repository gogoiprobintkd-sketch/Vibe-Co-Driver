// The list of dangerous mistakes that can be seen in a single line of code.
// Each rule has patterns to look for, and says in plain words why it matters.

import { DATABASE_ADDRESS, SECRET_KEY } from './secret-patterns.mjs';

// A database command inside quotes, for example: "select * from orders
const DATABASE_COMMAND = '\\s*(select\\b.+\\bfrom|insert\\s+into|update\\s+\\S+\\s+set|delete\\s+from)\\b[^;]*?';
// Text from outside being added to it, for example: ${id}   or   " + id   or   " % id
const TEXT_ADDED = '(\\$\\{|["\']\\s*\\+\\s*\\w|["\']\\s*%\\s*\\w)';

export const DANGER_RULES = [
  {
    id: 'secret-in-code', level: 'red',
    why: 'A secret key is written in the code. Make a new key and cancel this one.',
    patterns: [SECRET_KEY],
  },
  {
    id: 'secret-in-code', level: 'red',
    why: 'The password of the database is written in the code. Change it and move it to the secret settings.',
    patterns: [DATABASE_ADDRESS],
    notWhen: /localhost|127\.0\.0\.1|example|user:pass/i,
  },
  {
    id: 'google-key', level: 'yellow',
    why: 'A Google key. Fine for Firebase in a web page. For Gemini or Maps, keep it on the server or limit it.',
    patterns: [/\bAIza[\w-]{30,}/],
  },
  {
    id: 'ai-key-in-browser', level: 'red',
    why: 'Everyone can take this AI key from the page and use it at your cost. Call the AI from your server.',
    patterns: [/dangerouslyAllowBrowser:\s*true/, /anthropic-dangerous-direct-(?=browser)/],
  },
  {
    id: 'guessable-login-key', level: 'red',
    why: 'Logins are signed with a word from the code. Anyone who knows it can sign in as anybody.',
    patterns: [/\bjwt\.(sign|verify)\([^)]*,\s*["'][^"']+["']/, /new TextEncoder\(\)\.encode\(\s*["'][^"']+["']/],
  },
  {
    id: 'runs-text-as-code', level: 'red',
    why: 'This runs text as code. If a user can change that text, they control your server.',
    patterns: [/(?<![.\w])eval\(\s*[^)\s]/, /new Function\(\s*[^)\s]/],
  },
  {
    id: 'secret-in-code', level: 'red',
    why: 'This looks like a password or secret key in the code.',
    patterns: [
      // A scrambled password (passwordHash) is the right way to save one, so it is not reported.
      /(secret|password|passwd)(?!_?(hash|salt))\w*["']?\s*[:=]\s*["'][^"'\s$<{]{12,}["']/i,
      /(service_role|private_key|auth_token)\w*["']?\s*[:=]\s*["'][^"'\s$<{]{12,}["']/i,
    ],
    notWhen: /practice|example|placeholder/i, // Not a real secret.
  },
  {
    id: 'public-secret', level: 'red',
    why: 'This name makes a secret visible to everyone in the browser.',
    patterns: [/\b(NEXT_PUBLIC|VITE|EXPO_PUBLIC|REACT_APP)_\w*(SECRET|SERVICE_ROLE|PRIVATE|PASSWORD)\w*/],
  },
  {
    id: 'open-db-rule', level: 'red',
    why: 'This database rule lets everyone in. Fine for a public menu, dangerous for private data.',
    patterns: [/\b(using|with check)\s*\(\s*true\s*\)/i, /allow\s+[\w, ]+:\s*if\s+true/i],
  },
  {
    id: 'sql-joined-text', level: 'red',
    why: 'User text may be joined into a database command.',
    patterns: [
      new RegExp('["\'`]' + DATABASE_COMMAND + TEXT_ADDED, 'i'),
      new RegExp('\\bf["\']{1,3}' + DATABASE_COMMAND + '\\{', 'i'), // Python: f"select ... {name}"
    ],
  },
  {
    id: 'weak-code', level: 'red',
    why: 'This code can be guessed. Use a secure random function.',
    patterns: [/(otp|code|token|pin)\w*\s*=.*(Math\.random|random\.randint)/i],
  },
  {
    id: 'code-leaked', level: 'red',
    why: 'The OTP may be shown in an answer or a log.',
    patterns: [/(res\.(json|send)|Response\.json|console\.log|print)\s*\(.*([{,(+]\s*|\$\{)otp\s*[,})]/i],
  },
  {
    id: 'weak-password-hash', level: 'red',
    why: 'Too weak for passwords. Use bcrypt, scrypt or Argon2.',
    patterns: [/createHash\(\s*["'](md5|sha1)["']/i, /hashlib\.(md5|sha1)\(/i],
    notWhen: /gravatar|avatar|etag|checksum|cache/i, // These uses do not protect a password.
  },
  {
    id: 'price-from-browser', level: 'red',
    why: 'The price seems to come from the browser. The server must work it out.',
    patterns: [
      /\b(req(uest)?\.body|body|formData)\.(price|amount|total)\b/i,
      // const { price, itemId } = await request.json()
      /\{[^}]*\b(price|amount|total)\b[^}]*\}\s*=\s*(await\s+)?\w+\.(body|json\(\))/i,
    ],
  },
  {
    id: 'card-details', level: 'red',
    why: 'Card details must stay on the payment company\'s own page.',
    patterns: [/\b(card_?number|cvv|cvc)\b["']?\s*(:|=|text|varchar|int)/i],
  },
  {
    id: 'debug-on', level: 'red',
    why: 'Debug mode can let strangers see or run code on a live server.',
    patterns: [/\brun\(.*debug\s*=\s*True/, /^\s*DEBUG\s*=\s*True/],
  },
  {
    id: 'zoom-blocked', level: 'yellow',
    why: 'People who need larger text cannot zoom.',
    patterns: [/user-scalable\s*=\s*(no|0)/i, /maximum-scale\s*=\s*1(\.0)?\b/i, /userScalable:\s*false/i],
  },
  {
    id: 'picture-without-text', level: 'yellow',
    why: 'Add a short description (alt) for people who cannot see the picture.',
    patterns: [/<img\b(?![^>]*\balt\b)[^>]*>/i],
  },
  {
    id: 'leftover', level: 'yellow',
    why: 'Something from testing was left behind.',
    patterns: [/lorem ipsum/i],
  },
  {
    id: 'leftover', level: 'yellow',
    why: 'Something from testing was left behind.',
    patterns: [/["'`]https?:\/\/(localhost|127\.0\.0\.1)/i],
    notWhen: /env|\?\?|\|\|/i, // A local address is fine as the second choice after a real one.
  },
  {
    id: 'raw-html', level: 'yellow',
    why: 'If a user typed this text, they could run code in other people\'s browsers.',
    patterns: [
      /dangerouslySetInnerHTML/,
      /\.innerHTML\s*=(?!\s*["'`][^$+]*["'`]\s*;?\s*$)/, // Plain fixed text is fine.
      /v-html=/,
      /\{@html/,
      /\{\{[^}]*\|\s*safe\b/,
    ],
  },
  {
    id: 'token-in-localstorage', level: 'yellow',
    why: 'A login token here can be stolen by bad scripts. Prefer secure cookies.',
    patterns: [/localStorage\.setItem\(\s*["'`][^"'`]*(token|jwt|session)/i],
  },
  {
    id: 'token-in-plain-storage', level: 'yellow',
    why: 'Keep login tokens in the phone\'s secure storage.',
    patterns: [/(AsyncStorage\.setItem|SharedPreferences|prefs\.setString|UserDefaults)\b.*(token|jwt|session)/i],
  },
  {
    id: 'unprotected-traffic', level: 'yellow',
    why: 'The app may send data without protection. Use https only.',
    patterns: [/usesCleartextTraffic\s*=\s*"true"/, /"usesCleartextTraffic"\s*:\s*true/, /NSAllowsArbitraryLoads/],
  },
  {
    id: 'open-cors', level: 'yellow',
    why: 'Any website can call this. Limit it to your own address.',
    patterns: [/Access-Control-Allow-Origin["']?\s*[,:]\s*["']\*/i, /\bcors\(\s*\)/i],
  },
];

export function lineBreaksRule(line, rule) {
  if (rule.notWhen?.test(line)) return false;
  return rule.patterns.some(pattern => pattern.test(line));
}
