import React, { useState } from 'react';
import { AlertCircle, Check, Copy, Download, Loader2, Play } from 'lucide-react';
import { DEVELOPER_TOOLS } from '../../data/knowledge';
import { ActivityCategory, WorkspaceSettings } from '../../types';
import { ApiErrorInfo, runToolRequest } from '../../utils/api';
import { downloadTextFile } from '../../utils/storage';
import { MarkdownRenderer } from '../MarkdownRenderer';

interface DeveloperToolsViewProps {
  settings: WorkspaceSettings;
  onLogActivity: (category: ActivityCategory, action: string, detail: string) => void;
  onSaveCodeToProject: (code: string, lang: string) => void;
  onNotify: (kind: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

export function DeveloperToolsView({
  settings,
  onLogActivity,
  onSaveCodeToProject,
  onNotify,
}: DeveloperToolsViewProps) {
  const [toolId, setToolId] = useState(DEVELOPER_TOOLS[0].id);
  const [primaryInput, setPrimaryInput] = useState('');
  const [secondaryInput, setSecondaryInput] = useState('');
  const [output, setOutput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiErrorInfo | null>(null);
  const [copied, setCopied] = useState(false);

  const tool = DEVELOPER_TOOLS.find((t) => t.id === toolId) ?? DEVELOPER_TOOLS[0];

  const handleSelectTool = (id: string) => {
    setToolId(id);
    setOutput('');
    setError(null);
  };

  const handleRun = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!primaryInput.trim()) {
      setError({
        message: 'Input is required to run this developer tool.',
        suggestion: `Fill in "${tool.inputLabel}" before submitting.`,
      });
      return;
    }

    setLoading(true);
    setError(null);
    setOutput('');

    const prompt = [
      tool.taskPrompt,
      `${tool.inputLabel}:\n${primaryInput.trim()}`,
      secondaryInput.trim() ? `${tool.secondaryLabel || 'Additional context'}:\n${secondaryInput.trim()}` : '',
    ]
      .filter(Boolean)
      .join('\n\n');

    try {
      const res = await runToolRequest({
        task: tool.name,
        prompt,
        language: settings.language,
        thinkingLevel: settings.thinkingLevel,
        context: tool.name,
      });
      setOutput(res.output);
      onLogActivity('Dev Tools', tool.name, primaryInput.trim().slice(0, 60));
      onNotify('success', `${tool.name} completed`);
    } catch (err) {
      const ex = err as Error & ApiErrorInfo;
      setError({ message: ex.message, suggestion: ex.suggestion });
      onNotify('error', `${tool.name} failed`, ex.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!output) return;
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-display font-bold text-[var(--text-primary)]">Developer Tools</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Eight specialized engineering assistants for code generation, debugging, code review, UI, API, database, planning, and documentation.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-3 space-y-1.5">
          {DEVELOPER_TOOLS.map((t) => {
            const active = t.id === toolId;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => handleSelectTool(t.id)}
                className={`w-full text-left px-4 py-3 rounded-xl border transition-colors cursor-pointer ${
                  active
                    ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                }`}
              >
                <div className="text-sm font-semibold">{t.name}</div>
                <div className="text-xs text-[var(--text-muted)] mt-0.5 line-clamp-2">{t.description}</div>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-9 space-y-6">
          <form onSubmit={handleRun} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
            <div>
              <h2 className="text-lg font-display font-semibold text-[var(--text-primary)]">{tool.name}</h2>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">{tool.description}</p>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-primary)] mb-1.5">
                {tool.inputLabel}
              </label>
              <textarea
                rows={6}
                value={primaryInput}
                onChange={(e) => setPrimaryInput(e.target.value)}
                placeholder={tool.inputPlaceholder}
                className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-input)] p-3 text-sm font-mono text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-secondary)]"
              />
            </div>

            {tool.secondaryLabel && (
              <div>
                <label className="block text-xs font-medium text-[var(--text-primary)] mb-1.5">
                  {tool.secondaryLabel}
                </label>
                <input
                  value={secondaryInput}
                  onChange={(e) => setSecondaryInput(e.target.value)}
                  placeholder={tool.secondaryPlaceholder}
                  className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-input)] px-3.5 h-10 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-secondary)]"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 px-5 h-10 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-secondary)] disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
              {loading ? 'Running...' : `Run ${tool.name}`}
            </button>
          </form>

          {(loading || error || output) && (
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden">
              <div className="px-5 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between">
                <span className="text-xs font-mono text-[var(--text-secondary)]">{tool.name} Output</span>
                {output && (
                  <div className="flex items-center gap-3">
                    <button type="button" onClick={handleCopy} className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer">
                      {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                      {copied ? 'Copied' : 'Copy'}
                    </button>
                    <button type="button" onClick={() => downloadTextFile(`cart3r-${tool.id}.md`, output, 'text/markdown')} className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer">
                      <Download className="w-3.5 h-3.5" />
                      Download
                    </button>
                  </div>
                )}
              </div>
              <div className="p-6">
                {loading && (
                  <div className="space-y-3 animate-pulse">
                    <div className="h-4 bg-[var(--bg-elevated)] rounded w-1/2" />
                    <div className="h-4 bg-[var(--bg-elevated)] rounded w-full" />
                    <div className="h-4 bg-[var(--bg-elevated)] rounded w-4/5" />
                  </div>
                )}
                {!loading && error && (
                  <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-4 text-sm">
                    <div className="flex items-start gap-2 text-red-400 font-medium">
                      <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                      <span>{error.message}</span>
                    </div>
                    {error.suggestion && <p className="mt-1 ml-6 text-xs text-[var(--text-secondary)]">{error.suggestion}</p>}
                  </div>
                )}
                {!loading && !error && output && (
                  <MarkdownRenderer content={output} onSaveCode={onSaveCodeToProject} />
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
