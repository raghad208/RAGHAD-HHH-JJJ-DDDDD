import React from 'react';
import {
  Activity,
  Bot,
  Code2,
  Cpu,
  FolderKanban,
  Globe,
  LayoutDashboard,
  Settings,
  Shield,
  Smartphone,
  Terminal,
  Wrench,
  X,
} from 'lucide-react';
import { UiLanguage, ViewId } from '../types';
import { getLabels } from '../utils/i18n';

interface SidebarProps {
  activeView: ViewId;
  onSelectView: (view: ViewId) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  compact: boolean;
  language: UiLanguage;
  projectCount: number;
  activityCount: number;
}

interface NavGroup {
  heading: string;
  items: Array<{ id: ViewId; icon: React.ComponentType<{ className?: string }>; count?: number }>;
}

export function Sidebar({
  activeView,
  onSelectView,
  mobileOpen,
  onCloseMobile,
  compact,
  language,
  projectCount,
  activityCount,
}: SidebarProps) {
  const labels = getLabels(language);

  const groups: NavGroup[] = [
    {
      heading: 'Workspace',
      items: [
        { id: 'dashboard', icon: LayoutDashboard },
        { id: 'console', icon: Terminal },
        { id: 'projects', icon: FolderKanban, count: projectCount },
      ],
    },
    {
      heading: 'Engineering Labs',
      items: [
        { id: 'codelab', icon: Code2 },
        { id: 'security', icon: Shield },
        { id: 'devtools', icon: Wrench },
        { id: 'system', icon: Cpu },
      ],
    },
    {
      heading: 'Studios',
      items: [
        { id: 'webstudio', icon: Globe },
        { id: 'android', icon: Smartphone },
        { id: 'ailab', icon: Bot },
      ],
    },
    {
      heading: 'System',
      items: [
        { id: 'activity', icon: Activity, count: activityCount },
        { id: 'settings', icon: Settings },
      ],
    },
  ];

  const handleNav = (id: ViewId) => {
    onSelectView(id);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex flex-col h-full bg-[var(--bg-surface)] border-r border-[var(--border-subtle)] select-none">
      <div className={`flex items-center justify-between px-4 h-16 border-b border-[var(--border-subtle)] shrink-0`}>
        <button
          type="button"
          onClick={() => handleNav('dashboard')}
          className="text-left min-w-0 cursor-pointer"
        >
          <span className="font-display font-bold tracking-wide text-[var(--text-primary)] whitespace-nowrap text-base">
            {compact ? 'C3R' : 'CART3R'}
            {!compact && <span className="text-[var(--accent-secondary)]">.JAILBREAK</span>}
          </span>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden p-2 rounded-md text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="accent-hairline shrink-0" />

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6" aria-label="Main navigation">
        {groups.map((group) => (
          <div key={group.heading}>
            {!compact && (
              <div className="px-2.5 mb-2 text-[11px] font-medium tracking-wider text-[var(--text-muted)]">
                {group.heading}
              </div>
            )}
            <ul className="space-y-1">
              {group.items.map(({ id, icon: Icon, count }) => {
                const isActive = activeView === id;
                return (
                  <li key={id}>
                    <button
                      type="button"
                      onClick={() => handleNav(id)}
                      title={compact ? labels.nav[id] : undefined}
                      className={`w-full flex items-center gap-3 rounded-lg px-2.5 py-2.5 text-sm transition-colors cursor-pointer whitespace-nowrap ${
                        isActive
                          ? 'bg-[var(--accent-soft)] text-[var(--text-primary)] border border-[var(--accent-border)] font-medium'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] border border-transparent'
                      } ${compact ? 'justify-center' : 'justify-between'}`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            isActive ? 'text-[var(--accent-secondary)]' : ''
                          }`}
                        />
                        {!compact && <span className="truncate">{labels.nav[id]}</span>}
                      </span>
                      {!compact && typeof count === 'number' && (
                        <span className="text-xs font-mono tabular-nums text-[var(--text-muted)]">
                          {count}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {!compact && (
        <div className="p-4 border-t border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
          <div className="flex items-center justify-between">
            <span>Command Palette</span>
            <kbd className="px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-mono text-[10px] text-[var(--text-secondary)]">
              Ctrl K
            </kbd>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      <aside
        className={`hidden lg:block shrink-0 h-screen sticky top-0 transition-none ${
          compact ? 'w-[72px]' : 'w-[256px]'
        }`}
      >
        {navContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-[272px] max-w-[82vw] h-full z-10">{navContent}</aside>
        </div>
      )}
    </>
  );
}
