// What the brake looks for. Every rule has a pattern and a reason in plain words.

// Folders that a tool can make again, for example: ./app/node_modules
export const EASY_TO_REBUILD = new RegExp(
  '^["\']?(\\./|\\.\\\\)?([\\w.-]+[\\\\/])*'
  + '(node_modules|\\.next|dist|build|out|coverage|\\.cache|\\.turbo|tmp|temp)'
  + '["\']?[\\\\/]?$', 'i');

// One deleted file can be the whole business, for example: orders.db
export const PRECIOUS_FILE = /(\.(db|sqlite3?|mdb|sql|dump|bak|jks|keystore|p8|p12)|(^|[\\/])\.env[\w.]*)["']?$/i;

const WIPES_DATABASE = 'This can wipe the database.';
const LOSES_WORK = 'This throws away work that is not saved yet.';
const DELETES_SERVICE = 'This deletes something online. The company may not be able to bring it back.';
const CHANGES_LIVE_APP = 'This changes the live app that people use.';

export const DATABASE_DANGERS = [
  { why: 'This deletes a whole table or database.', pattern: /\bdrop\s+(table|database|schema)\b/i },
  { why: 'This empties a table.', pattern: /\btruncate\s+(table\s+)?["'\w.]+/i },
  {
    why: 'This deletes every row, because it does not say which ones.',
    pattern: /\bdelete\s+from\s+["'\w.]+(?![^;]*\bwhere\b)/i,
  },
  {
    why: 'This switches off the rules that keep people\'s data private.',
    pattern: /\bdisable\s+row\s+level\s+security\b/i,
  },
  {
    why: 'This changes every row, because it does not say which ones.',
    pattern: /\bupdate\s+["'\w.]+\s+set\b(?![^;]*\bwhere\b)/i,
  },
];

export const COMMAND_DANGERS = [
  {
    why: WIPES_DATABASE,
    pattern: /\bsupabase\s+db\s+reset\b|\bprisma\s+migrate\s+reset\b|--accept-data-loss|--force-reset/i,
  },
  { why: WIPES_DATABASE, pattern: /\bdropdb\b|dropDatabase\(|\bfirestore:delete\b/i },
  { why: WIPES_DATABASE, pattern: /\bdb:(drop|reset|wipe)\b|\bmigrate:fresh\b|\bpg:reset\b/i },
  { why: WIPES_DATABASE, pattern: /\bmanage\.py\s+flush\b|\bflush(all|db)\b/i },
  {
    why: WIPES_DATABASE,
    pattern: /\bdocker[\s-]compose\b.*\sdown\b.*\s(-v|--volumes)\b|\bdocker\s+volume\s+(rm|prune)\b/i,
  },
  {
    why: 'This can overwrite saved versions online.',
    pattern: /\bgit\s+push\b[^|&;]*(\s--force\b|\s--force-with-lease\b|\s-f\b|\s--delete\b|\s\+\w)/,
  },
  { why: LOSES_WORK, pattern: /\bgit\s+(reset\s+--hard|clean\s+-\w*f|stash\s+(drop|clear))/ },
  {
    why: LOSES_WORK,
    pattern: /\bgit\s+(checkout\s+(-f|--force)|switch\s+--discard-changes|branch\s+-D|filter-branch|update-ref\s+-d)/,
  },
  { why: LOSES_WORK, pattern: /\bgit\s+(checkout\s+(--\s+)?\.(\s|$)|restore\s+(--\S+\s+)*\.(\s|$))/ },
  { why: CHANGES_LIVE_APP, pattern: /\bvercel\b[^|&;]*--prod|\bnetlify\s+deploy\b[^|&;]*--prod/i },
  { why: CHANGES_LIVE_APP, pattern: /\bfirebase\s+deploy\b|\bwrangler\s+(pages\s+)?deploy\b/i },
  { why: CHANGES_LIVE_APP, pattern: /\b(fly|flyctl)\s+deploy\b|\brailway\s+up\b|\bgcloud\s+(run|app)\s+deploy\b/i },
  {
    why: CHANGES_LIVE_APP,
    pattern: /\beas(-cli)?\s+(submit|update)\b|--auto-submit\b|\bexpo\s+publish\b|\bnpm\s+publish\b/i,
  },
  { why: CHANGES_LIVE_APP, pattern: /\bsupabase\s+db\s+push\b|\bprisma\s+migrate\s+deploy\b/i },
  {
    why: DELETES_SERVICE,
    pattern: /\bgh\s+repo\s+delete\b|\bvercel\s+(remove|rm)\b|\bsupabase\s+projects\s+delete\b/i,
  },
  { why: DELETES_SERVICE, pattern: /\baws\s+s3\s+(rb|rm\b.*--recursive)|\bgsutil\b.*\srm\s+-r/i },
  { why: 'This moves real money.', pattern: /\bstripe\s+(refunds|payouts|transfers)\s+create\b/i },
  {
    why: 'This makes the code visible to everyone.',
    pattern: /\bgh\s+repo\s+(create|edit)\b[^|&;]*(--public|visibility[ =]public)/i,
  },
  {
    why: 'This saves your secret settings file in Git.',
    pattern: /\bgit\s+add\b[^|&;]*\.env(?!\.(example|sample|template))\b/,
  },
];
