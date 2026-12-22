/** One part of a Lab article: the text under a single h3, ready to show on its own. */
export interface Chapter {
  id: string;
  title: string;
  html: string;
}

/**
 * Splits a rendered Lab article (docs/lab/) into its opening text and chapters,
 * so the page can lay the chapters out as separate panels while the Markdown
 * file stays one continuous document on GitHub.
 */
export function splitChapters(html: string): { intro: string; chapters: Chapter[] } {
  const [intro = '', ...rest] = html.split(/(?=<h3[\s>])/);
  const chapters = rest.map((part) => {
    const match = /^<h3[^>]*\sid="([^"]+)"[^>]*>([\s\S]*?)<\/h3>/.exec(part);
    if (!match?.[1] || !match[2]) throw new Error('A Lab chapter heading has no id or text.');
    return { id: match[1], title: match[2], html: part.slice(match[0].length) };
  });
  return { intro, chapters };
}
