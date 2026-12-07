import { env } from '../../config/env';
import { serviceUnavailable } from '../../lib/errors';

export async function callAiService<T = unknown>(
  path: string,
  options: { method?: 'GET' | 'POST'; body?: unknown } = {}
): Promise<T> {
  const baseUrl = env.AI_SERVICE_URL.replace(/\/$/, '');
  const url = `${baseUrl}${path.startsWith('/') ? path : `/${path}`}`;

  let response: Response;
  try {
    response = await fetch(url, {
      method: options.method ?? 'GET',
      headers: {
        'Content-Type': 'application/json',
        'X-Internal-Key': env.AI_INTERNAL_KEY,
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw serviceUnavailable(
      'AI_SERVICE_UNAVAILABLE',
      'Le service d’analyse IA est temporairement indisponible.'
    );
  }

  if (!response.ok) {
    throw serviceUnavailable(
      'AI_SERVICE_UNAVAILABLE',
      `Le service d’analyse IA a retourné une erreur (${response.status}).`
    );
  }

  return (await response.json()) as T;
}
