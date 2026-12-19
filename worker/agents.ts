/**
 * AI agent log (ADR-0007, CLAUDE.md section 7): daily counts of requests from
 * known AI agents and search engine crawlers, per page.
 *
 * The user agent is read in memory only to answer one question: is this a
 * known bot? For every other request, which means every person, nothing is
 * written. For a bot, D1 receives only the day, the bot family and the path
 * without its query string. No IP address, no raw user agent, no timestamp
 * finer than a day.
 *
 * Bots announce themselves in the user agent and can lie about it. The log
 * counts what a client claims to be; ADR-0007 explains why that is enough here.
 */
import { takeFromBudget } from './budget.ts';
import { monthsAgo } from './consent.ts';
import type { D1Database } from './d1.ts';

export type AgentCategory = 'ai-crawler' | 'ai-search' | 'ai-assistant' | 'search-engine';

export interface AgentFamily {
  /** The product token the bot sends in its user agent, matched case-insensitively. */
  token: string;
  operator: string;
  /**
   * ai-crawler collects training data, ai-search builds an AI search index,
   * ai-assistant fetches a page because a person asked an assistant to,
   * search-engine is a classic search crawler, kept for comparison.
   */
  category: AgentCategory;
}

/**
 * Based on Cloudflare's AI Crawl Control bot reference (checked 2026-12-18).
 * Order matters only where one token contains another; none do today, and a
 * unit test keeps it that way.
 */
export const agentFamilies: readonly AgentFamily[] = [
  { token: 'GPTBot', operator: 'OpenAI', category: 'ai-crawler' },
  { token: 'OAI-SearchBot', operator: 'OpenAI', category: 'ai-search' },
  { token: 'ChatGPT-User', operator: 'OpenAI', category: 'ai-assistant' },
  { token: 'ClaudeBot', operator: 'Anthropic', category: 'ai-crawler' },
  { token: 'Claude-SearchBot', operator: 'Anthropic', category: 'ai-search' },
  { token: 'Claude-User', operator: 'Anthropic', category: 'ai-assistant' },
  { token: 'PerplexityBot', operator: 'Perplexity', category: 'ai-search' },
  { token: 'Perplexity-User', operator: 'Perplexity', category: 'ai-assistant' },
  { token: 'Google-CloudVertexBot', operator: 'Google', category: 'ai-crawler' },
  { token: 'Googlebot', operator: 'Google', category: 'search-engine' },
  { token: 'bingbot', operator: 'Microsoft', category: 'search-engine' },
  { token: 'Applebot', operator: 'Apple', category: 'ai-search' },
  { token: 'Amazonbot', operator: 'Amazon', category: 'ai-crawler' },
  { token: 'meta-externalagent', operator: 'Meta', category: 'ai-crawler' },
  { token: 'meta-externalfetcher', operator: 'Meta', category: 'ai-assistant' },
  { token: 'FacebookBot', operator: 'Meta', category: 'ai-crawler' },
  { token: 'Bytespider', operator: 'ByteDance', category: 'ai-crawler' },
  { token: 'CCBot', operator: 'Common Crawl', category: 'ai-crawler' },
  { token: 'DuckAssistBot', operator: 'DuckDuckGo', category: 'ai-assistant' },
  { token: 'MistralAI-User', operator: 'Mistral', category: 'ai-assistant' },
];

/** Rows older than this are deleted by the daily cron job. */
export const AGENT_LOG_RETENTION_MONTHS = 25;

/** Paths longer than this are not a page of this site. */
const MAX_PATH_LENGTH = 120;

/**
 * Every path that did not return a page is counted under this one value, so
 * a bot probing thousands of made-up URLs adds one row a day, not thousands.
 */
export const OTHER_PATH = '(not found)';

const matchers = agentFamilies.map((family) => ({
  family,
  pattern: new RegExp(`(^|[^a-z0-9-])${family.token}([^a-z0-9-]|$)`, 'i'),
}));

/** The bot family a user agent claims, or undefined for everything else. */
export function classifyUserAgent(userAgent: string | null): AgentFamily | undefined {
  if (!userAgent) return undefined;
  return matchers.find(({ pattern }) => pattern.test(userAgent))?.family;
}

/** The path as it is stored: no query string, no fragment, and only for real pages. */
export function loggedPath(url: URL, status: number): string {
  const ok = status >= 200 && status < 400;
  if (!ok || url.pathname.length > MAX_PATH_LENGTH) return OTHER_PATH;
  return url.pathname;
}

/**
 * One upsert per request: the row for (day, agent, path) counts its hits,
 * within the daily write budget (worker/budget.ts). Anyone can claim to be a
 * bot, so a flood of fake bot requests stops at the budget.
 */
export async function recordAgentVisit(
  db: D1Database,
  family: AgentFamily,
  path: string,
  now: Date = new Date(),
): Promise<void> {
  if (!(await takeFromBudget(db, 'agent_visits', now))) return;
  const day = now.toISOString().slice(0, 10);
  await db
    .prepare(
      `INSERT INTO agent_visits (day, agent, path, hits) VALUES (?, ?, ?, 1)
       ON CONFLICT (day, agent, path) DO UPDATE SET hits = hits + 1`,
    )
    .bind(day, family.token, path)
    .run();
}

export async function deleteExpiredAgentVisits(
  db: D1Database,
  now: Date = new Date(),
): Promise<void> {
  const cutoff = monthsAgo(now, AGENT_LOG_RETENTION_MONTHS).toISOString().slice(0, 10);
  await db.prepare('DELETE FROM agent_visits WHERE day < ?').bind(cutoff).run();
}
