import React, { useState } from 'react';
import { AlertCircle, Code2, Download, Eye, Loader2, Monitor, Smartphone, Tablet, Wand2 } from 'lucide-react';
import { WEB_TEMPLATES } from '../../data/knowledge';
import { ActivityCategory, WorkspaceSettings } from '../../types';
import { ApiErrorInfo, runToolRequest } from '../../utils/api';
import { downloadTextFile } from '../../utils/storage';

interface WebStudioViewProps {
  settings: WorkspaceSettings;
  onLogActivity: (category: ActivityCategory, action: string, detail: string) => void;
  onNotify: (kind: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

function extractHtmlBlock(markdown: string): string | null {
  const match = markdown.match(/```(?:html)?\s*([\s\S]*?)```/i);
  if (match && match[1].includes('<')) {
    return match[1].trim();
  }
  if (markdown.includes('<!doctype') || markdown.includes('<html')) {
    return markdown.slice(markdown.search(/<!doctype|<html/i)).trim();
  }
  return null;
}

export function WebStudioView({ settings, onLogActivity, onNotify }: WebStudioViewProps) {
  const [selectedTemplateId, setSelectedTemplateId] = useState(WEB_TEMPLATES[0].id);
  const [htmlCode, setHtmlCode] = useState(WEB_TEMPLATES[0].html);
  const [mode, setMode] = useState<'split' | 'preview' | 'code'>('split');
  const [viewport, setViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [aiPrompt, setAiPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiErrorInfo | null>(null);

  const loadTemplate = (id: string) => {
    const t = WEB_TEMPLATES.find((x) => x.id === id);
    if (!t) return;
    setSelectedTemplateId(t.id);
    setHtmlCode(t.html);
    onLogActivity('Web Studio', `Loaded template: ${t.name}`, t.category);
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiPrompt.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await runToolRequest({
        task: 'Web Development Studio HTML Generator',
        prompt: `Build a single self-contained responsive, accessible HTML5 document (inline <style> and optional clean vanilla <script>) for:\n${aiPrompt.trim()}\n\nReturn the complete HTML inside a single \`\`\`html code block. Support clean typography and form validation if forms are requested.`,
        language: settings.language,
        thinkingLevel: settings.thinkingLevel,
        context: 'Web Development Studio',
      });
      const extracted = extractHtmlBlock(res.output);
      if (extracted) {
        setHtmlCode(extracted);
        onLogActivity('Web Studio', 'Generated custom web UI', aiPrompt.trim().slice(0, 60));
        onNotify('success', 'Web preview updated');
      } else {
        setError({
          message: 'The AI response did not include a fenced HTML document.',
          suggestion: 'Try asking specifically for a complete HTML5 page with inline CSS.',
        });
      }
    } catch (err) {
      const ex = err as Error & ApiErrorInfo;
      setError({ message: ex.message, suggestion: ex.suggestion });
    } finally {
      setLoading(false);
    }
  };

  const previewWidthClass =
    viewport === 'mobile' ? 'max-w-[375px]' : viewport === 'tablet' ? 'max-w-[768px]' : 'w-full';

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-[var(--text-primary)]">
            Web Development Studio
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Responsive templates, live isolated sandbox preview, accessibility-focused markup, and AI HTML/CSS/JS generation.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            downloadTextFile(`cart3r-web-${selectedTemplateId}.html`, htmlCode, 'text/html');
            onNotify('success', 'Exported HTML file');
          }}
          className="inline-flex items-center gap-2 px-4 h-9 rounded-lg border border-[var(--border-strong)] hover:border-[var(--accent-border)] text-xs font-medium text-[var(--text-primary)] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          Export .html
        </button>
      </div>

      {/* Starter selector + AI prompt */}
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {WEB_TEMPLATES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => loadTemplate(t.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedTemplateId === t.id
                    ? 'bg-[var(--accent-primary)] text-white'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {t.name}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] p-0.5">
              {([
                ['desktop', Monitor, 'Desktop'],
                ['tablet', Tablet, 'Tablet'],
                ['mobile', Smartphone, 'Mobile'],
              ] as const).map(([id, Icon, label]) => (
                <button
                  key={id}
                  type="button"
                  title={label}
                  onClick={() => setViewport(id)}
                  className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                    viewport === id
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-secondary)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </button>
              ))}
            </div>

            <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] p-0.5 text-xs">
              {([
                ['split', 'Split'],
                ['preview', 'Preview', Eye],
                ['code', 'Code', Code2],
              ] as const).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setMode(id)}
                  className={`px-2.5 py-1 rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    mode === id
                      ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] font-medium'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <form onSubmit={handleGenerate} className="flex flex-col sm:flex-row gap-2.5">
          <input
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            placeholder="Describe a page to generate (e.g., accessible pricing page with dark/light toggle)..."
            className="flex-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-input)] px-3.5 h-10 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-secondary)]"
          />
          <button
            type="submit"
            disabled={loading || !aiPrompt.trim()}
            className="inline-flex items-center justify-center gap-2 px-4 h-10 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-secondary)] disabled:opacity-50 text-white text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
            Generate Page
          </button>
        </form>
        {error && (
          <div className="flex items-center gap-2 text-xs text-red-400">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error.message}</span>
          </div>
        )}
      </div>

      {/* Editor + Sandboxed Preview */}
      <div className={`grid gap-6 ${mode === 'split' ? 'grid-cols-1 xl:grid-cols-2' : 'grid-cols-1'}`}>
        {(mode === 'split' || mode === 'code') && (
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden flex flex-col min-h-[500px]">
            <div className="px-4 py-2.5 border-b border-[var(--border-subtle)] text-xs font-mono text-[var(--text-secondary)]">
              index.html
            </div>
            <textarea
              value={htmlCode}
              onChange={(e) => setHtmlCode(e.target.value)}
              spellCheck={false}
              className="flex-1 p-4 bg-[var(--bg-input)] font-mono text-xs leading-relaxed text-[var(--text-primary)] focus:outline-none resize-none min-h-[460px]"
            />
          </div>
        )}

        {(mode === 'split' || mode === 'preview') && (
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden flex flex-col min-h-[500px]">
            <div className="px-4 py-2.5 border-b border-[var(--border-subtle)] flex items-center justify-between text-xs font-mono text-[var(--text-secondary)]">
              <span>Sandboxed Preview · {viewport}</span>
              <span className="text-[var(--text-muted)]">Isolated iframe</span>
            </div>
            <div className="flex-1 bg-[var(--bg-elevated)] p-3 flex justify-center overflow-auto">
              <iframe
                title="Web Studio Live Preview"
                sandbox="allow-scripts"
                srcDoc={htmlCode}
                className={`${previewWidthClass} h-full min-h-[460px] rounded-lg border border-[var(--border-strong)] bg-white`}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
