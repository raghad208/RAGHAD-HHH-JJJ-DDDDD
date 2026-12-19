import React, { useRef } from 'react';
import { Download, RotateCcw, Upload } from 'lucide-react';
import { FontSizePreset, ThinkingLevel, UiLanguage, WorkspaceSettings } from '../../types';

interface SettingsViewProps {
  settings: WorkspaceSettings;
  onChange: (next: WorkspaceSettings) => void;
  onExportWorkspace: () => void;
  onImportWorkspace: (rawJson: string) => void;
  onResetWorkspace: () => void;
}

export function SettingsView({
  settings,
  onChange,
  onExportWorkspace,
  onImportWorkspace,
  onResetWorkspace,
}: SettingsViewProps) {
  const fileRef = useRef<HTMLInputElement>(null);

  const set = <K extends keyof WorkspaceSettings>(key: K, val: WorkspaceSettings[K]) => {
    onChange({ ...settings, [key]: val });
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImportWorkspace(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-display font-bold text-[var(--text-primary)]">
          Settings & Preferences
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Configure appearance, language, typography, notifications, command behavior, and local workspace data.
        </p>
      </div>

      {/* Appearance */}
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-5">
        <h2 className="text-base font-display font-semibold text-[var(--text-primary)]">
          Appearance & Typography
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-2">
              Theme
            </label>
            <div className="inline-flex w-full p-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)]">
              {([
                ['dark', 'Crimson Dark'],
                ['light', 'Clean Light'],
              ] as const).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => set('theme', val)}
                  className={`flex-1 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    settings.theme === val
                      ? 'bg-[var(--accent-primary)] text-white'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-2">
              Language
            </label>
            <select
              value={settings.language}
              onChange={(e) => set('language', e.target.value as UiLanguage)}
              className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-input)] px-3 h-9 text-xs text-[var(--text-primary)]"
            >
              <option value="English">English</option>
              <option value="Arabic">Arabic (RTL)</option>
              <option value="Spanish">Spanish</option>
              <option value="French">French</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-2">
              Font Size
            </label>
            <select
              value={settings.fontSize}
              onChange={(e) => set('fontSize', e.target.value as FontSizePreset)}
              className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-input)] px-3 h-9 text-xs text-[var(--text-primary)]"
            >
              <option value="compact">Compact (13px)</option>
              <option value="default">Default (14px)</option>
              <option value="comfortable">Comfortable (15.5px)</option>
            </select>
          </div>
        </div>
      </section>

      {/* Interface & Command Preferences */}
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
        <h2 className="text-base font-display font-semibold text-[var(--text-primary)]">
          Interface & Command Preferences
        </h2>

        <div className="divide-y divide-[var(--border-subtle)]">
          {([
            ['notificationsEnabled', 'In-app Notifications', 'Show toast alerts when tasks succeed or fail.'],
            ['compactSidebar', 'Compact Sidebar', 'Collapse navigation labels to icon-only width on desktop.'],
            ['borderGlow', 'Subtle Crimson Panel Glow', 'Highlight primary active panels with a restrained crimson border glow.'],
            ['autoSlashSuggestions', 'Slash Command Suggestions', 'Show command autocomplete when typing "/" in the console.'],
          ] as const).map(([key, title, desc]) => (
            <label key={key} className="py-3.5 flex items-center justify-between gap-4 cursor-pointer">
              <div>
                <div className="text-sm font-medium text-[var(--text-primary)]">{title}</div>
                <div className="text-xs text-[var(--text-secondary)]">{desc}</div>
              </div>
              <input
                type="checkbox"
                checked={settings[key]}
                onChange={(e) => set(key, e.target.checked)}
                className="w-4 h-4 accent-[#dc143c] cursor-pointer"
              />
            </label>
          ))}
        </div>

        <div className="pt-3 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-sm font-medium text-[var(--text-primary)]">Assistant Reasoning Depth</div>
            <div className="text-xs text-[var(--text-secondary)]">Balances response speed versus depth on server-side AI requests.</div>
          </div>
          <select
            value={settings.thinkingLevel}
            onChange={(e) => set('thinkingLevel', e.target.value as ThinkingLevel)}
            className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-input)] px-3 h-9 text-xs text-[var(--text-primary)] sm:w-40"
          >
            <option value="minimal">Minimal (fastest)</option>
            <option value="low">Low</option>
            <option value="medium">Medium (default)</option>
            <option value="high">High (deepest)</option>
          </select>
        </div>
      </section>

      {/* Workspace Data Management */}
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
        <h2 className="text-base font-display font-semibold text-[var(--text-primary)]">
          Workspace Configuration & Backups
        </h2>
        <p className="text-xs text-[var(--text-secondary)]">
          Export your local projects, activity history, and preferences to JSON, restore from a backup, or reset this workspace cleanly.
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={onExportWorkspace}
            className="inline-flex items-center gap-2 px-4 h-10 rounded-lg border border-[var(--border-strong)] hover:border-[var(--accent-border)] text-xs font-medium text-[var(--text-primary)] cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export Workspace JSON
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 h-10 rounded-lg border border-[var(--border-strong)] hover:border-[var(--accent-border)] text-xs font-medium text-[var(--text-primary)] cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            Import Backup
          </button>
          <input ref={fileRef} type="file" accept="application/json" onChange={handleFile} className="hidden" />
          <button
            type="button"
            onClick={onResetWorkspace}
            className="inline-flex items-center gap-2 px-4 h-10 rounded-lg border border-red-500/40 bg-red-500/10 hover:bg-red-500/20 text-xs font-medium text-red-400 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Reset Workspace
          </button>
        </div>
      </section>
    </div>
  );
}
