import React, { useState } from 'react';
import { AlertCircle, Check, Copy, Download, FolderPlus, Loader2, Play } from 'lucide-react';
import {
  CODE_LAB_ACTIONS,
  CODE_STARTER_SNIPPETS,
  DEV_FRAMEWORKS,
  PROGRAMMING_LANGUAGES,
} from '../../data/knowledge';
import { ActivityCategory, WorkspaceSettings } from '../../types';
import { ApiErrorInfo, runToolRequest } from '../../utils/api';
import { downloadTextFile } from '../../utils/storage';
import { MarkdownRenderer } from '../MarkdownRenderer';

interface CodeLabViewProps {
  settings: WorkspaceSettings;
  onLogActivity: (category: ActivityCategory, action: string, detail: string) => void;
  onSaveCodeToProject: (code: string, lang: string) => void;
  onNotify: (kind: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

export function CodeLabView({
  settings,
  onLogActivity,
  onSaveCodeToProject,
  onNotify,
}: CodeLabViewProps) {
  const [language, setLanguage] = useState<string>('TypeScript');
  const [framework, setFramework] = useState<string>('React');
  const [actionId, setActionId] = useState<string>('explain');
  const [code, setCode] = useState<string>(CODE_STARTER_SNIPPETS.TypeScript);
  const [goal, setGoal] = useState<string>('');
  const [output, setOutput] = useState<string>('');
  const [error, setError] = useState<ApiErrorInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const selectedAction = CODE_LAB_ACTIONS.find((a) => a.id === actionId) ?? CODE_LAB_ACTIONS[0];
  const lineCount = Math.max(1, code.split('\n').length);

  const handleLanguageChange = (nextLang: string) => {
    setLanguage(nextLang);
    if (!code.trim() && CODE_STARTER_SNIPPETS[nextLang]) {
      setCode(CODE_STARTER_SNIPPETS[nextLang]);
    }
  };

  const handleLoadStarter = () => {
    const starter = CODE_STARTER_SNIPPETS[language];
    if (starter) {
      setCode(starter);
      onNotify('info', `Loaded ${language} starter snippet`);
    } else {
      setCode(`// Starter workspace for ${language}${framework !== 'None / Vanilla' ? ` (${framework})` : ''}\n`);
    }
  };

  const handleRun = async () => {
    if (!code.trim() && !goal.trim()) {
      setError({
        message: 'Provide source code or a requirement description before running analysis.',
        suggestion: 'Paste code into the editor or describe what you want generated.',
      });
      return;
    }

    setLoading(true);
    setError(null);
    setOutput('');

    const prompt = [
      `Language: ${language}`,
      `Framework: ${framework}`,
      `Requested task: ${selectedAction.label}`,
      `Guidance: ${selectedAction.instruction}`,
      goal.trim() ? `Additional requirements:\n${goal.trim()}` : '',
      code.trim() ? `Source code:\n\`\`\`${language.toLowerCase()}\n${code}\n\`\`\`` : '',
    ]
      .filter(Boolean)
      .join('\n\n');

    try {
      const res = await runToolRequest({
        task: `Code Lab — ${selectedAction.label}`,
        prompt,
        language: settings.language,
        thinkingLevel: settings.thinkingLevel,
        context: `${language} / ${framework}`,
      });
      setOutput(res.output);
      onLogActivity('Code Lab', `${selectedAction.label} (${language})`, `Framework: ${framework}`);
      onNotify('success', 'Code analysis ready', `${selectedAction.label} completed for ${language}.`);
    } catch (err) {
      const e = err as Error & ApiErrorInfo;
      setError({
        message: e.message || 'Code Lab request failed.',
        suggestion: e.suggestion,
      });
      onNotify('error', 'Code Lab error', e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCopyOutput = async () => {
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
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-[var(--text-primary)]">Code Lab</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Static engineering workspace supporting 13 languages and 8 frameworks. Code is analyzed and generated without claiming local execution.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label className="text-xs text-[var(--text-secondary)] flex items-center gap-2">
            Language
            <select
              value={language}
              onChange={(e) => handleLanguageChange(e.target.value)}
              className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-secondary)]"
            >
              {PROGRAMMING_LANGUAGES.map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs text-[var(--text-secondary)] flex items-center gap-2">
            Framework
            <select
              value={framework}
              onChange={(e) => setFramework(e.target.value)}
              className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-secondary)]"
            >
              {DEV_FRAMEWORKS.map((fw) => (
                <option key={fw} value={fw}>
                  {fw}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {/* Capability selector */}
      <div className="flex flex-wrap gap-1.5 p-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        {CODE_LAB_ACTIONS.map((action) => {
          const active = action.id === actionId;
          return (
            <button
              key={action.id}
              type="button"
              onClick={() => setActionId(action.id)}
              title={action.description}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-[var(--accent-primary)] text-white'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
              }`}
            >
              {action.label}
            </button>
          );
        })}
      </div>

      {/* Split Editor + Output */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <div className="xl:col-span-6 flex flex-col rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden">
          <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2">
            <span className="text-xs font-mono text-[var(--text-secondary)]">
              Editor · {language} · {lineCount} lines
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleLoadStarter}
                className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                Load starter
              </button>
              <button
                type="button"
                onClick={() => onSaveCodeToProject(code, language)}
                disabled={!code.trim()}
                className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-40 cursor-pointer"
              >
                <FolderPlus className="w-3.5 h-3.5" />
                Save
              </button>
            </div>
          </div>

          <div className="flex flex-1 min-h-[280px] bg-[var(--bg-input)]">
            <div
              aria-hidden="true"
              className="py-3 px-2.5 text-right font-mono text-xs leading-6 text-[var(--text-muted)] border-r border-[var(--border-subtle)] select-none tabular-nums min-w-[44px]"
            >
              {Array.from({ length: Math.min(lineCount, 200) }, (_, i) => (
                <div key={i}>{i + 1}</div>
              ))}
            </div>
            <textarea
              value={code}
              onChange={(e) => setCode(e.target.value)}
              spellCheck={false}
              placeholder={`Paste ${language} code here or leave blank and describe requirements below...`}
              className="flex-1 p-3 bg-transparent font-mono text-xs leading-6 text-[var(--text-primary)] placeholder:text-[var(--text-muted)] resize-y focus:outline-none min-h-[280px]"
            />
          </div>

          <div className="p-4 border-t border-[var(--border-subtle)] space-y-3 bg-[var(--bg-surface)]">
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1.5">
                Requirements / context for {selectedAction.label}
              </label>
              <input
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                placeholder={selectedAction.description}
                className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-secondary)]"
              />
            </div>
            <button
              type="button"
              onClick={handleRun}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 px-5 h-10 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-secondary)] disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
              {loading ? 'Analyzing...' : `Run ${selectedAction.label}`}
            </button>
          </div>
        </div>

        <div className="xl:col-span-6 flex flex-col rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden min-h-[420px]">
          <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2">
            <span className="text-xs font-mono text-[var(--text-secondary)]">
              Output · {selectedAction.label}
            </span>
            {output && (
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleCopyOutput}
                  className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
                <button
                  type="button"
                  onClick={() => downloadTextFile(`cart3r-${actionId}-${language.toLowerCase()}.md`, output, 'text/markdown')}
                  className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export
                </button>
              </div>
            )}
          </div>

          <div className="flex-1 p-5 overflow-y-auto max-h-[600px]">
            {loading && (
              <div className="space-y-3 animate-pulse">
                <div className="h-4 bg-[var(--bg-elevated)] rounded w-2/3" />
                <div className="h-4 bg-[var(--bg-elevated)] rounded w-full" />
                <div className="h-4 bg-[var(--bg-elevated)] rounded w-5/6" />
                <div className="h-28 bg-[var(--bg-elevated)] rounded w-full mt-4" />
              </div>
            )}
            {!loading && error && (
              <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-4 text-sm">
                <div className="flex items-start gap-2.5 text-red-400 font-medium">
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>{error.message}</span>
                </div>
                {error.suggestion && (
                  <p className="mt-1.5 ml-6.5 text-xs text-[var(--text-secondary)]">
                    Suggested fix: {error.suggestion}
                  </p>
                )}
              </div>
            )}
            {!loading && !error && !output && (
              <div className="h-full flex flex-col items-center justify-center text-center py-16 text-sm text-[var(--text-secondary)]">
                <p className="font-medium text-[var(--text-primary)]">Ready for analysis</p>
                <p className="mt-1.5 text-xs text-[var(--text-muted)] max-w-sm">
                  Select a capability above, add code or requirements, and run the tool to receive structured guidance from CART3R.JAILBREAK.
                </p>
              </div>
            )}
            {!loading && !error && output && (
              <MarkdownRenderer content={output} onSaveCode={onSaveCodeToProject} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
