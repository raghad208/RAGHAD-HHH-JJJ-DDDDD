import React, { useState } from 'react';
import {
  ArrowRight,
  Bot,
  Code2,
  Cpu,
  FolderKanban,
  Globe,
  Send,
  Shield,
  Smartphone,
  Terminal,
  Wrench,
} from 'lucide-react';
import { SLASH_COMMANDS } from '../../data/knowledge';
import { ActivityEntry, CommandDefinition, DevProject, ServerHealth, ViewId } from '../../types';

interface DashboardViewProps {
  projects: DevProject[];
  activities: ActivityEntry[];
  health: ServerHealth | null;
  onNavigate: (view: ViewId) => void;
  onQuickPrompt: (input: string) => void;
  onRunCommand: (cmd: CommandDefinition) => void;
}

const MODULES: Array<{
  view: ViewId;
  title: string;
  description: string;
  meta: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { view: 'codelab', title: 'Code Lab', description: 'Generate, explain, debug, refactor, and document code across languages.', meta: '13 languages · 8 frameworks', icon: Code2 },
  { view: 'security', title: 'Cybersecurity Lab', description: 'Authorized defensive education, HTTP/header inspectors, IP calculator, and reports.', meta: '13 guides · 9 tools', icon: Shield },
  { view: 'devtools', title: 'Developer Tools', description: 'Dedicated planners for APIs, databases, UI layouts, reviews, bugs, and docs.', meta: '8 engineering tools', icon: Wrench },
  { view: 'webstudio', title: 'Web Dev Studio', description: 'Build responsive HTML/CSS/JS interfaces with live sandboxed previews.', meta: '3 starters · live preview', icon: Globe },
  { view: 'android', title: 'Android Dev Studio', description: 'Kotlin, Flutter, offline storage, API clients, and release APK guidance.', meta: '9 mobile blueprints', icon: Smartphone },
  { view: 'ailab', title: 'AI Development Lab', description: 'Architecture patterns, RAG workflows, prompt testing, and model engineering.', meta: '8 study tracks', icon: Bot },
  { view: 'system', title: 'System Analysis', description: 'Real browser environment metrics alongside OS and network guides.', meta: 'Sandbox-safe diagnostics', icon: Cpu },
  { view: 'projects', title: 'Project Management', description: 'Manage requirements, tasks, source code, documentation, and testing notes.', meta: 'Local workspace storage', icon: FolderKanban },
];

