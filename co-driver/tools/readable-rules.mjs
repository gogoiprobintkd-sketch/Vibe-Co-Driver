// Finds code that is hard for a person to read: short names, crowded lines, very long functions.
// It gives one note per file and kind, so that a messy file does not fill the whole screen.

const LONGEST_LINE = 120;
const LONGEST_FUNCTION = 50;
const LONGEST_SCREEN = 120; // A screen is mostly a list of what is on it, so it may be longer.
const LONGEST_FILE = 300;
const SMALL_FILE = 20; // A file this small explains itself.
const SHORT_NAMES_WE_ACCEPT = new Set(['id', 'x', 'y', 'db', 'ui', 'ok', 'to', 'by', 'on', 'up', 'fs', 'os', '_']);

const READY_MADE_PARTS = /(^|\/)components\/ui\//; // Copied in by shadcn/ui and similar tools.
const LONG_VALUES = /\b(className|class|d|points)=("[^"]*"|\{`[^`]*`\})/g; // Style names and drawings.
const CODE_FILE = /\.(m?[jt]sx?|cjs|py|php|dart|kt|java|swift|go|rb)$/i;

// The places where a new name is made. The name is the last group of each pattern.
const NEW_NAME = [
  /\b(?:const|let|var|function|def)\s+([\w$]+)/g, // const total
  /(?:^|[\s(,=])([\w$]+)\s*=>/g, //                   order => ...
  /\bfor\s+([\w$]+)\s+in\b/g, //                    for order in orders
];
const NAMES_IN_BRACKETS = /(?:\bfunction\s*[\w$]*|\bdef\s+\w+)?\(([\w$\s,]+)\)\s*(?:=>|\{|:)/g; // (order, menu) =>
const NOT_A_FUNCTION = /\b(if|for|while|switch|catch|return)\s*\(/;

export function isCodeFile(name) {
  if (READY_MADE_PARTS.test(name)) return false;
  return CODE_FILE.test(name) && !/\.(min|config)\.\w+$/.test(name);
}

export function findHardToRead(text) {
  const lines = text.split(/\r?\n/);
  const notes = [
    noteAbout('short-names', lines, hasShortName, 'names are too short to understand. Use full words'),
    noteAbout('crowded-line', lines, isCrowded, 'lines do too much at once. Write one step per line'),
    noteAbout('puzzle', lines, hasQuestionInQuestion, 'lines hide a choice inside a choice. Use if and else'),
    noteAboutLongFunction(lines),
    noteAboutLongFile(lines),
    noteAboutMissingIntroduction(lines),
  ];
  return notes.filter(Boolean);
}

function noteAbout(id, lines, isBad, message) {
  const badLines = [];
  lines.forEach((line, index) => {
    if (isComment(line)) return;
    if (isBad(withoutQuotedText(line), line)) badLines.push(index + 1);
  });
  if (badLines.length === 0) return null;
  return { id, line: badLines[0], why: `Hard to read: ${badLines.length} ${message}.` };
}

function hasShortName(line) {
  const names = [];
  for (const pattern of NEW_NAME) {
    for (const match of line.matchAll(pattern)) names.push(match[1]);
  }
  if (!NOT_A_FUNCTION.test(line)) {
    for (const match of line.matchAll(NAMES_IN_BRACKETS)) names.push(...match[1].split(/\s*,\s*/));
  }
  return names.some(name => name.length > 0 && name.length <= 2 && !SHORT_NAMES_WE_ACCEPT.has(name));
}

function isCrowded(line, fullLine) {
  if (fullLine.replace(LONG_VALUES, '').length > LONGEST_LINE) return true;
  const insideForLoop = /\bfor\s*\(/.test(line);
  const commands = line.split(';').filter(command => /\w/.test(command)).length;
  return commands > 1 && !insideForLoop;
}

// Example: a ? b : c ? d : e
function hasQuestionInQuestion(line) {
  const questions = line.replace(/\?\.|\?\?=?|\?:/g, '').match(/\?[^?]*:/g) ?? [];
  return questions.length > 1;
}

function noteAboutLongFunction(lines) {
  for (let start = 0; start < lines.length; start++) {
    if (!startsFunction(lines[start])) continue;
    const length = ownLength(lines, start);
    const isScreen = lines.slice(start, start + length).some(line => /^\s*<[A-Za-z>]/.test(line));
    if (length > (isScreen ? LONGEST_SCREEN : LONGEST_FUNCTION)) {
      const why = `Hard to read: this function has ${length} lines. Split it into smaller jobs.`;
      return { id: 'long-function', line: start + 1, why };
    }
  }
  return null;
}

function startsFunction(line) {
  if (/^\s*(async\s+)?def\s+\w+/.test(line)) return true;
  return /\{\s*$/.test(line) && /(\bfunction\b|=>\s*\{)/.test(line);
}

// A function that only holds smaller named functions is easy to read, so those lines do not count.
function ownLength(lines, start) {
  const end = start + functionLength(lines, start);
  let length = end - start;
  let index = start + 1;
  while (index < end) {
    const inner = isNamedFunction(lines[index]) ? functionLength(lines, index) : 0;
    length -= inner;
    index += Math.max(inner, 1);
  }
  return length;
}

function isNamedFunction(line) {
  return /^\s*(export\s+)?(async\s+)?(function|def)\s+\w+/.test(line);
}

// The function ends at the first later line that is not further to the right than its first line.
function functionLength(lines, start) {
  const depth = indentOf(lines[start]);
  for (let index = start + 1; index < lines.length; index++) {
    const line = lines[index];
    if (line.trim() !== '' && indentOf(line) <= depth) return index - start + 1;
  }
  return lines.length - start;
}

function noteAboutLongFile(lines) {
  if (lines.length <= LONGEST_FILE) return null;
  return { id: 'long-file', line: 0, why: `Hard to read: this file has ${lines.length} lines. Split it by job.` };
}

function noteAboutMissingIntroduction(lines) {
  if (lines.length <= SMALL_FILE) return null;
  if (lines.slice(0, 5).some(line => isComment(line) && !line.startsWith('#!'))) return null;
  return { id: 'no-introduction', line: 1, why: 'Hard to read: the file does not start by saying what it is for.' };
}

function indentOf(line) {
  return line.length - line.trimStart().length;
}

function isComment(line) {
  return /^\s*(\/\/|\/\*|\*|#|<!--|"""|''')/.test(line);
}

// Words inside quotes and search patterns are not commands, so they are not checked as code.
function withoutQuotedText(line) {
  return line
    .replace(/(^\s*|[(,:=[|]\s*)\/(\\.|[^/\\])+\/[a-z]*/g, '$1""')
    .replace(/"(\\.|[^"\\])*"|'(\\.|[^'\\])*'|`(\\.|[^`\\])*`/g, '""')
    .replace(/\s\/\/.*$/, '')
    .replace(/&\w+;/g, '');
}
