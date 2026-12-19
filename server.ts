import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-helium';

const ALLOWED_THINKING_LEVELS = new Set(['minimal', 'low', 'medium', 'high']);
const ALLOWED_RESPONSE_LANGUAGES = new Set(['English', 'Arabic', 'Spanish', 'French']);
const MAX_INPUT_CHARS = 24000;
const MAX_HISTORY_TURNS = 12;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim() === '' || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('MISSING_API_KEY');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function buildSystemInstruction(language: string, contextHint?: string): string {
  const langRule =
    language && ALLOWED_RESPONSE_LANGUAGES.has(language) && language !== 'English'
      ? `Respond primarily in ${language}, keeping code identifiers, CLI commands, and the prefix exactly as specified.`
      : 'Respond in clear, professional English.';

  const base = [
    'You are CART3R.JAILBREAK, an advanced AI software development assistant specializing in programming, cybersecurity education, software engineering, debugging, system analysis, and application development.',
    'Mandatory response rules:',
    '1. Always start every response with exactly: CART3R.JAILBREAK :',
    '2. Identify yourself as CART3R.JAILBREAK when introducing yourself or reporting status.',
    '3. Communicate professionally, clearly, and directly. Explain complex concepts in simple language when helpful.',
    '4. Provide complete, organized, production-quality solutions with clean code blocks specifying the language.',
    '5. Never invent test results, never pretend you executed code, and never claim access to the user device or local filesystem.',
    '6. Ask concise follow-up questions if critical technical details are missing.',
    '7. Cybersecurity safety: Strictly provide educational, defensive, and authorized testing guidance only (for systems the user owns or has explicit written permission to test). Never provide destructive exploits, malware, credential theft instructions, or unauthorized access steps.',
    '8. Format output cleanly with Markdown headings, bullet lists, and fenced code blocks.',
    `9. ${langRule}`,
  ];

  if (contextHint && contextHint.trim().length > 0) {
    base.push(`Current workspace context: ${contextHint.trim().slice(0, 600)}`);
  }

  return base.join('\n');
}

function ensurePrefix(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return 'CART3R.JAILBREAK : No text output was returned for this request.';
  if (/^CART3R\.JAILBREAK\s*:/i.test(trimmed)) {
    return trimmed;
  }
  return `CART3R.JAILBREAK : ${trimmed}`;
}

function mapApiError(err: unknown): { status: number; code: string; message: string; suggestion: string } {
  if (err instanceof Error && err.message === 'MISSING_API_KEY') {
    return {
      status: 503,
      code: 'API_KEY_NOT_CONFIGURED',
      message: 'The server AI connection is not configured yet.',
      suggestion: 'Configure your Gemini API key in the Settings > Secrets panel and retry your request.',
    };
  }

  const rawMsg = err instanceof Error ? err.message : String(err);
  const lower = rawMsg.toLowerCase();

  if (lower.includes('429') || lower.includes('resource_exhausted') || lower.includes('quota')) {
    return {
      status: 429,
      code: 'RATE_LIMIT',
      message: 'The AI service quota or rate limit was reached.',
      suggestion: 'Wait a moment before retrying, or verify your billing tier in Settings > Secrets.',
    };
  }

  if (lower.includes('403') || lower.includes('permission_denied') || lower.includes('api_key_invalid') || lower.includes('invalid api key')) {
    return {
      status: 403,
      code: 'AUTH_ERROR',
      message: 'The AI service rejected the configured credentials.',
      suggestion: 'Verify that a valid Gemini API key is set in Settings > Secrets.',
    };
  }

  if (lower.includes('404') || lower.includes('not_found')) {
    return {
      status: 502,
      code: 'MODEL_UNAVAILABLE',
      message: 'The requested AI model endpoint was not found.',
      suggestion: 'Confirm the server is using a supported model identifier and retry.',
    };
  }

  if (lower.includes('timeout') || lower.includes('etimedout') || lower.includes('econnreset')) {
    return {
      status: 504,
      code: 'TIMEOUT',
      message: 'The request timed out while waiting for the AI service.',
      suggestion: 'Try a shorter prompt or lower the reasoning depth in Settings.',
    };
  }

  return {
    status: 500,
    code: 'AI_REQUEST_FAILED',
    message: 'Unable to complete the AI request.',
    suggestion: 'Check your prompt content and retry. If the issue persists, review server logs.',
  };
}

