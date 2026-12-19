import React, { useMemo, useState } from 'react';
import { Download, Search, Trash2 } from 'lucide-react';
import { ActivityCategory, ActivityEntry } from '../../types';
import { downloadTextFile } from '../../utils/storage';

interface ActivityViewProps {
  activities: ActivityEntry[];
  onClear: () => void;
}

const CATEGORIES: Array<'All' | ActivityCategory> = [
  'All',
  'Command',
  'Code Lab',
  'Security',
  'Dev Tools',
  'System',
  'Web Studio',
  'Android',
  'AI Lab',
  'Projects',
  'Settings',
];

export function ActivityView({ activities, onClear }: ActivityViewProps) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'All' | ActivityCategory>('All');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activities.filter((a) => {
      if (category !== 'All' && a.category !== category) return false;
      if (!q) return true;
      return (
        a.action.toLowerCase().includes(q) ||
        a.detail.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q)
      );
    });
  }, [activities, search, category]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-[var(--text-primary)]">
            Activity History
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Chronological log of commands, security inspections, generated blueprints, and project updates stored locally.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={activities.length === 0}
            onClick={() => downloadTextFile('cart3r-activity-log.json', JSON.stringify(activities, null, 2), 'application/json')}
            className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-lg border border-[var(--border-strong)] hover:border-[var(--accent-border)] disabled:opacity-40 text-xs font-medium text-[var(--text-primary)] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export JSON
          </button>
          <button
            type="button"
            disabled={activities.length === 0}
            onClick={onClear}
            className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-lg border border-[var(--border-strong)] hover:border-red-500/60 disabled:opacity-40 text-xs font-medium text-[var(--text-secondary)] hover:text-red-400 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear Log
          </button>
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-3">
        <div className="flex items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 h-10 md:w-80">
          <Search className="w-4 h-4 text-[var(--text-muted)]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search activity log..."
            className="flex-1 bg-transparent text-sm text-[var(--text-primary)] focus:outline-none"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value as 'All' | ActivityCategory)}
          className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 h-10 text-sm text-[var(--text-primary)] md:w-52"
        >
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-sm text-[var(--text-secondary)]">
            No recorded activity matches the current filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-[var(--bg-elevated)] text-[var(--text-secondary)]">
                <tr>
                  <th className="py-3 px-4 font-medium">Timestamp</th>
                  <th className="py-3 px-4 font-medium">Module</th>
                  <th className="py-3 px-4 font-medium">Action</th>
                  <th className="py-3 px-4 font-medium">Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {filtered.map((entry) => (
                  <tr key={entry.id} className="hover:bg-[var(--bg-elevated)]/40">
                    <td className="py-3 px-4 font-mono tabular-nums text-[var(--text-muted)] whitespace-nowrap">
                      {new Date(entry.timestamp).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 font-mono text-[var(--accent-secondary)] whitespace-nowrap">
                      {entry.category}
                    </td>
                    <td className="py-3 px-4 font-medium text-[var(--text-primary)] whitespace-nowrap">
                      {entry.action}
                    </td>
                    <td className="py-3 px-4 text-[var(--text-secondary)] max-w-md truncate">
                      {entry.detail}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
