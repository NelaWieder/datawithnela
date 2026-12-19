/**
 * Request checks shared by the /api/* endpoints. Each endpoint runs them in
 * the same order, from cheapest to most specific: method, Origin, content
 * type, size, JSON. The first failed check answers with its status code.
 */

export function reply(status: number, headers: Record<string, string> = {}): Response {
  return new Response(null, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
}

function isAllowedOrigin(origin: string | null, allowed: string): boolean {
  if (!origin) return false;
  return allowed
    .split(',')
    .map((value) => value.trim())
    .includes(origin);
}

/**
 * Returns the parsed JSON body of a POST from an allowed origin, or the
 * response to send instead. `allowedOrigins` is a comma-separated list.
 */
export async function readJsonPost(
  request: Request,
  allowedOrigins: string,
  maxBytes: number,
): Promise<{ json: unknown } | { response: Response }> {
  if (request.method !== 'POST') return { response: reply(405, { Allow: 'POST' }) };

  // Browsers always send Origin on a cross-site or same-site POST from a script.
  // This stops other websites from writing through a visitor's browser; scripts
  // outside a browser are limited by the WAF rule instead (docs/operations.md).
  if (!isAllowedOrigin(request.headers.get('Origin'), allowedOrigins)) {
    return { response: reply(403) };
  }

  if (!request.headers.get('Content-Type')?.startsWith('application/json')) {
    return { response: reply(415) };
  }

  const declaredLength = Number(request.headers.get('Content-Length') ?? 0);
  if (declaredLength > maxBytes) return { response: reply(413) };
  const body = await request.text();
  if (new TextEncoder().encode(body).byteLength > maxBytes) return { response: reply(413) };

  try {
    return { json: JSON.parse(body) as unknown };
  } catch {
    return { response: reply(400) };
  }
}
