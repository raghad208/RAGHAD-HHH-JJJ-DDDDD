import React, { useState } from 'react';
import { AlertCircle, Bot, Loader2, Play } from 'lucide-react';
import { AI_LAB_TOPICS } from '../../data/knowledge';
import { ActivityCategory, WorkspaceSettings } from '../../types';
import { ApiErrorInfo, runToolRequest } from '../../utils/api';
import { MarkdownRenderer } from '../MarkdownRenderer';

interface AiLabViewProps {
  settings: WorkspaceSettings;
  onLogActivity: (category: ActivityCategory, action: string, detail: string) => void;
  onSaveCodeToProject: (code: string, lang: string) => void;
}

export function AiLabView({ settings, onLogActivity, onSaveCodeToProject }: AiLabViewProps) {
  const [selectedId, setSelectedId] = useState(AI_LAB_TOPICS[0].id);
  const [customPrompt, setCustomPrompt] = useState('');
  const [output, setOutput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiErrorInfo | null>(null);

  const topic = AI_LAB_TOPICS.find((t) => t.id === selectedId) ?? AI_LAB_TOPICS[0];

  const runPrompt = async (promptText: string, taskLabel: string) => {
    setLoading(true);
    setError(null);
    setOutput('');
    try {
      const res = await runToolRequest({
        task: `AI Lab — ${taskLabel}`,
        prompt: promptText,
        language: settings.language,
        thinkingLevel: settings.thinkingLevel,
        context: 'AI Engineering Lab',
      });
      setOutput(res.output);
      onLogActivity('AI Lab', taskLabel, 'Generated AI architecture guide');
    } catch (err) {
      const ex = err as Error & ApiErrorInfo;
      setError({ message: ex.message, suggestion: ex.suggestion });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-display font-bold text-[var(--text-primary)]">
          AI Development Lab
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Explore machine learning fundamentals, neural networks, RAG pipelines, computer vision, AI API integration, and test prompt engineering patterns.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5">
        {AI_LAB_TOPICS.map((t) => {
          const active = t.id === selectedId;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setSelectedId(t.id);
                setOutput('');
                setError(null);
              }}
              className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                active
                  ? 'border-[var(--accent-border)] bg-[var(--accent-soft)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]'
              }`}
            >
              <Bot className={`w-4 h-4 mb-2 ${active ? 'text-[var(--accent-secondary)]' : 'text-[var(--text-muted)]'}`} />
              <div className="text-sm font-display font-semibold text-[var(--text-primary)]">{t.title}</div>
              <p className="mt-1 text-xs text-[var(--text-secondary)] leading-relaxed">{t.summary}</p>
            </button>
          );
        })}
      </div>

      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-display font-semibold text-[var(--text-primary)]">{topic.title}</h2>
            <p className="text-xs text-[var(--text-secondary)]">{topic.summary}</p>
          </div>
          <button
            type="button"
            onClick={() => runPrompt(topic.prompt, topic.title)}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 h-10 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-secondary)] disabled:opacity-60 text-white text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
            Explore Track
          </button>
        </div>

        <div className="pt-4 border-t border-[var(--border-subtle)] space-y-2.5">
          <label className="block text-xs font-medium text-[var(--text-primary)]">
            Prompt Engineering Workbench
          </label>
          <textarea
            rows={3}
            value={customPrompt}
            onChange={(e) => setCustomPrompt(e.target.value)}
            placeholder="Paste a draft prompt to evaluate, tighten constraints, or test how CART3R.JAILBREAK responds..."
            className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-input)] p-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-secondary)]"
          />
          <button
            type="button"
            disabled={loading || !customPrompt.trim()}
            onClick={() =>
              runPrompt(
                `Analyze and improve this prompt for clarity, reliability, edge-case handling, and structured output:\n\n${customPrompt.trim()}`,
                'Prompt Review'
              )
            }
            className="px-4 h-9 rounded-lg border border-[var(--border-strong)] hover:border-[var(--accent-border)] disabled:opacity-45 text-xs font-medium text-[var(--text-primary)] cursor-pointer"
          >
            Evaluate Prompt Design
          </button>
        </div>

        {error && (
          <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-400 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error.message}</span>
          </div>
        )}

        {output && (
          <div className="pt-4 border-t border-[var(--border-subtle)]">
            <MarkdownRenderer content={output} onSaveCode={onSaveCodeToProject} />
          </div>
        )}
      </div>
    </div>
  );
}
