/**
 * The subset of the Cloudflare D1 API this Worker uses. Declared here instead
 * of pulling in @cloudflare/workers-types for three methods; tests replace it
 * with an in-memory fake.
 * https://developers.cloudflare.com/d1/worker-api/
 */
export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  run(): Promise<unknown>;
}

export interface D1Database {
  prepare(query: string): D1PreparedStatement;
}
