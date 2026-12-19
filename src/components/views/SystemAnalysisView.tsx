import React, { useEffect, useState } from 'react';
import { AlertCircle, Cpu, Loader2, RefreshCw } from 'lucide-react';
import { SYSTEM_ANALYSIS_GUIDES } from '../../data/knowledge';
import { ActivityCategory, ServerHealth, WorkspaceSettings } from '../../types';
import { ApiErrorInfo, runToolRequest } from '../../utils/api';
import { estimateStorageBytes } from '../../utils/storage';
import { MarkdownRenderer } from '../MarkdownRenderer';

interface SystemAnalysisViewProps {
  settings: WorkspaceSettings;
  health: ServerHealth | null;
  onRefreshHealth: () => void;
  onLogActivity: (category: ActivityCategory, action: string, detail: string) => void;
}

interface BrowserFacts {
  platform: string;
  language: string;
  online: boolean;
  cores: string;
  memory: string;
  screen: string;
  viewport: string;
  timezone: string;
  userAgent: string;
  localStorageBytes: number;
  quotaText: string;
}

function readBrowserFacts(quotaText: string): BrowserFacts {
  const nav = navigator as Navigator & { deviceMemory?: number };
  return {
    platform: nav.platform || 'Not exposed by browser',
    language: nav.language || 'Unknown',
    online: nav.onLine,
    cores: typeof nav.hardwareConcurrency === 'number' ? `${nav.hardwareConcurrency} logical cores` : 'Not exposed',
    memory: typeof nav.deviceMemory === 'number' ? `~${nav.deviceMemory} GB (capped estimate)` : 'Not exposed by browser',
    screen: `${window.screen.width} × ${window.screen.height} (${window.devicePixelRatio || 1}x DPR)`,
    viewport: `${window.innerWidth} × ${window.innerHeight}`,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Unknown',
    userAgent: nav.userAgent,
    localStorageBytes: estimateStorageBytes(),
    quotaText,
  };
}

