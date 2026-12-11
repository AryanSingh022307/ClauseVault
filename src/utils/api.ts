export async function parseApiJson<T>(res: Response, fallbackMessage: string): Promise<T> {
  const rawText = await res.text();
  const contentType = res.headers.get('content-type') ?? '';
  const trimmed = rawText.trim();
  const looksLikeHtml =
    contentType.includes('text/html') ||
    trimmed.startsWith('<!doctype') ||
    trimmed.startsWith('<!DOCTYPE') ||
    trimmed.startsWith('<html');

  let parsed: (T & { error?: string }) | null = null;
  if (trimmed && !looksLikeHtml) {
    try {
      parsed = JSON.parse(trimmed) as T & { error?: string };
    } catch {
      parsed = null;
    }
  }

  if (!res.ok) {
    if (parsed && typeof parsed.error === 'string' && parsed.error.trim().length > 0) {
      throw new Error(parsed.error);
    }
    if (looksLikeHtml) {
      throw new Error(describeHtmlError(res.status, trimmed, fallbackMessage));
    }
    throw new Error(
      trimmed && trimmed.length < 240
        ? trimmed
        : `${fallbackMessage} (HTTP ${res.status})`
    );
  }

  if (looksLikeHtml || parsed === null) {
    throw new Error(
      looksLikeHtml
        ? describeHtmlError(res.status, trimmed, fallbackMessage)
        : `${fallbackMessage}: server returned an unexpected non-JSON response.`
    );
  }

  return parsed;
}

function describeHtmlError(status: number, html: string, fallbackMessage: string): string {
  const lower = html.toLowerCase();
  if (status === 413) {
    return 'Upload too large for the server proxy (HTTP 413). Keep PDFs under 25 MB each and upload large files in smaller batches.';
  }
  if (status === 403) {
    return 'Request blocked by session authentication (HTTP 403). Reload the page and try again.';
  }
  if (status === 404) {
    return 'API endpoint not found (HTTP 404). Please refresh the page or verify the server is running.';
  }
  if (status === 502 || status === 503 || status === 504 || lower.includes('starting server')) {
    return `Server temporarily unavailable or timed out while processing the request (HTTP ${status || 503}). Please wait a moment and try again.`;
  }
  return `${fallbackMessage}: server returned HTML instead of JSON (HTTP ${status || 'unknown'}).`;
}
