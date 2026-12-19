import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Search, Terminal, X } from 'lucide-react';
import { SLASH_COMMANDS } from '../data/knowledge';
import { CommandDefinition, ViewId } from '../types';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onRunCommand: (cmd: CommandDefinition) => void;
  onNavigate: (view: ViewId) => void;
}

const VIEW_ITEMS: Array<{ view: ViewId; label: string; description: string }> = [
  { view: 'dashboard', label: 'Dashboard Overview', description: 'Main command center summary and quick actions' },
  { view: 'console', label: 'Command Console', description: 'Interactive AI assistant with slash commands' },
  { view: 'codelab', label: 'Code Lab', description: '13 languages, 8 frameworks, 10 development actions' },
  { view: 'security', label: 'Cybersecurity Lab', description: 'Authorized security curriculum and 9 analysis tools' },
  { view: 'devtools', label: 'Developer Tools', description: '8 engineering tools for planning, API, DB, and reviews' },
  { view: 'system', label: 'System Analysis', description: 'Real browser info and OS/network learning guides' },
  { view: 'webstudio', label: 'Web Development Studio', description: 'Live sandboxed HTML/CSS/JS preview and builder' },
  { view: 'android', label: 'Android Development Studio', description: 'Kotlin, Flutter, architecture, and APK build guides' },
  { view: 'ailab', label: 'AI Development Lab', description: 'ML fundamentals, RAG, prompts, and AI architecture' },
  { view: 'projects', label: 'Project Management', description: 'Track projects, tasks, code, docs, and tests' },
  { view: 'activity', label: 'Activity History', description: 'Log of commands, analyses, and workspace updates' },
  { view: 'settings', label: 'Settings & Preferences', description: 'Theme, language, font size, reasoning depth, backups' },
];

export function CommandPalette({ open, onClose, onRunCommand, onNavigate }: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const q = query.trim().toLowerCase();

  const matchedCommands = useMemo(
    () =>
      SLASH_COMMANDS.filter(
        (c) =>
          !q ||
          c.command.toLowerCase().includes(q) ||
          c.label.toLowerCase().includes(q) ||
          c.description.toLowerCase().includes(q)
      ),
    [q]
  );

  const matchedViews = useMemo(
    () =>
      VIEW_ITEMS.filter(
        (v) =>
          !q ||
          v.label.toLowerCase().includes(q) ||
          v.description.toLowerCase().includes(q)
      ),
    [q]
  );

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-black/75"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
    >
      <div
        className="w-full max-w-xl rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 h-14 border-b border-[var(--border-subtle)]">
          <Search className="w-4 h-4 text-[var(--accent-secondary)] shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search slash commands (e.g. /debug) or modules..."
            className="flex-1 bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="p-1.5 rounded-md text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2 space-y-4">
          {matchedViews.length > 0 && (
            <div>
              <div className="px-3 py-1.5 text-[11px] font-medium text-[var(--text-muted)]">
                Navigate to view
              </div>
              {matchedViews.map((item) => (
                <button
                  key={item.view}
                  type="button"
                  onClick={() => {
                    onNavigate(item.view);
                    onClose();
                  }}
                  className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-left hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[var(--text-primary)] truncate">
                      {item.label}
                    </div>
                    <div className="text-xs text-[var(--text-secondary)] truncate">
                      {item.description}
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                </button>
              ))}
            </div>
          )}

          {matchedCommands.length > 0 && (
            <div>
              <div className="px-3 py-1.5 text-[11px] font-medium text-[var(--text-muted)]">
                Slash commands
              </div>
              {matchedCommands.map((cmd) => (
                <button
                  key={cmd.command}
                  type="button"
                  onClick={() => {
                    onRunCommand(cmd);
                    onClose();
                  }}
                  className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-left hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Terminal className="w-4 h-4 text-[var(--accent-secondary)] shrink-0" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-[var(--accent-secondary)]">
                          {cmd.command}
                        </span>
                        <span className="text-xs text-[var(--text-primary)] font-medium truncate">
                          {cmd.label}
                        </span>
                      </div>
                      <div className="text-xs text-[var(--text-secondary)] truncate">
                        {cmd.description}
                      </div>
                    </div>
                  </div>
                  <span className="text-[11px] text-[var(--text-muted)] shrink-0">{cmd.category}</span>
                </button>
              ))}
            </div>
          )}

          {matchedCommands.length === 0 && matchedViews.length === 0 && (
            <div className="py-10 text-center text-sm text-[var(--text-secondary)]">
              No matching commands or modules for “{query}”.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
