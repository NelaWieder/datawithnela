import { defineHastPlugin, type HastPluginEntry, type PluginFactoryContext } from 'satteri';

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
 *   matter as an h2, so its headings move down one level.
 * Heading anchors get a prefix (the ADR number or the article name), because ids
 * must stay unique on a page that shows several documents with the same headings.
 * Tables become keyboard-focusable, because on a narrow screen they scroll.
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
            // Wide tables scroll sideways on a phone (global.css); a scrollable
            // region must be reachable with the keyboard (WCAG 2.1.1).
            ctx.setProperty(node, 'tabIndex', 0);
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

function placementOf(path: string): { prefix: string; shift: number } | null {
  const adrNumber = /\/docs\/adr\/[a-z]{2}\/(\d{4})-[^/]+\.md$/.exec(path)?.[1];
  if (adrNumber) return { prefix: `adr-${adrNumber}`, shift: 2 };
  const article = /\/docs\/lab\/[a-z]{2}\/([a-z-]+)\.md$/.exec(path)?.[1];
  if (article) return { prefix: article, shift: 1 };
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
