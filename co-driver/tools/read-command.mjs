// Takes a command apart, so that the brake looks at what it does and not at words it only mentions.

const ONLY_TALKS = /^(git\s+commit|echo|printf|grep|rg)\b/i;
const ONLY_SHOWS_TEXT = /^(head|tail|wc|sort|uniq|less|more|cat|cut|grep|rg|clip|tee)\b/i;
// bash -c "...", powershell -Command "...", cmd /c ...
const RUNS_ANOTHER_COMMAND = new RegExp(
  '^(?:bash|sh|zsh|powershell|pwsh|cmd)(?:\\.exe)?\\s+(?:\\S+\\s+)*?'
  + '(?:-l?c|-command|/c)\\s+(.+)$', 'is');

// Gives every command that really runs. "cd app && bash -c 'rm -rf src'" gives "cd app" and "rm -rf src".
export function findCommands(text) {
  const parts = splitOutsideQuotes(text);
  const commands = [];
  parts.forEach((part, index) => {
    const command = cleanStart(part.text);
    const inner = command.match(RUNS_ANOTHER_COMMAND);
    if (inner) commands.push(...findCommands(withoutQuotes(inner[1])));
    else if (!onlyTalks(command, part.isPiped, parts[index + 1])) commands.push(command);
  });
  return commands.filter(Boolean);
}

// git commit -m "drop table view" is harmless. echo "drop table x" | psql is not.
function onlyTalks(command, isPiped, next) {
  if (!ONLY_TALKS.test(command)) return false;
  return !isPiped || ONLY_SHOWS_TEXT.test(cleanStart(next?.text ?? ''));
}

// "sudo /bin/rm x" and "(rm x)" are both "rm x".
function cleanStart(text) {
  return text.trim()
    .replace(/^[({\s]+/, '')
    .replace(/^(?:sudo|time|nohup|xargs|npx(?:\s+(?:-y|--yes))?|pnpm\s+dlx|bunx)\s+/i, '')
    .replace(/^(?:\/[\w.-]+)+\/(?=\w)/, '');
}

function withoutQuotes(text) {
  const match = text.trim().match(/^(["'])([\s\S]*)\1/);
  return match ? match[2] : text;
}

function splitOutsideQuotes(text) {
  const parts = [];
  let current = '';
  let openQuote = null;
  for (let index = 0; index < text.length; index++) {
    const letter = text[index];
    if (openQuote) {
      if (letter === openQuote) openQuote = null;
    } else if (letter === '"' || letter === '\'') {
      openQuote = letter;
    } else if ('|&;\n'.includes(letter)) {
      const isDouble = text[index + 1] === letter;
      parts.push({ text: current, isPiped: letter === '|' && !isDouble });
      current = '';
      if (isDouble) index += 1;
      continue;
    }
    current += letter;
  }
  parts.push({ text: current, isPiped: false });
  return parts;
}
