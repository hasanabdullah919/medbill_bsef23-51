export class InputError extends Error {
  constructor(message: string, public status = 400) { super(message); }
}
export const isUuid = (value: unknown): value is string => typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
export function searchParams(request: Request) {
  const params = new URL(request.url).searchParams;
  const query = (params.get("q") || "").trim();
  const page = Number(params.get("page") || "1");
  if (query.length > 100 || !Number.isSafeInteger(page) || page < 1 || page > 10000) throw new InputError("Use a search of 100 characters or fewer and a valid page.");
  return { query, page };
}
export async function readObject(request: Request): Promise<Record<string, unknown>> {
  let body: unknown;
  try { body = await request.json(); } catch { throw new InputError("Send a valid JSON object."); }
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new InputError("Send a valid JSON object.");
  return body as Record<string, unknown>;
}
export function inputError(error: unknown) {
  return error instanceof InputError ? Response.json({ error: error.message }, { status: error.status }) : null;
}
