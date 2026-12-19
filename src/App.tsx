/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Menu, Search, Terminal, X, CheckCircle2, AlertCircle, Info } from 'lucide-react';
import { CommandPalette } from './components/CommandPalette';
import { Sidebar } from './components/Sidebar';
import { ActivityView } from './components/views/ActivityView';
import { AiLabView } from './components/views/AiLabView';
import { AndroidStudioView } from './components/views/AndroidStudioView';
import { CodeLabView } from './components/views/CodeLabView';
import { CommandConsoleView } from './components/views/CommandConsoleView';
import { CyberSecurityLabView } from './components/views/CyberSecurityLabView';
import { DashboardView } from './components/views/DashboardView';
import { DeveloperToolsView } from './components/views/DeveloperToolsView';
import { ProjectsView } from './components/views/ProjectsView';
import { SettingsView } from './components/views/SettingsView';
import { SystemAnalysisView } from './components/views/SystemAnalysisView';
import { WebStudioView } from './components/views/WebStudioView';
import { SLASH_COMMANDS } from './data/knowledge';
import {
  ActivityCategory,
  ActivityEntry,
  ChatMessage,
  CommandDefinition,
  DevProject,
  ServerHealth,
  ToastItem,
  ViewId,
  WorkspaceSettings,
} from './types';
import { fetchServerHealth, streamAssistantRequest } from './utils/api';
import { getLabels } from './utils/i18n';
import {
  createInitialMessages,
  createStarterProjects,
  DEFAULT_SETTINGS,
  downloadTextFile,
  exportWorkspaceBundle,
  loadActivities,
  loadChatHistory,
  loadProjects,
  loadSettings,
  parseWorkspaceBundle,
  saveActivities,
  saveChatHistory,
  saveProjects,
  saveSettings,
} from './utils/storage';

