import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, Copy, Check, RotateCcw, Send, Square, Terminal } from 'lucide-react';
import { SLASH_COMMANDS } from '../../data/knowledge';
import { ChatMessage, CommandDefinition, WorkspaceSettings } from '../../types';
import { MarkdownRenderer } from '../MarkdownRenderer';

interface CommandConsoleViewProps {
  messages: ChatMessage[];
  isStreaming: boolean;
  onSend: (input: string) => void;
  onStop: () => void;
  onReset: () => void;
  onRunCommand: (cmd: CommandDefinition) => void;
  onSaveCodeToProject: (code: string, lang: string) => void;
  settings: WorkspaceSettings;
  prefillInput?: string;
  onClearPrefill?: () => void;
}

export function CommandConsoleView({
  messages,
  isStreaming,
  onSend,
  onStop,
  onReset,
  onRunCommand,
  onSaveCodeToProject,
  settings,
  prefillInput,
  onClearPrefill,
}: CommandConsoleViewProps) {
  const [input, setInput] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isStreaming]);

  useEffect(() => {
    if (prefillInput) {
      setInput(prefillInput);
      onClearPrefill?.();
      textareaRef.current?.focus();
    }
  }, [prefillInput, onClearPrefill]);

  const showSlashList =
    settings.autoSlashSuggestions && input.startsWith('/') && !input.includes(' ');
  const slashMatches = showSlashList
    ? SLASH_COMMANDS.filter((c) => c.command.startsWith(input.toLowerCase()))
    : [];

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isStreaming) return;
    setInput('');
    onSend(trimmed);
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-8.5rem)] min-h-[520px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden">
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-[var(--border-subtle)] shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <Terminal className="w-4 h-4 text-[var(--accent-secondary)] shrink-0" />
          <h1 className="text-base font-display font-semibold text-[var(--text-primary)] truncate">
            Command Console
          </h1>
          <span className="hidden sm:inline text-xs text-[var(--text-muted)]">
            · Reasoning: {settings.thinkingLevel}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onSend('/help')}
            className="px-3 py-1.5 rounded-md border border-[var(--border-strong)] hover:border-[var(--accent-border)] text-xs text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            /help
          </button>
          <button
            type="button"
            onClick={() => onSend('/status')}
            className="px-3 py-1.5 rounded-md border border-[var(--border-strong)] hover:border-[var(--accent-border)] text-xs text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            /status
          </button>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[var(--border-strong)] hover:border-[var(--accent-border)] text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Message stream */}
      <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div className="flex items-center gap-2 mb-1.5 text-[11px] text-[var(--text-muted)] font-mono">
              <span>{msg.role === 'user' ? 'You' : 'CART3R.JAILBREAK'}</span>
              <span>·</span>
              <span className="tabular-nums">
                {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
              {msg.role === 'assistant' && !msg.error && (
                <button
                  type="button"
                  onClick={() => handleCopy(msg.id, msg.content)}
                  className="ml-2 inline-flex items-center gap-1 hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                >
                  {copiedId === msg.id ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                  {copiedId === msg.id ? 'Copied' : 'Copy'}
                </button>
              )}
            </div>

            {msg.error ? (
              <div className="w-full max-w-3xl rounded-lg border border-red-500/40 bg-red-500/10 p-4 text-sm">
                <div className="flex items-start gap-2.5 text-red-400 font-medium">
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>{msg.error.message}</span>
                </div>
                {msg.error.suggestion && (
                  <p className="mt-1.5 ml-6.5 text-xs text-[var(--text-secondary)]">
                    Suggested fix: {msg.error.suggestion}
                  </p>
                )}
              </div>
            ) : msg.role === 'user' ? (
              <div className="max-w-2xl rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] px-4 py-2.5 text-sm text-[var(--text-primary)] whitespace-pre-wrap">
                {msg.content}
              </div>
            ) : (
              <div className="w-full max-w-4xl rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/45 px-5 py-3.5">
                {msg.content ? (
                  <MarkdownRenderer content={msg.content} onSaveCode={onSaveCodeToProject} />
                ) : (
                  <span className="text-sm text-[var(--text-secondary)] font-mono">
                    Generating response...
                  </span>
                )}
              </div>
            )}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Slash autocomplete tray */}
      {slashMatches.length > 0 && (
        <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 max-h-44 overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
            {slashMatches.map((cmd) => (
              <button
                key={cmd.command}
                type="button"
                onClick={() => {
                  if (cmd.targetView || cmd.command === '/help' || cmd.command === '/status' || cmd.command === '/reset') {
                    setInput('');
                    onRunCommand(cmd);
                  } else {
                    setInput(`${cmd.command} `);
                    textareaRef.current?.focus();
                  }
                }}
                className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-md text-left hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
              >
                <span className="font-mono text-xs font-semibold text-[var(--accent-secondary)]">
                  {cmd.command}
                </span>
                <span className="text-xs text-[var(--text-secondary)] truncate">{cmd.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Composer */}
      <form onSubmit={handleSubmit} className="p-4 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] shrink-0">
        <div className="flex items-end gap-3">
          <textarea
            ref={textareaRef}
            rows={2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSubmit();
              }
            }}
            placeholder="Type a message or slash command (/code, /debug, /explain, /review, /security)..."
            className="flex-1 resize-none rounded-lg border border-[var(--border-strong)] bg-[var(--bg-input)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-secondary)]"
          />
          {isStreaming ? (
            <button
              type="button"
              onClick={onStop}
              className="inline-flex items-center gap-2 px-4 h-11 rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--text-primary)] text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Square className="w-4 h-4 fill-current text-[var(--accent-secondary)]" />
              Stop
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim()}
              className="inline-flex items-center gap-2 px-5 h-11 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-secondary)] disabled:opacity-45 disabled:cursor-not-allowed text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              Send
            </button>
          )}
        </div>
        <div className="mt-2 flex items-center justify-between text-[11px] text-[var(--text-muted)]">
          <span>Enter to send · Shift+Enter for new line</span>
          <span>Analysis only — never executes local commands</span>
        </div>
      </form>
    </div>
  );
}
