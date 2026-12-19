import React, { useMemo, useState } from 'react';
import { CheckSquare, Download, Plus, Search, Square, Trash2 } from 'lucide-react';
import { PROGRAMMING_LANGUAGES } from '../../data/knowledge';
import { ActivityCategory, DevProject, ProjectStatus } from '../../types';
import { downloadTextFile } from '../../utils/storage';

interface ProjectsViewProps {
  projects: DevProject[];
  onCreateProject: (project: DevProject) => void;
  onUpdateProject: (project: DevProject) => void;
  onDeleteProject: (id: string) => void;
  onLogActivity: (category: ActivityCategory, action: string, detail: string) => void;
  onNotify: (kind: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

const STATUSES: ProjectStatus[] = ['Planning', 'In Progress', 'Testing', 'Completed'];

export function ProjectsView({
  projects,
  onCreateProject,
  onUpdateProject,
  onDeleteProject,
  onLogActivity,
  onNotify,
}: ProjectsViewProps) {
  const [selectedId, setSelectedId] = useState<string | null>(projects[0]?.id ?? null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | ProjectStatus>('All');
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newLang, setNewLang] = useState('TypeScript');
  const [newTaskText, setNewTaskText] = useState('');
  const [activeTab, setActiveTab] = useState<'overview' | 'code' | 'docs' | 'testing'>('overview');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      if (statusFilter !== 'All' && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.language.toLowerCase().includes(q)
      );
    });
  }, [projects, search, statusFilter]);

  const activeProject = projects.find((p) => p.id === selectedId) ?? filtered[0] ?? null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const now = new Date().toISOString();
    const created: DevProject = {
      id: `proj-${Date.now()}`,
      name: newName.trim(),
      description: newDesc.trim() || 'No description yet.',
      language: newLang,
      status: 'Planning',
      tasks: [],
      requirements: '',
      sourceCode: '',
      documentation: `# ${newName.trim()}\n\nAdd architecture and setup notes here.`,
      testingNotes: '',
      createdAt: now,
      updatedAt: now,
    };
    onCreateProject(created);
    setSelectedId(created.id);
    setNewName('');
    setNewDesc('');
    setShowCreate(false);
    onNotify('success', 'Project created', created.name);
  };

  const patchProject = (patch: Partial<DevProject>) => {
    if (!activeProject) return;
    onUpdateProject({
      ...activeProject,
      ...patch,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject || !newTaskText.trim()) return;
    patchProject({
      tasks: [
        ...activeProject.tasks,
        { id: `t-${Date.now()}`, title: newTaskText.trim(), completed: false },
      ],
    });
    setNewTaskText('');
  };

  const handleExportProject = (p: DevProject) => {
    const md = [
      `# ${p.name}`,
      `- Language: ${p.language}`,
      `- Status: ${p.status}`,
      `- Updated: ${p.updatedAt}`,
      '',
      '## Description',
      p.description,
      '',
      '## Requirements',
      p.requirements || 'None recorded.',
      '',
      '## Tasks',
      ...p.tasks.map((t) => `- [${t.completed ? 'x' : ' '}] ${t.title}`),
      '',
      '## Source Code',
      '```' + p.language.toLowerCase(),
      p.sourceCode || '',
      '```',
      '',
      '## Documentation',
      p.documentation || '',
      '',
      '## Testing Notes',
      p.testingNotes || '',
    ].join('\n');
    downloadTextFile(`${p.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.md`, md, 'text/markdown');
    onLogActivity('Projects', 'Exported project', p.name);
    onNotify('success', 'Project exported as Markdown');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-[var(--text-primary)]">
            Project Management
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Organize requirements, tasks, source code, documentation, and testing notes. Saved locally in your browser.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex items-center justify-center gap-2 px-4 h-10 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-secondary)] text-white text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          New Project
        </button>
      </div>

      {showCreate && (
        <form onSubmit={handleCreate} className="rounded-xl border border-[var(--accent-border)] bg-[var(--bg-surface)] p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Project name</label>
              <input
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g., Inventory API v1"
                className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-input)] px-3 h-10 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Primary language</label>
              <select
                value={newLang}
                onChange={(e) => setNewLang(e.target.value)}
                className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-input)] px-3 h-10 text-sm text-[var(--text-primary)]"
              >
                {PROGRAMMING_LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">Description</label>
            <input
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Short summary of goals and scope..."
              className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-input)] px-3 h-10 text-sm text-[var(--text-primary)]"
            />
          </div>
          <div className="flex items-center gap-3">
            <button type="submit" className="px-4 h-9 rounded-lg bg-[var(--accent-primary)] text-white text-xs font-medium cursor-pointer">
              Create Project
            </button>
            <button type="button" onClick={() => setShowCreate(false)} className="px-4 h-9 rounded-lg border border-[var(--border-strong)] text-xs text-[var(--text-secondary)] cursor-pointer">
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Search & Status filter */}
      <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
        <div className="flex items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 h-10 sm:w-80">
          <Search className="w-4 h-4 text-[var(--text-muted)]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects..."
            className="flex-1 bg-transparent text-sm text-[var(--text-primary)] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-1 p-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          {(['All', ...STATUSES] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                statusFilter === st
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* List */}
        <div className="lg:col-span-4 space-y-2.5">
          {filtered.length === 0 ? (
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 text-center text-sm text-[var(--text-secondary)]">
              No projects match your filter.
            </div>
          ) : (
            filtered.map((p) => {
              const done = p.tasks.filter((t) => t.completed).length;
              const pct = p.tasks.length > 0 ? Math.round((done / p.tasks.length) * 100) : 0;
              const isSelected = activeProject?.id === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedId(p.id)}
                  className={`w-full text-left rounded-xl border p-4 transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[var(--accent-border)] bg-[var(--accent-soft)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-display font-semibold text-[var(--text-primary)] truncate">
                      {p.name}
                    </h3>
                    <span className="text-[11px] font-mono text-[var(--text-muted)] shrink-0">
                      {p.language}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[var(--text-secondary)] line-clamp-2">{p.description}</p>
                  <div className="mt-3 flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                    <span>{p.status}</span>
                    <span className="font-mono tabular-nums">{done}/{p.tasks.length} tasks ({pct}%)</span>
                  </div>
                  <div className="mt-1.5 h-1 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                    <div className="h-full bg-[var(--accent-primary)] transition-all" style={{ width: `${pct}%` }} />
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Editor Detail */}
        <div className="lg:col-span-8">
          {!activeProject ? (
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-12 text-center text-sm text-[var(--text-secondary)]">
              Create or select a project to manage tasks, code, documentation, and testing notes.
            </div>
          ) : (
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden">
              <div className="p-5 border-b border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="flex-1 space-y-2">
                  <input
                    value={activeProject.name}
                    onChange={(e) => patchProject({ name: e.target.value })}
                    className="w-full bg-transparent text-xl font-display font-bold text-[var(--text-primary)] focus:outline-none"
                  />
                  <input
                    value={activeProject.description}
                    onChange={(e) => patchProject({ description: e.target.value })}
                    className="w-full bg-transparent text-xs text-[var(--text-secondary)] focus:outline-none"
                  />
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <select
                    value={activeProject.status}
                    onChange={(e) => patchProject({ status: e.target.value as ProjectStatus })}
                    className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-input)] px-2.5 h-9 text-xs text-[var(--text-primary)]"
                  >
                    {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                  <button
                    type="button"
                    onClick={() => handleExportProject(activeProject)}
                    title="Export Markdown"
                    className="p-2 rounded-lg border border-[var(--border-strong)] hover:border-[var(--accent-border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteProject(activeProject.id);
                      setSelectedId(null);
                      onNotify('info', 'Project deleted', activeProject.name);
                    }}
                    title="Delete project"
                    className="p-2 rounded-lg border border-[var(--border-strong)] hover:border-red-500/60 text-[var(--text-secondary)] hover:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex border-b border-[var(--border-subtle)] px-5 gap-6 text-xs overflow-x-auto">
                {([
                  ['overview', 'Tasks & Requirements'],
                  ['code', 'Source Code'],
                  ['docs', 'Documentation'],
                  ['testing', 'Testing Notes'],
                ] as const).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setActiveTab(id)}
                    className={`py-3 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                      activeTab === id
                        ? 'border-[var(--accent-secondary)] text-[var(--text-primary)] font-medium'
                        : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="p-5 space-y-5">
                {activeTab === 'overview' && (
                  <>
                    <div>
                      <label className="block text-xs font-medium text-[var(--text-primary)] mb-1.5">
                        Technical Requirements
                      </label>
                      <textarea
                        rows={3}
                        value={activeProject.requirements}
                        onChange={(e) => patchProject({ requirements: e.target.value })}
                        placeholder="List runtime constraints, dependencies, auth model, and acceptance criteria..."
                        className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-input)] p-3 text-xs text-[var(--text-primary)]"
                      />
                    </div>

                    <div className="space-y-3">
                      <div className="text-xs font-medium text-[var(--text-primary)]">
                        Tasks ({activeProject.tasks.filter((t) => t.completed).length}/{activeProject.tasks.length})
                      </div>
                      <form onSubmit={handleAddTask} className="flex gap-2">
                        <input
                          value={newTaskText}
                          onChange={(e) => setNewTaskText(e.target.value)}
                          placeholder="Add a development task..."
                          className="flex-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-input)] px-3 h-9 text-xs text-[var(--text-primary)]"
                        />
                        <button type="submit" className="px-3.5 h-9 rounded-lg bg-[var(--accent-primary)] text-white text-xs font-medium cursor-pointer">
                          Add
                        </button>
                      </form>
                      <div className="divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)] rounded-lg">
                        {activeProject.tasks.length === 0 ? (
                          <div className="p-4 text-xs text-[var(--text-muted)] text-center">No tasks yet.</div>
                        ) : (
                          activeProject.tasks.map((task) => (
                            <div key={task.id} className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                              <button
                                type="button"
                                onClick={() =>
                                  patchProject({
                                    tasks: activeProject.tasks.map((t) =>
                                      t.id === task.id ? { ...t, completed: !t.completed } : t
                                    ),
                                  })
                                }
                                className="flex items-center gap-2.5 text-left text-xs cursor-pointer min-w-0"
                              >
                                {task.completed ? (
                                  <CheckSquare className="w-4 h-4 text-[var(--accent-secondary)] shrink-0" />
                                ) : (
                                  <Square className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                                )}
                                <span className={task.completed ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-primary)]'}>
                                  {task.title}
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  patchProject({
                                    tasks: activeProject.tasks.filter((t) => t.id !== task.id),
                                  })
                                }
                                aria-label="Remove task"
                                className="text-[var(--text-muted)] hover:text-red-400 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </>
                )}

                {activeTab === 'code' && (
                  <textarea
                    rows={14}
                    spellCheck={false}
                    value={activeProject.sourceCode}
                    onChange={(e) => patchProject({ sourceCode: e.target.value })}
                    placeholder="Store project source code snippets here..."
                    className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-input)] p-3 font-mono text-xs leading-relaxed text-[var(--text-primary)]"
                  />
                )}

                {activeTab === 'docs' && (
                  <textarea
                    rows={14}
                    value={activeProject.documentation}
                    onChange={(e) => patchProject({ documentation: e.target.value })}
                    placeholder="Project Markdown documentation..."
                    className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-input)] p-3 font-mono text-xs leading-relaxed text-[var(--text-primary)]"
                  />
                )}

                {activeTab === 'testing' && (
                  <textarea
                    rows={10}
                    value={activeProject.testingNotes}
                    onChange={(e) => patchProject({ testingNotes: e.target.value })}
                    placeholder="Track manual verification steps, edge cases, and test results you actually ran..."
                    className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-input)] p-3 text-xs leading-relaxed text-[var(--text-primary)]"
                  />
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