export default function App() {
  const [activeView, setActiveView] = useState<ViewId>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [settings, setSettings] = useState<WorkspaceSettings>(() => loadSettings());
  const [projects, setProjects] = useState<DevProject[]>(() => loadProjects());
  const [activities, setActivities] = useState<ActivityEntry[]>(() => loadActivities());
  const [messages, setMessages] = useState<ChatMessage[]>(() => loadChatHistory());
  const [health, setHealth] = useState<ServerHealth | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [consolePrefill, setConsolePrefill] = useState<string>('');
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [saveSnippet, setSaveSnippet] = useState<{ code: string; lang: string } | null>(null);
  const [selectedSaveProjectId, setSelectedSaveProjectId] = useState<string>('');

  const abortRef = useRef<AbortController | null>(null);
  const labels = getLabels(settings.language);

  // Sync theme, RTL direction, font size, and subtle glow class on root
  useEffect(() => {
    const html = document.documentElement;
    if (settings.theme === 'dark') {
      html.classList.add('dark');
    } else {
      html.classList.remove('dark');
    }
    html.dir = settings.language === 'Arabic' ? 'rtl' : 'ltr';
    html.lang =
      settings.language === 'Arabic'
        ? 'ar'
        : settings.language === 'Spanish'
          ? 'es'
          : settings.language === 'French'
            ? 'fr'
            : 'en';

    html.classList.remove('font-size-compact', 'font-size-default', 'font-size-comfortable');
    html.classList.add(`font-size-${settings.fontSize}`);

    if (settings.borderGlow) {
      html.classList.add('panel-glow-enabled');
    } else {
      html.classList.remove('panel-glow-enabled');
    }

    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveProjects(projects);
  }, [projects]);

  useEffect(() => {
    saveActivities(activities);
  }, [activities]);

  useEffect(() => {
    saveChatHistory(messages);
  }, [messages]);

  const refreshHealth = useCallback(async () => {
    try {
      const data = await fetchServerHealth();
      setHealth(data);
    } catch {
      setHealth(null);
    }
  }, []);

  useEffect(() => {
    refreshHealth();
  }, [refreshHealth]);

  // Global Ctrl+K / Cmd+K shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const notify = useCallback(
    (kind: ToastItem['kind'], title: string, description?: string) => {
      if (!settings.notificationsEnabled && kind !== 'error') return;
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, kind, title, description }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4000);
    },
    [settings.notificationsEnabled]
  );

  const logActivity = useCallback((category: ActivityCategory, action: string, detail: string) => {
    setActivities((prev) => [
      {
        id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        category,
        action,
        detail,
        timestamp: new Date().toISOString(),
      },
      ...prev.slice(0, 199),
    ]);
  }, []);

  const appendAssistantLocal = useCallback((content: string, command?: string) => {
    setMessages((prev) => [
      ...prev,
      {
        id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: 'assistant',
        content,
        command,
        timestamp: new Date().toISOString(),
      },
    ]);
  }, []);

  const buildHelpMarkdown = () => {
    const lines = [
      'CART3R.JAILBREAK : Available slash commands in this Command Center:',
      '',
      ...SLASH_COMMANDS.map((c) => `- \`${c.command}\` — ${c.description}`),
      '',
      'Type any command followed by your request (for example: `/debug TypeError: Cannot read properties of undefined`), or type a normal engineering question.',
    ];
    return lines.join('\n');
  };

  const buildStatusMarkdown = async () => {
    let latest: ServerHealth | null = health;
    try {
      latest = await fetchServerHealth();
      setHealth(latest);
    } catch {
      latest = null;
    }

    return [
      'CART3R.JAILBREAK : Live workspace status snapshot:',
      '',
      `- **Assistant Identity:** CART3R.JAILBREAK`,
      `- **Server Connection:** ${latest ? `Connected (${latest.status})` : 'Unreachable'}`,
      `- **AI Model:** ${latest ? latest.model : 'Unknown'}`,
      `- **Server AI Key Configured:** ${latest ? (latest.aiConfigured ? 'Yes' : 'No — set in Settings > Secrets') : 'Unknown'}`,
      `- **Reasoning Depth:** ${settings.thinkingLevel}`,
      `- **Response Language:** ${settings.language}`,
      `- **Saved Projects:** ${projects.length}`,
      `- **Activity Entries:** ${activities.length}`,
      `- **Runtime Boundary:** Browser sandbox only; no local shell or file execution.`,
    ].join('\n');
  };

  const handleStopStreaming = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
  };

  const handleSendMessage = useCallback(
    async (rawInput: string) => {
      const trimmed = rawInput.trim();
      if (!trimmed || isStreaming) return;

      const userMsg: ChatMessage = {
        id: `msg-u-${Date.now()}`,
        role: 'user',
        content: trimmed,
        timestamp: new Date().toISOString(),
      };

      const lower = trimmed.toLowerCase();
      const firstToken = lower.split(/\s+/)[0];
      const matchedCmd = SLASH_COMMANDS.find((c) => c.command === firstToken);
      const rest = trimmed.slice(firstToken.length).trim();

      if (matchedCmd?.command === '/help') {
        setActiveView('console');
        setMessages((prev) => [...prev, userMsg]);
        appendAssistantLocal(buildHelpMarkdown(), '/help');
        logActivity('Command', '/help', 'Displayed command directory');
        return;
      }

      if (matchedCmd?.command === '/status') {
        setActiveView('console');
        setMessages((prev) => [...prev, userMsg]);
        const md = await buildStatusMarkdown();
        appendAssistantLocal(md, '/status');
        logActivity('Command', '/status', 'Checked live server status');
        return;
      }

      if (matchedCmd?.command === '/reset') {
        setConfirmResetOpen(true);
        return;
      }

      if (matchedCmd?.targetView && !rest) {
        setActiveView(matchedCmd.targetView);
        logActivity('Command', matchedCmd.command, `Navigated to ${matchedCmd.targetView}`);
        return;
      }

      setActiveView('console');
      const assistantId = `msg-a-${Date.now()}`;
      const historySnapshot = messages
        .filter((m) => !m.error && m.content.trim().length > 0)
        .slice(-10)
        .map((m) => ({ role: m.role, content: m.content }));

      setMessages((prev) => [
        ...prev,
        userMsg,
        {
          id: assistantId,
          role: 'assistant',
          content: '',
          command: matchedCmd?.command,
          timestamp: new Date().toISOString(),
        },
      ]);

      const effectivePrompt =
        matchedCmd?.promptTemplate
          ? rest
            ? `${matchedCmd.promptTemplate}${rest}`
            : `The user invoked ${matchedCmd.command}. Ask what specific problem or code they want to work on and give 3 concise example prompts.`
          : trimmed;

      logActivity(
        'Command',
        matchedCmd ? matchedCmd.command : 'Assistant query',
        trimmed.slice(0, 72)
      );

      setIsStreaming(true);
      const controller = new AbortController();
      abortRef.current = controller;

      await streamAssistantRequest(
        {
          prompt: effectivePrompt,
          history: historySnapshot,
          language: settings.language,
          thinkingLevel: settings.thinkingLevel,
          context: matchedCmd ? `Slash command ${matchedCmd.command}` : 'Command Console',
        },
        {
          onDelta: (chunk) => {
            setMessages((prev) =>
              prev.map((m) => (m.id === assistantId ? { ...m, content: m.content + chunk } : m))
            );
          },
          onDone: () => {
            setIsStreaming(false);
            abortRef.current = null;
          },
          onError: (info) => {
            setIsStreaming(false);
            abortRef.current = null;
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId
                  ? {
                      ...m,
                      content: '',
                      error: { message: info.message, suggestion: info.suggestion },
                    }
                  : m
              )
            );
            notify('error', 'Assistant error', info.message);
          },
        },
        controller.signal
      );
    },
    [
      isStreaming,
      messages,
      settings.language,
      settings.thinkingLevel,
      health,
      projects.length,
      activities.length,
      appendAssistantLocal,
      logActivity,
      notify,
    ]
  );

  const handleRunCommand = (cmd: CommandDefinition) => {
    if (cmd.targetView) {
      setActiveView(cmd.targetView);
      logActivity('Command', cmd.command, `Opened ${cmd.label}`);
      return;
    }
    if (cmd.command === '/help' || cmd.command === '/status' || cmd.command === '/reset') {
      handleSendMessage(cmd.command);
      return;
    }
    setActiveView('console');
    setConsolePrefill(`${cmd.command} `);
  };

  const handleConfirmReset = () => {
    handleStopStreaming();
    const freshProjects = createStarterProjects();
    const freshMessages = createInitialMessages();
    setProjects(freshProjects);
    setActivities([]);
    setMessages(freshMessages);
    setSettings(DEFAULT_SETTINGS);
    setConfirmResetOpen(false);
    setActiveView('dashboard');
    notify('info', 'Workspace reset', 'Default preferences and starter project restored.');
  };

  const openSaveSnippetModal = (code: string, lang: string) => {
    setSaveSnippet({ code, lang });
    setSelectedSaveProjectId(projects[0]?.id ?? '');
  };

  const handleSaveSnippetConfirm = () => {
    if (!saveSnippet) return;
    if (selectedSaveProjectId) {
      const target = projects.find((p) => p.id === selectedSaveProjectId);
      if (target) {
        const nextCode = target.sourceCode
          ? `${target.sourceCode}\n\n/* --- Added (${saveSnippet.lang}) --- */\n${saveSnippet.code}`
          : saveSnippet.code;
        setProjects((prev) =>
          prev.map((p) =>
            p.id === target.id
              ? { ...p, sourceCode: nextCode, updatedAt: new Date().toISOString() }
              : p
          )
        );
        logActivity('Projects', 'Saved code snippet', target.name);
        notify('success', 'Code saved to project', target.name);
      }
    } else {
      const now = new Date().toISOString();
      const created: DevProject = {
        id: `proj-${Date.now()}`,
        name: `Saved ${saveSnippet.lang || 'Code'} Snippet`,
        description: 'Created from Command Center code output.',
        language: saveSnippet.lang || 'TypeScript',
        status: 'Planning',
        tasks: [],
        requirements: '',
        sourceCode: saveSnippet.code,
        documentation: '',
        testingNotes: '',
        createdAt: now,
        updatedAt: now,
      };
      setProjects((prev) => [created, ...prev]);
      logActivity('Projects', 'Created project from snippet', created.name);
      notify('success', 'New project created', created.name);
    }
    setSaveSnippet(null);
  };

  return (
    <div className="min-h-screen flex bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        compact={settings.compactSidebar}
        language={settings.language}
        projectCount={projects.length}
        activityCount={activities.length}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean single-row Top Bar */}
        <header className="sticky top-0 z-30 h-16 px-4 lg:px-8 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/95 backdrop-blur flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-[var(--text-muted)] whitespace-nowrap">
                Command Center
              </span>
              <span className="hidden sm:inline text-[var(--text-muted)]">/</span>
              <span className="font-display font-semibold text-[var(--text-primary)] truncate whitespace-nowrap">
                {labels.nav[activeView]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="inline-flex items-center gap-2 px-3 h-9 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] hover:border-[var(--accent-border)] text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{labels.searchPlaceholder}</span>
              <kbd className="hidden md:inline font-mono text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                Ctrl K
              </kbd>
            </button>
            <button
              type="button"
              onClick={() => setActiveView('console')}
              className="inline-flex items-center gap-2 px-4 h-9 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-secondary)] text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Terminal className="w-3.5 h-3.5" />
              {labels.openConsole}
            </button>
          </div>
        </header>

        {/* Main View Canvas */}
        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 lg:px-8 py-6 lg:py-8">
          {activeView === 'dashboard' && (
            <DashboardView
              projects={projects}
              activities={activities}
              health={health}
              onNavigate={setActiveView}
              onQuickPrompt={handleSendMessage}
              onRunCommand={handleRunCommand}
            />
          )}

          {activeView === 'console' && (
            <CommandConsoleView
              messages={messages}
              isStreaming={isStreaming}
              onSend={handleSendMessage}
              onStop={handleStopStreaming}
              onReset={() => setConfirmResetOpen(true)}
              onRunCommand={handleRunCommand}
              onSaveCodeToProject={openSaveSnippetModal}
              settings={settings}
              prefillInput={consolePrefill}
              onClearPrefill={() => setConsolePrefill('')}
            />
          )}

          {activeView === 'codelab' && (
            <CodeLabView
              settings={settings}
              onLogActivity={logActivity}
              onSaveCodeToProject={openSaveSnippetModal}
              onNotify={notify}
            />
          )}

          {activeView === 'security' && (
            <CyberSecurityLabView
              settings={settings}
              onLogActivity={logActivity}
              onNotify={notify}
            />
          )}

          {activeView === 'devtools' && (
            <DeveloperToolsView
              settings={settings}
              onLogActivity={logActivity}
              onSaveCodeToProject={openSaveSnippetModal}
              onNotify={notify}
            />
          )}

          {activeView === 'system' && (
            <SystemAnalysisView
              settings={settings}
              health={health}
              onRefreshHealth={refreshHealth}
              onLogActivity={logActivity}
            />
          )}

          {activeView === 'webstudio' && (
            <WebStudioView
              settings={settings}
              onLogActivity={logActivity}
              onNotify={notify}
            />
          )}

          {activeView === 'android' && (
            <AndroidStudioView
              settings={settings}
              onLogActivity={logActivity}
              onSaveCodeToProject={openSaveSnippetModal}
              onNotify={notify}
            />
          )}

          {activeView === 'ailab' && (
            <AiLabView
              settings={settings}
              onLogActivity={logActivity}
              onSaveCodeToProject={openSaveSnippetModal}
            />
          )}

          {activeView === 'projects' && (
            <ProjectsView
              projects={projects}
              onCreateProject={(p) => {
                setProjects((prev) => [p, ...prev]);
                logActivity('Projects', 'Created project', p.name);
              }}
              onUpdateProject={(p) => {
                setProjects((prev) => prev.map((x) => (x.id === p.id ? p : x)));
              }}
              onDeleteProject={(id) => {
                const target = projects.find((x) => x.id === id);
                setProjects((prev) => prev.filter((x) => x.id !== id));
                if (target) logActivity('Projects', 'Deleted project', target.name);
              }}
              onLogActivity={logActivity}
              onNotify={notify}
            />
          )}

          {activeView === 'activity' && (
            <ActivityView
              activities={activities}
              onClear={() => {
                setActivities([]);
                notify('info', 'Activity log cleared');
              }}
            />
          )}

          {activeView === 'settings' && (
            <SettingsView
              settings={settings}
              onChange={(next) => {
                setSettings(next);
                logActivity('Settings', 'Updated preferences', `${next.theme} · ${next.language}`);
              }}
              onExportWorkspace={() => {
                const json = exportWorkspaceBundle({ projects, activities, settings });
                downloadTextFile('cart3r-workspace-backup.json', json, 'application/json');
                logActivity('Settings', 'Exported workspace backup', `${projects.length} projects`);
                notify('success', 'Workspace exported');
              }}
              onImportWorkspace={(raw) => {
                try {
                  const bundle = parseWorkspaceBundle(raw);
                  setProjects(bundle.projects);
                  setActivities(bundle.activities);
                  setSettings(bundle.settings);
                  logActivity('Settings', 'Imported workspace backup', `${bundle.projects.length} projects`);
                  notify('success', 'Workspace restored');
                } catch (err) {
                  notify('error', 'Import failed', (err as Error).message);
                }
              }}
              onResetWorkspace={() => setConfirmResetOpen(true)}
            />
          )}
        </main>
      </div>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onRunCommand={handleRunCommand}
        onNavigate={setActiveView}
      />

      {/* Save Snippet Modal */}
      {saveSnippet && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/75"
          role="dialog"
          aria-modal="true"
          onClick={() => setSaveSnippet(null)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-display font-semibold text-[var(--text-primary)]">
              Save Code to Project
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Append this {saveSnippet.lang || 'code'} snippet to an existing project or create a new project.
            </p>
            <select
              value={selectedSaveProjectId}
              onChange={(e) => setSelectedSaveProjectId(e.target.value)}
              className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-input)] px-3 h-10 text-sm text-[var(--text-primary)]"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.language})
                </option>
              ))}
              <option value="">+ Create new project from snippet</option>
            </select>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSaveSnippet(null)}
                className="px-4 h-9 rounded-lg border border-[var(--border-strong)] text-xs text-[var(--text-secondary)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveSnippetConfirm}
                className="px-4 h-9 rounded-lg bg-[var(--accent-primary)] text-white text-xs font-medium cursor-pointer"
              >
                Save Snippet
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Reset Modal */}
      {confirmResetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/75"
          role="dialog"
          aria-modal="true"
          onClick={() => setConfirmResetOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-display font-semibold text-[var(--text-primary)]">
              Reset Workspace?
            </h2>
            <p className="text-sm text-[var(--text-secondary)]">
              This clears console history, activity logs, custom projects, and resets preferences to defaults. Export a backup first if you want to keep your data.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="px-4 h-9 rounded-lg border border-[var(--border-strong)] text-xs text-[var(--text-secondary)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmReset}
                className="px-4 h-9 rounded-lg bg-[var(--accent-primary)] text-white text-xs font-medium cursor-pointer"
              >
                Confirm Reset
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toasts */}
      {toasts.length > 0 && (
        <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)]">
          {toasts.map((t) => (
            <div
              key={t.id}
              className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-3 shadow-lg flex items-start justify-between gap-3"
            >
              <div className="flex items-start gap-2.5 text-xs">
                {t.kind === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />}
                {t.kind === 'error' && <AlertCircle className="w-4 h-4 text-red-400 mt-0.5 shrink-0" />}
                {t.kind === 'info' && <Info className="w-4 h-4 text-[var(--accent-secondary)] mt-0.5 shrink-0" />}
                <div>
                  <div className="font-medium text-[var(--text-primary)]">{t.title}</div>
                  {t.description && <div className="text-[var(--text-secondary)] mt-0.5">{t.description}</div>}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
                aria-label="Dismiss notification"
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
