import React, { useState } from 'react';
import { AlertCircle, Copy, Check, Download, Loader2, Play, Smartphone } from 'lucide-react';
import { ANDROID_TOPICS } from '../../data/knowledge';
import { ActivityCategory, WorkspaceSettings } from '../../types';
import { ApiErrorInfo, runToolRequest } from '../../utils/api';
import { downloadTextFile } from '../../utils/storage';
import { MarkdownRenderer } from '../MarkdownRenderer';

interface AndroidStudioViewProps {
  settings: WorkspaceSettings;
  onLogActivity: (category: ActivityCategory, action: string, detail: string) => void;
  onSaveCodeToProject: (code: string, lang: string) => void;
  onNotify: (kind: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

export function AndroidStudioView({
  settings,
  onLogActivity,
  onSaveCodeToProject,
  onNotify,
}: AndroidStudioViewProps) {
  const [selectedId, setSelectedId] = useState(ANDROID_TOPICS[0].id);
  const [customNotes, setCustomNotes] = useState('');
  const [stack, setStack] = useState<'Kotlin + Jetpack Compose' | 'Flutter + Dart'>('Kotlin + Jetpack Compose');
  const [output, setOutput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiErrorInfo | null>(null);
  const [copied, setCopied] = useState(false);

  const topic = ANDROID_TOPICS.find((t) => t.id === selectedId) ?? ANDROID_TOPICS[0];

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);
    setOutput('');
    const prompt = [
      `Target mobile stack: ${stack}`,
      `Topic: ${topic.title}`,
      topic.prompt,
      customNotes.trim() ? `Specific app requirements:\n${customNotes.trim()}` : '',
    ]
      .filter(Boolean)
      .join('\n\n');

    try {
      const res = await runToolRequest({
        task: `Android Studio — ${topic.title}`,
        prompt,
        language: settings.language,
        thinkingLevel: settings.thinkingLevel,
        context: stack,
      });
      setOutput(res.output);
      onLogActivity('Android', topic.title, stack);
      onNotify('success', 'Mobile blueprint generated');
    } catch (err) {
      const ex = err as Error & ApiErrorInfo;
      setError({ message: ex.message, suggestion: ex.suggestion });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-[var(--text-primary)]">
            Android Development Studio
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Architecture blueprints, authentication, offline storage, REST clients, testing checklists, and release APK/AAB guidance for Kotlin and Flutter.
          </p>
        </div>
        <div className="inline-flex p-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] shrink-0">
          {(['Kotlin + Jetpack Compose', 'Flutter + Dart'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStack(s)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                stack === s
                  ? 'bg-[var(--accent-primary)] text-white'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {s.split(' ')[0]}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {ANDROID_TOPICS.map((item) => {
          const active = item.id === selectedId;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setSelectedId(item.id);
                setOutput('');
                setError(null);
              }}
              className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                active
                  ? 'border-[var(--accent-border)] bg-[var(--accent-soft)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <Smartphone className={`w-4 h-4 ${active ? 'text-[var(--accent-secondary)]' : 'text-[var(--text-muted)]'}`} />
                <span className="text-[11px] font-mono text-[var(--text-muted)]">{item.stack}</span>
              </div>
              <h3 className="mt-2.5 text-sm font-display font-semibold text-[var(--text-primary)]">{item.title}</h3>
              <p className="mt-1 text-xs text-[var(--text-secondary)] leading-relaxed">{item.description}</p>
            </button>
          );
        })}
      </div>

      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-display font-semibold text-[var(--text-primary)]">{topic.title}</h2>
            <p className="text-xs text-[var(--text-secondary)]">Target stack: {stack}</p>
          </div>
          <button
            type="button"
            onClick={handleGenerate}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-5 h-10 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-secondary)] disabled:opacity-60 text-white text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
            Generate Blueprint
          </button>
        </div>

        <input
          value={customNotes}
          onChange={(e) => setCustomNotes(e.target.value)}
          placeholder="Optional app details (e.g., offline task sync, biometric lock, minSdk 26)..."
          className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-input)] px-3.5 h-10 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-secondary)]"
        />

        {error && (
          <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-400 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error.message}</span>
          </div>
        )}

        {output && (
          <div className="pt-4 border-t border-[var(--border-subtle)] space-y-3">
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(output).catch(() => {});
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1600);
                }}
                className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
              <button
                type="button"
                onClick={() => downloadTextFile(`android-${topic.id}.md`, output, 'text/markdown')}
                className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Export
              </button>
            </div>
            <MarkdownRenderer content={output} onSaveCode={onSaveCodeToProject} />
          </div>
        )}
      </div>
    </div>
  );
}
