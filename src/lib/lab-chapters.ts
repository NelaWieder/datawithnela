/** One part of a Lab article: the text under a single h3, ready to show on its own. */
export interface Chapter {
  id: string;
  title: string;
  html: string;
}

/** How a panel fills its width on a computer (src/styles/lab.css). */
export type ChapterLayout = 'points' | 'split' | 'columns';

/**
 * Prepares a chapter for a wide panel. An item that opens with a bold label
 * becomes a row: the label on the left, its description on the right. Text
 * followed by a list stands beside that list; any other text runs in two columns.
 */
export function layOutChapter(html: string): { layout: ChapterLayout; html: string } {
  const points = html.replace(
    /<(li|p)>\s*<strong>([^<]+?)\.?<\/strong>\s*([^\s<][\s\S]*?|<(?!\/\1>)[\s\S]*?)<\/\1>/g,
    '<$1 class="lab-point"><strong>$2</strong> <span>$3</span></$1>',
  );
  if (points !== html || html.includes('<table')) return { layout: 'points', html: points };
  const list = /^\s*(<p>[\s\S]*?)(<(ol|ul)>[\s\S]*<\/\3>)\s*$/.exec(html);
  if (list?.[1] && list[2]) return { layout: 'split', html: `<div>${list[1]}</div>${list[2]}` };
  return { layout: 'columns', html };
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

/** The story that opens a topic page, split for its layout. */
export interface StoryParts {
  /** The first section: one table that shows the point of the topic at a glance. */
  opening: { heading: string; html: string };
  /** The sections after it, each with its heading. */
  html: string;
  /** Their headings, for the card on the start page. */
  headings: string[];
}

/** Splits a rendered story into its opening table and the longer sections after it. */
export function splitStory(html: string): StoryParts {
  const [first, ...rest] = html.split(/(?=<h2[\s>])/).filter((part) => part.startsWith('<h2'));
  const match = /^<h2[^>]*>([\s\S]*?)<\/h2>/.exec(first ?? '');
  if (!first?.includes('<table') || !match?.[1] || rest.length === 0) {
    throw new Error('A Lab story opens with a section that has a table, and longer ones follow.');
  }
  return {
    opening: { heading: match[1], html: first.slice(match[0].length) },
    html: rest.join(''),
    headings: rest.map((part) => /^<h2[^>]*>([\s\S]*?)<\/h2>/.exec(part)?.[1] ?? ''),
  };
}
