import { defineHastPlugin, type HastPluginEntry, type PluginFactoryContext } from 'satteri';

const headings = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'];

/**
 * Fits an ADR into the heading outline of the Lab page.
 *
 * In the repository each ADR is a standalone document: its title is an h1 and its
 * sections are h2, which reads well on GitHub. On the Lab page the record sits
 * under the page title (h1), the "Architecture decisions" section (h2) and its own
 * title (h3, rendered from the front matter). The plugin therefore:
 * - drops the h1 and moves every other heading down two levels, so screen reader
 *   users get one consistent outline,
 * - prefixes heading anchors with the ADR number, because every record has a
 *   "Context" section and ids must stay unique on a page that shows several.
 *
 * Other Markdown files are left untouched.
 */
export function adrHeadings(): HastPluginEntry {
  return ({ fileURL }: PluginFactoryContext) => {
    const adrNumber = /\/docs\/adr\/[a-z]{2}\/(\d{4})-[^/]+\.md$/.exec(
      fileURL?.pathname ?? '',
    )?.[1];
    if (!adrNumber) return null;

    return defineHastPlugin({
      name: 'adr-headings',
      element: {
        filter: headings,
        visit(node, ctx) {
          const level = headings.indexOf(node.tagName) + 1;
          if (level === 1) {
            ctx.removeNode(node);
            return;
          }
          ctx.setField(node, 'tagName', `h${String(Math.min(level + 2, 6))}`);
          ctx.setProperty(node, 'id', `adr-${adrNumber}-${slug(ctx.textContent(node))}`);
        },
      },
    });
  };
}

/** "Rozważane alternatywy" → "rozważane-alternatywy", like Astro's own heading anchors. */
function slug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .replace(/\s+/g, '-');
}