export function SystemAnalysisView({
  settings,
  health,
  onRefreshHealth,
  onLogActivity,
}: SystemAnalysisViewProps) {
  const [facts, setFacts] = useState<BrowserFacts>(() => readBrowserFacts('Checking...'));
  const [selectedGuideId, setSelectedGuideId] = useState<string | null>(null);
  const [output, setOutput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiErrorInfo | null>(null);

  const refreshSpecs = async () => {
    let quotaText = 'Not exposed by browser';
    if (navigator.storage && typeof navigator.storage.estimate === 'function') {
      try {
        const est = await navigator.storage.estimate();
        const usedMb = ((est.usage ?? 0) / (1024 * 1024)).toFixed(2);
        const quotaMb = ((est.quota ?? 0) / (1024 * 1024)).toFixed(0);
        quotaText = `${usedMb} MB used of ~${quotaMb} MB browser origin quota`;
      } catch {
        quotaText = 'Unavailable';
      }
    }
    setFacts(readBrowserFacts(quotaText));
    onRefreshHealth();
  };

  useEffect(() => {
    refreshSpecs();
  }, []);

  const handleOpenGuide = async (guideId: string, title: string, prompt: string) => {
    setSelectedGuideId(guideId);
    setLoading(true);
    setError(null);
    setOutput('');
    try {
      const res = await runToolRequest({
        task: `System Analysis — ${title}`,
        prompt,
        language: settings.language,
        thinkingLevel: settings.thinkingLevel,
        context: 'Educational system analysis',
      });
      setOutput(res.output);
      onLogActivity('System', `Studied ${title}`, 'Educational guide generated');
    } catch (err) {
      const ex = err as Error & ApiErrorInfo;
      setError({ message: ex.message, suggestion: ex.suggestion });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-[var(--text-primary)]">
            System Information & Analysis
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Displays only real values explicitly exposed by your web browser and this app server. No hidden hardware, local filesystem, or running process access is claimed.
          </p>
        </div>
        <button
          type="button"
          onClick={refreshSpecs}
          className="inline-flex items-center gap-2 px-4 h-9 rounded-lg border border-[var(--border-strong)] hover:border-[var(--accent-border)] text-xs font-medium text-[var(--text-primary)] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh Snapshot
        </button>
      </div>

      {/* Real Browser & Server Snapshot */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <div className="flex items-center gap-2 mb-4">
            <Cpu className="w-4 h-4 text-[var(--accent-secondary)]" />
            <h2 className="text-base font-display font-semibold text-[var(--text-primary)]">
              Browser Sandbox Environment
            </h2>
          </div>
          <dl className="divide-y divide-[var(--border-subtle)] text-xs">
            {[
              ['Platform Hint', facts.platform],
              ['Browser Language', facts.language],
              ['Connection State', facts.online ? 'Online' : 'Offline'],
              ['CPU Concurrency', facts.cores],
              ['Device Memory Hint', facts.memory],
              ['Screen Resolution', facts.screen],
              ['Active Viewport', facts.viewport],
              ['Timezone', facts.timezone],
              ['Local Workspace Storage', `${(facts.localStorageBytes / 1024).toFixed(2)} KB`],
              ['Origin Storage Estimate', facts.quotaText],
            ].map(([label, val]) => (
              <div key={label} className="py-2.5 flex items-baseline justify-between gap-4">
                <dt className="text-[var(--text-secondary)] shrink-0">{label}</dt>
                <dd className="font-mono tabular-nums text-[var(--text-primary)] text-right break-all">{val}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-3 pt-3 border-t border-[var(--border-subtle)] text-[11px] font-mono text-[var(--text-muted)] break-all">
            User-Agent: {facts.userAgent}
          </div>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <h2 className="text-base font-display font-semibold text-[var(--text-primary)] mb-4">
            Backend Server Snapshot
          </h2>
          {health ? (
            <dl className="divide-y divide-[var(--border-subtle)] text-xs">
              {[
                ['Service', health.service],
                ['API Status', health.status],
                ['AI Model', health.model],
                ['AI Key Configured', health.aiConfigured ? 'Yes (server-side)' : 'Missing — set in Secrets'],
                ['Node Runtime', health.nodeVersion],
                ['Snapshot Timestamp', new Date(health.timestamp).toLocaleString()],
              ].map(([label, val]) => (
                <div key={label} className="py-2.5 flex items-baseline justify-between gap-4">
                  <dt className="text-[var(--text-secondary)] shrink-0">{label}</dt>
                  <dd className="font-mono tabular-nums text-[var(--text-primary)] text-right">{val}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="text-xs text-[var(--text-secondary)]">Server health data is currently unavailable.</p>
          )}
          <div className="mt-4 pt-4 border-t border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] leading-relaxed">
            Because web applications run inside a browser sandbox, CART3R.JAILBREAK cannot inspect your BIOS, disk serials, private files, GPU temperature, or running desktop processes.
          </div>
        </div>
      </div>

      {/* Educational System Guides */}
      <div className="space-y-4">
        <h2 className="text-lg font-display font-semibold text-[var(--text-primary)]">
          Educational System Analysis & Troubleshooting Guides
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {SYSTEM_ANALYSIS_GUIDES.map((g) => {
            const active = selectedGuideId === g.id;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => handleOpenGuide(g.id, g.title, g.prompt)}
                className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                  active
                    ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] text-[var(--text-primary)]'
                }`}
              >
                <div className="text-sm font-medium">{g.title}</div>
                <div className="mt-1 text-xs text-[var(--text-muted)]">Generate troubleshooting guide</div>
              </button>
            );
          })}
        </div>

        {(loading || error || output) && (
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
            {loading && (
              <div className="flex items-center gap-2 text-sm text-[var(--text-secondary)] font-mono">
                <Loader2 className="w-4 h-4 animate-spin text-[var(--accent-secondary)]" />
                Generating guide...
              </div>
            )}
            {!loading && error && (
              <div className="flex items-start gap-2 text-sm text-red-400">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{error.message}</span>
              </div>
            )}
            {!loading && !error && output && <MarkdownRenderer content={output} />}
          </div>
        )}
      </div>
    </div>
  );
}
