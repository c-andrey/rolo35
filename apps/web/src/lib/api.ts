"use client";
// Cliente da API para componentes do navegador (mesma API que o app mobile usa).

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

export async function api<T = unknown>(path: string, opts: { method?: string; body?: unknown } = {}): Promise<T> {
  const res = await fetch(`/api/v1${path}`, {
    method: opts.method ?? (opts.body !== undefined ? "POST" : "GET"),
    headers: opts.body !== undefined ? { "content-type": "application/json" } : undefined,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    credentials: "same-origin",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const details = (data as { details?: { message: string }[] }).details;
    const msg = Array.isArray(details) && details[0]?.message ? details[0].message : (data as { error?: string }).error;
    throw new ApiError(res.status, msg ?? "Algo deu errado", details);
  }
  return data as T;
}
