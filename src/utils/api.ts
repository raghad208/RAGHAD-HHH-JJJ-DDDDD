import { ServerHealth, ThinkingLevel, UiLanguage } from '../types';

export interface ApiErrorInfo {
  message: string;
  suggestion?: string;
  code?: string;
}

export async function fetchServerHealth(): Promise<ServerHealth> {
  const res = await fetch('/api/health');
  if (!res.ok) {
    throw new Error(`Health check failed (HTTP ${res.status})`);
  }
  return (await res.json()) as ServerHealth;
}

export async function runToolRequest(params: {
  task: string;
  prompt: string;
  language: UiLanguage;
  thinkingLevel: ThinkingLevel;
  context?: string;
}): Promise<{ output: string; model: string; timestamp: string }> {
  const res = await fetch('/api/tool', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  const data = (await res.json().catch(() => ({}))) as {
    output?: string;
    model?: string;
    timestamp?: string;
    error?: string;
    suggestion?: string;
    code?: string;
  };

  if (!res.ok) {
    const err = new Error(data.error || `Request failed (HTTP ${res.status})`) as Error & ApiErrorInfo;
    err.suggestion = data.suggestion;
    err.code = data.code;
    throw err;
  }

  return {
    output: data.output ?? '',
    model: data.model ?? 'gemini-helium',
    timestamp: data.timestamp ?? new Date().toISOString(),
  };
}

export async function streamAssistantRequest(
  params: {
    prompt: string;
    history: Array<{ role: 'user' | 'assistant'; content: string }>;
    language: UiLanguage;
    thinkingLevel: ThinkingLevel;
    context?: string;
  },
  callbacks: {
    onDelta: (chunk: string) => void;
    onDone: (model: string) => void;
    onError: (info: ApiErrorInfo) => void;
  },
  signal?: AbortSignal
): Promise<void> {
  let res: Response;
  try {
    res = await fetch('/api/assistant', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...params, stream: true }),
      signal,
    });
  } catch (err) {
    if ((err as Error)?.name === 'AbortError') return;
    callbacks.onError({
      message: 'Network error while reaching the Command Center server.',
      suggestion: 'Verify the server is running and try again.',
    });
    return;
  }

  if (!res.ok || !res.body) {
    const data = (await res.json().catch(() => ({}))) as { error?: string; suggestion?: string; code?: string };
    callbacks.onError({
      message: data.error || `Server responded with HTTP ${res.status}.`,
      suggestion: data.suggestion,
      code: data.code,
    });
    return;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const parts = buffer.split('\n\n');
      buffer = parts.pop() ?? '';

      for (const block of parts) {
        const line = block
          .split('\n')
          .find((l) => l.startsWith('data: '));
        if (!line) continue;
        try {
          const event = JSON.parse(line.slice(6)) as {
            type: 'delta' | 'done' | 'error';
            text?: string;
            model?: string;
            error?: string;
            suggestion?: string;
            code?: string;
          };
          if (event.type === 'delta' && event.text) {
            callbacks.onDelta(event.text);
          } else if (event.type === 'error') {
            callbacks.onError({
              message: event.error || 'AI generation failed.',
              suggestion: event.suggestion,
              code: event.code,
            });
            return;
          } else if (event.type === 'done') {
            callbacks.onDone(event.model || 'gemini-helium');
            return;
          }
        } catch {
          // Ignore malformed chunk frame
        }
      }
    }
    callbacks.onDone('gemini-helium');
  } catch (err) {
    if ((err as Error)?.name === 'AbortError') return;
    callbacks.onError({
      message: 'Stream interrupted before completion.',
      suggestion: 'Retry the request.',
    });
  }
}