export function DashboardView({
  projects,
  activities,
  health,
  onNavigate,
  onQuickPrompt,
  onRunCommand,
}: DashboardViewProps) {
  const [commandInput, setCommandInput] = useState('');

  const openTasks = projects.reduce(
    (sum, p) => sum + p.tasks.filter((t) => !t.completed).length,
    0
  );
  const completedTasks = projects.reduce(
    (sum, p) => sum + p.tasks.filter((t) => t.completed).length,
    0
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = commandInput.trim();
    if (!trimmed) return;
    setCommandInput('');
    onQuickPrompt(trimmed);
  };

  return (
    <div className="space-y-8">
      {/* Primary Command Center Hero */}
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 lg:p-8 active-accent-panel">
        <div className="max-w-3xl space-y-3">
          <div className="text-xs font-mono text-[var(--accent-secondary)]">
            CART3R.JAILBREAK
            <span className="text-[var(--text-muted)] mx-2">·</span>
            <span className="text-[var(--text-secondary)]">
              {health ? (health.aiConfigured ? `AI connected (${health.model})` : 'AI key required in Secrets') : 'Checking server...'}
            </span>
          </div>
          <h1 className="text-3xl lg:text-4xl font-display font-bold tracking-tight text-[var(--text-primary)] [text-wrap:balance]">
            Developer Command Center
          </h1>
          <p className="text-sm lg:text-base text-[var(--text-secondary)] leading-relaxed max-w-2xl">
            One workspace for software engineering, code review, authorized cybersecurity education, architecture planning, and local project tracking.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 flex flex-col sm:flex-row gap-3 max-w-3xl">
          <div className="flex-1 flex items-center gap-2.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-input)] px-3.5 h-11 focus-within:border-[var(--accent-secondary)]">
            <Terminal className="w-4 h-4 text-[var(--accent-secondary)] shrink-0" />
            <input
              value={commandInput}
              onChange={(e) => setCommandInput(e.target.value)}
              placeholder="Ask CART3R.JAILBREAK or enter a command (/help, /code, /debug, /security)..."
              className="flex-1 bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none min-w-0"
            />
          </div>
          <button
            type="submit"
            disabled={!commandInput.trim()}
            className="inline-flex items-center justify-center gap-2 px-5 h-11 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-secondary)] disabled:opacity-45 disabled:cursor-not-allowed text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            Send Command
          </button>
        </form>

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[var(--text-secondary)]">
          <span>Quick commands:</span>
          {['/help', '/code', '/debug', '/security', '/api', '/database', '/status'].map((cmdStr) => {
            const def = SLASH_COMMANDS.find((c) => c.command === cmdStr);
            if (!def) return null;
            return (
              <button
                key={cmdStr}
                type="button"
                onClick={() => onRunCommand(def)}
                className="font-mono text-[var(--text-primary)] hover:text-[var(--accent-secondary)] underline underline-offset-4 decoration-[var(--border-strong)] hover:decoration-[var(--accent-secondary)] transition-colors cursor-pointer"
              >
                {cmdStr}
              </button>
            );
          })}
        </div>
      </section>

      {/* Real Workspace Summary Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Workspace summary">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <div className="text-xs text-[var(--text-secondary)]">Saved Projects</div>
          <div className="mt-2 text-2xl font-display font-semibold tabular-nums text-[var(--text-primary)]">
            {projects.length}
          </div>
          <div className="mt-1 text-xs text-[var(--text-muted)]">Stored locally</div>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <div className="text-xs text-[var(--text-secondary)]">Open Tasks</div>
          <div className="mt-2 text-2xl font-display font-semibold tabular-nums text-[var(--text-primary)]">
            {openTasks}
          </div>
          <div className="mt-1 text-xs text-[var(--text-muted)]">{completedTasks} completed</div>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <div className="text-xs text-[var(--text-secondary)]">Slash Commands</div>
          <div className="mt-2 text-2xl font-display font-semibold tabular-nums text-[var(--text-primary)]">
            {SLASH_COMMANDS.length}
          </div>
          <div className="mt-1 text-xs text-[var(--text-muted)]">Active in console</div>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <div className="text-xs text-[var(--text-secondary)]">Activity Entries</div>
          <div className="mt-2 text-2xl font-display font-semibold tabular-nums text-[var(--text-primary)]">
            {activities.length}
          </div>
          <div className="mt-1 text-xs text-[var(--text-muted)]">Session & history</div>
        </div>
      </section>

      {/* Modules Grid */}
      <section>
        <div className="flex items-end justify-between gap-4 mb-4">
          <h2 className="text-lg font-display font-semibold text-[var(--text-primary)]">
            Workspaces & Laboratories
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('console')}
            className="text-xs font-medium text-[var(--accent-secondary)] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Open full console
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {MODULES.map(({ view, title, description, meta, icon: Icon }) => (
            <button
              key={view}
              type="button"
              onClick={() => onNavigate(view)}
              className="group text-left rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--accent-border)] p-5 transition-colors flex flex-col justify-between cursor-pointer"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <Icon className="w-5 h-5 text-[var(--accent-secondary)]" />
                  <ArrowRight className="w-4 h-4 text-[var(--text-muted)] group-hover:text-[var(--text-primary)] group-hover:translate-x-0.5 transition-all" />
                </div>
                <h3 className="text-base font-display font-semibold text-[var(--text-primary)]">
                  {title}
                </h3>
                <p className="mt-1.5 text-xs text-[var(--text-secondary)] leading-relaxed">
                  {description}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-[var(--border-subtle)] text-[11px] font-mono text-[var(--text-muted)]">
                {meta}
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Bottom Split: Command Directory + Recent Activity */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between">
            <h2 className="text-base font-display font-semibold text-[var(--text-primary)]">
              Command Directory
            </h2>
            <span className="text-xs font-mono text-[var(--text-muted)] tabular-nums">
              {SLASH_COMMANDS.length} commands
            </span>
          </div>
          <div className="max-h-[340px] overflow-y-auto divide-y divide-[var(--border-subtle)]">
            {SLASH_COMMANDS.map((cmd) => (
              <div
                key={cmd.command}
                className="px-5 py-3 flex items-center justify-between gap-4 hover:bg-[var(--bg-elevated)]/60 transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-xs font-semibold text-[var(--accent-secondary)] whitespace-nowrap">
                      {cmd.command}
                    </span>
                    <span className="text-xs font-medium text-[var(--text-primary)] truncate">
                      {cmd.label}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5 truncate">
                    {cmd.description}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onRunCommand(cmd)}
                  className="px-3 py-1.5 rounded-md border border-[var(--border-strong)] hover:border-[var(--accent-border)] text-xs text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Run
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between">
            <h2 className="text-base font-display font-semibold text-[var(--text-primary)]">
              Recent Activity
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('activity')}
              className="text-xs text-[var(--accent-secondary)] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              View all
            </button>
          </div>
          {activities.length === 0 ? (
            <div className="p-8 text-center text-sm text-[var(--text-secondary)] flex-1 flex flex-col items-center justify-center">
              <p>No workspace activity recorded yet.</p>
              <button
                type="button"
                onClick={() => onNavigate('codelab')}
                className="mt-3 px-4 py-2 rounded-lg border border-[var(--border-strong)] hover:border-[var(--accent-border)] text-xs font-medium text-[var(--text-primary)] cursor-pointer"
              >
                Open Code Lab
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)] max-h-[340px] overflow-y-auto">
              {activities.slice(0, 7).map((entry) => (
                <div key={entry.id} className="px-5 py-3">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-[var(--text-primary)] truncate">
                      {entry.action}
                    </span>
                    <span className="font-mono text-[11px] text-[var(--text-muted)] shrink-0 tabular-nums">
                      {new Date(entry.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <div className="mt-0.5 text-xs text-[var(--text-secondary)] truncate">
                    {entry.category} · {entry.detail}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
