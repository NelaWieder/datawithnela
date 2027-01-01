import {
  defineHastPlugin,
  type HastNode,
  type HastPluginEntry,
  type HastVisitorContext,
  type PluginFactoryContext,
} from 'satteri';

const headings = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'];

/**
 * Fits Markdown documents from docs/ into the heading outline of the Lab page.
 *
 * In the repository each document stands alone: its title is an h1 and its
 * sections are h2, which reads well on GitHub. On the Lab page the h1 is dropped
 * and the other headings move down:
 * - an ADR sits under the page title (h1), the "Architecture decisions" section
 *   (h2) and its own title (h3, rendered from the front matter), so its headings
 *   move down two levels;
 * - a Lab article (docs/lab/) is a page section of its own, titled from the front
 *   matter as an h2, so its headings move down one level;
 * - the story that opens a topic page (docs/lab/*-story.md) gives the page its
 *   title, so its sections stay h2.
 * Heading anchors get a prefix (the ADR number or the article name), because ids
 * must stay unique on a page that shows several documents with the same headings.
 * Table cells repeat their column heading, because on a phone a table turns into
 * a list of cards (src/styles/lab.css).
 *
 * Other Markdown files are left untouched.
 */
export function labHeadings(): HastPluginEntry {
  return ({ fileURL }: PluginFactoryContext) => {
    const placement = placementOf(fileURL?.pathname ?? '');
    if (!placement) return null;

    return defineHastPlugin({
      name: 'lab-headings',
      element: {
        filter: [...headings, 'table'],
        visit(node, ctx) {
          if (node.tagName === 'table') {
            labelTable(node, ctx);
            return;
          }
          const level = headings.indexOf(node.tagName) + 1;
          if (level === 1) {
            ctx.removeNode(node);
            return;
          }
          ctx.setField(node, 'tagName', `h${String(Math.min(level + placement.shift, 6))}`);
          ctx.setProperty(node, 'id', `${placement.prefix}-${slug(ctx.textContent(node))}`);
        },
      },
    });
  };
}

type Element = Extract<HastNode, { type: 'element' }>;

function childElements(node: Readonly<Element>): Element[] {
  return node.children.filter((child): child is Element => child.type === 'element');
}

/**
 * Copies each column heading to its cells as data-label. The explicit roles keep
 * the table a table for screen readers when the phone layout changes its display.
 */
function labelTable(table: Readonly<Element>, ctx: HastVisitorContext): void {
  ctx.setProperty(table, 'role', 'table');
  let labels: string[] = [];
  for (const group of childElements(table)) {
    ctx.setProperty(group, 'role', 'rowgroup');
    for (const row of childElements(group)) {
      ctx.setProperty(row, 'role', 'row');
      const cells = childElements(row);
      if (group.tagName === 'thead') labels = cells.map((cell) => ctx.textContent(cell));
      cells.forEach((cell, column) => {
        ctx.setProperty(cell, 'role', cell.tagName === 'th' ? 'columnheader' : 'cell');
        if (cell.tagName === 'td') ctx.setProperty(cell, 'data-label', labels[column] ?? '');
      });
    }
  }
}

function placementOf(path: string): { prefix: string; shift: number } | null {
  const adrNumber = /\/docs\/adr\/[a-z]{2}\/(\d{4})-[^/]+\.md$/.exec(path)?.[1];
  if (adrNumber) return { prefix: `adr-${adrNumber}`, shift: 2 };
  const article = /\/docs\/lab\/[a-z]{2}\/([a-z-]+)\.md$/.exec(path)?.[1];
  if (article) return { prefix: article, shift: article.endsWith('-story') ? 0 : 1 };
  return null;
}

/** "Rozważane alternatywy" → "rozważane-alternatywy", like Astro's own heading anchors. */
function slug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .replace(/\s+/g, '-');
}
