/**
 * Polish typography: a one-letter word (a, i, o, u, w, z) must not end a line.
 * A no-break space after it keeps it with the next word. CSS has no rule for
 * this, and typing the character into every text would be easy to forget, so
 * the finished HTML is corrected in one place (src/middleware.ts).
 */
const NO_BREAK_SPACE = '\u00a0';

/** Parts of the page to leave alone: comments, scripts, styles, code and the tags themselves. */
const markup =
  /<!--[\s\S]*?-->|<(script|style|code|pre|textarea)\b[\s\S]*?<\/\1>|<(?:"[^"]*"|'[^']*'|[^'">])*>/gi;

/** A one-letter word at the start of the text or after a space, bracket, quote or dash. */
const oneLetterWord = /(?<=^|[\s([„"–-])([aiouwz])[ \t\r\n]+/gi;

export function bindOneLetterWords(text: string): string {
  return text.replace(oneLetterWord, `$1${NO_BREAK_SPACE}`);
}

/** Corrects the visible text of a Polish page. The head and every attribute stay as they are. */
export function correctPolishPage(html: string): string {
  const bodyStart = html.indexOf('<body');
  if (bodyStart === -1 || !/<html[^>]*\slang="pl"/.test(html)) return html;
  const body = html.slice(bodyStart);
  let result = html.slice(0, bodyStart);
  let position = 0;
  for (const match of body.matchAll(markup)) {
    result += bindOneLetterWords(body.slice(position, match.index)) + match[0];
    position = match.index + match[0].length;
  }
  return result + bindOneLetterWords(body.slice(position));
}
