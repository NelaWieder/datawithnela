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
    return { id: match[1], title: match[2], html: labelCells(part.slice(match[0].length)) };
  });
  return { intro, chapters };
}

/**
 * Repeats each column heading on its cells. On a phone the table turns into a
 * list of cards (global.css), where the heading row is no longer in sight. The
 * explicit roles keep it a table for screen readers after that change of layout.
 */
export function labelCells(html: string): string {
  return html.replace(/<table[\s\S]*?<\/table>/g, (table) => {
    const labels = [...table.matchAll(/<th[^>]*>([\s\S]*?)<\/th>/g)].map((match) =>
      (match[1] ?? '').replace(/<[^>]+>/g, '').replaceAll('"', '&quot;'),
    );
    return table
      .replace(/<table/, '<table role="table"')
      .replace(/<(thead|tbody)/g, '<$1 role="rowgroup"')
      .replace(/<th(?=[\s>])/g, '<th role="columnheader"')
      .replace(/<tr[\s\S]*?<\/tr>/g, (row) => {
        let column = 0;
        return row
          .replace(/<tr/, '<tr role="row"')
          .replace(/<td/g, () => `<td role="cell" data-label="${labels[column++] ?? ''}"`);
      });
  });
}