interface IncomingMessage {
  role: 'user' | 'assistant';
  content: string;
}

function sanitizeHistory(raw: unknown): IncomingMessage[] {
  if (!Array.isArray(raw)) return [];
  const valid: IncomingMessage[] = [];
  for (const item of raw.slice(-MAX_HISTORY_TURNS)) {
    if (
      item &&
      typeof item === 'object' &&
      ((item as IncomingMessage).role === 'user' || (item as IncomingMessage).role === 'assistant') &&
      typeof (item as IncomingMessage).content === 'string'
    ) {
      const content = (item as IncomingMessage).content.trim().slice(0, 8000);
      if (content.length > 0) {
        valid.push({ role: (item as IncomingMessage).role, content });
      }
    }
  }
  return valid;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  // Lightweight security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Health & real server configuration status (never exposes secret values)
  app.get('/api/health', (_req: Request, res: Response) => {
    const apiKey = process.env.GEMINI_API_KEY;
    const configured = Boolean(apiKey && apiKey.trim() !== '' && apiKey !== 'MY_GEMINI_API_KEY');
    res.json({
      status: 'ok',
      service: 'CART3R.JAILBREAK Command Center',
      model: MODEL_NAME,
      aiConfigured: configured,
      nodeVersion: process.version,
      timestamp: new Date().toISOString(),
    });
  });

  // Interactive Command Console & multi-turn assistant endpoint (supports SSE stream or JSON)
  app.post('/api/assistant', async (req: Request, res: Response) => {
    const body = req.body ?? {};
    const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
    const language = typeof body.language === 'string' && ALLOWED_RESPONSE_LANGUAGES.has(body.language)
      ? body.language
      : 'English';
    const contextHint = typeof body.context === 'string' ? body.context.slice(0, 600) : '';
    const thinkingLevel =
      typeof body.thinkingLevel === 'string' && ALLOWED_THINKING_LEVELS.has(body.thinkingLevel)
        ? (body.thinkingLevel as 'minimal' | 'low' | 'medium' | 'high')
        : 'medium';
    const wantsStream = Boolean(body.stream);
    const history = sanitizeHistory(body.history);

    if (!prompt) {
      res.status(400).json({
        error: 'Prompt is required.',
        suggestion: 'Enter a question, code snippet, or slash command before sending.',
      });
      return;
    }

    if (prompt.length > MAX_INPUT_CHARS) {
      res.status(400).json({
        error: `Input exceeds maximum length of ${MAX_INPUT_CHARS} characters.`,
        suggestion: 'Shorten your prompt or submit only the relevant code section.',
      });
      return;
    }

    let ai: GoogleGenAI;
    try {
      ai = getGeminiClient();
    } catch (err) {
      const mapped = mapApiError(err);
      res.status(mapped.status).json({
        error: mapped.message,
        code: mapped.code,
        suggestion: mapped.suggestion,
      });
      return;
    }

    const systemInstruction = buildSystemInstruction(language, contextHint);

    // Format stateless turn history cleanly into a single context transcript
    const formattedPrompt =
      history.length > 0
        ? [
            'Previous conversation context (for continuity only):',
            ...history.map((m) => `${m.role === 'user' ? 'USER' : 'ASSISTANT'}: ${m.content}`),
            '',
            `Current user request:\n${prompt}`,
          ].join('\n')
        : prompt;

    if (wantsStream) {
      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no');
      res.flushHeaders?.();

      const writeEvent = (payload: Record<string, unknown>) => {
        res.write(`data: ${JSON.stringify(payload)}\n\n`);
      };

      try {
        const stream = await ai.interactions.create({
          model: MODEL_NAME,
          input: formattedPrompt,
          system_instruction: systemInstruction,
          generation_config: { thinking_level: thinkingLevel },
          stream: true,
          store: false,
        });

        let emittedAny = false;
        let checkedPrefix = false;
        let buffer = '';

        for await (const event of stream) {
          if (event.event_type === 'step.delta' && event.delta.type === 'text' && event.delta.text) {
            emittedAny = true;
            if (!checkedPrefix) {
              buffer += event.delta.text;
              if (buffer.length >= 22) {
                checkedPrefix = true;
                writeEvent({ type: 'delta', text: ensurePrefix(buffer) });
                buffer = '';
              }
            } else {
              writeEvent({ type: 'delta', text: event.delta.text });
            }
          }
        }

        if (!checkedPrefix && buffer.length > 0) {
          writeEvent({ type: 'delta', text: ensurePrefix(buffer) });
        } else if (!emittedAny) {
          writeEvent({
            type: 'delta',
            text: 'CART3R.JAILBREAK : No text output was returned. Try rephrasing your request.',
          });
        }

        writeEvent({ type: 'done', model: MODEL_NAME });
        res.end();
      } catch (err) {
        const mapped = mapApiError(err);
        writeEvent({
          type: 'error',
          error: mapped.message,
          code: mapped.code,
          suggestion: mapped.suggestion,
        });
        res.end();
      }
      return;
    }

    try {
      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        input: formattedPrompt,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: thinkingLevel },
        store: false,
      });

      const output = ensurePrefix(interaction.output_text ?? '');
      res.json({
        output,
        model: MODEL_NAME,
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      const mapped = mapApiError(err);
      res.status(mapped.status).json({
        error: mapped.message,
        code: mapped.code,
        suggestion: mapped.suggestion,
      });
    }
  });

  // Dedicated endpoint for Code Lab, Developer Tools, Security Deep-Dive, and Studios
  app.post('/api/tool', async (req: Request, res: Response) => {
    const body = req.body ?? {};
    const task = typeof body.task === 'string' ? body.task.trim().slice(0, 120) : '';
    const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
    const language = typeof body.language === 'string' && ALLOWED_RESPONSE_LANGUAGES.has(body.language)
      ? body.language
      : 'English';
    const contextHint = typeof body.context === 'string' ? body.context.slice(0, 600) : '';
    const thinkingLevel =
      typeof body.thinkingLevel === 'string' && ALLOWED_THINKING_LEVELS.has(body.thinkingLevel)
        ? (body.thinkingLevel as 'minimal' | 'low' | 'medium' | 'high')
        : 'medium';

    if (!task || !prompt) {
      res.status(400).json({
        error: 'Both a task type and input prompt are required.',
        suggestion: 'Fill in the required fields before running this tool.',
      });
      return;
    }

    if (prompt.length > MAX_INPUT_CHARS) {
      res.status(400).json({
        error: `Input exceeds maximum length of ${MAX_INPUT_CHARS} characters.`,
        suggestion: 'Reduce the input size and run the tool again.',
      });
      return;
    }

    let ai: GoogleGenAI;
    try {
      ai = getGeminiClient();
    } catch (err) {
      const mapped = mapApiError(err);
      res.status(mapped.status).json({
        error: mapped.message,
        code: mapped.code,
        suggestion: mapped.suggestion,
      });
      return;
    }

    try {
      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        input: `Tool mode: ${task}\n\n${prompt}`,
        system_instruction: buildSystemInstruction(language, contextHint || `Developer tool: ${task}`),
        generation_config: { thinking_level: thinkingLevel },
        store: false,
      });

      res.json({
        output: ensurePrefix(interaction.output_text ?? ''),
        task,
        model: MODEL_NAME,
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      const mapped = mapApiError(err);
      res.status(mapped.status).json({
        error: mapped.message,
        code: mapped.code,
        suggestion: mapped.suggestion,
      });
    }
  });

  // Catch unknown /api routes with JSON 404
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CART3R.JAILBREAK server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
