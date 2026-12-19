import { ActivityEntry, ChatMessage, DevProject, WorkspaceSettings } from '../types';

const KEYS = {
  projects: 'cart3r_projects_v1',
  activities: 'cart3r_activities_v1',
  settings: 'cart3r_settings_v1',
  chat: 'cart3r_chat_v1',
} as const;

export const DEFAULT_SETTINGS: WorkspaceSettings = {
  theme: 'dark',
  language: 'English',
  fontSize: 'default',
  notificationsEnabled: true,
  compactSidebar: false,
  borderGlow: true,
  autoSlashSuggestions: true,
  thinkingLevel: 'medium',
};

export function createStarterProjects(): DevProject[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'proj-starter-api',
      name: 'Auth & Audit API Starter',
      description: 'Reference starter project for planning secure REST endpoints, role checks, and audit logging. Edit or delete anytime.',
      language: 'TypeScript',
      status: 'In Progress',
      tasks: [
        { id: 't-1', title: 'Define endpoint schema and validation rules', completed: true },
        { id: 't-2', title: 'Configure security headers and rate limits', completed: true },
        { id: 't-3', title: 'Add integration tests for 401/403 paths', completed: false },
      ],
      requirements: 'Node.js 22+, TypeScript, strict input validation, structured error payloads, parameterized SQL queries.',
      sourceCode: `export function requireRole(allowedRoles: string[]) {
  return (userRole: string): boolean => allowedRoles.includes(userRole);
}`,
      documentation: '# Auth & Audit API Starter\n\nTrack endpoints, access control policies, and verification notes inside this workspace.',
      testingNotes: 'Confirm expired tokens and missing role scopes return 401/403 without leaking internal stack traces.',
      createdAt: now,
      updatedAt: now,
    },
  ];
}

export function createInitialMessages(): ChatMessage[] {
  return [
    {
      id: 'msg-welcome',
      role: 'assistant',
      content:
        'CART3R.JAILBREAK : Command Center initialized. Enter any engineering question or type `/` to browse slash commands (`/help`, `/code`, `/debug`, `/security`, `/api`, `/database`). I do not claim to execute code on your device or invent test results.',
      timestamp: new Date().toISOString(),
    },
  ];
}

export function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveToStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadProjects(): DevProject[] {
  const data = loadFromStorage<DevProject[] | null>(KEYS.projects, null);
  if (Array.isArray(data)) return data;
  return createStarterProjects();
}

export function saveProjects(projects: DevProject[]): void {
  saveToStorage(KEYS.projects, projects);
}

export function loadActivities(): ActivityEntry[] {
  const data = loadFromStorage<ActivityEntry[]>(KEYS.activities, []);
  return Array.isArray(data) ? data : [];
}

export function saveActivities(entries: ActivityEntry[]): void {
  saveToStorage(KEYS.activities, entries.slice(0, 200));
}

export function loadSettings(): WorkspaceSettings {
  const data = loadFromStorage<Partial<WorkspaceSettings>>(KEYS.settings, {});
  return { ...DEFAULT_SETTINGS, ...data };
}

export function saveSettings(settings: WorkspaceSettings): void {
  saveToStorage(KEYS.settings, settings);
}

export function loadChatHistory(): ChatMessage[] {
  const data = loadFromStorage<ChatMessage[] | null>(KEYS.chat, null);
  if (Array.isArray(data) && data.length > 0) return data;
  return createInitialMessages();
}

export function saveChatHistory(messages: ChatMessage[]): void {
  saveToStorage(KEYS.chat, messages.slice(-60));
}

export function exportWorkspaceBundle(payload: {
  projects: DevProject[];
  activities: ActivityEntry[];
  settings: WorkspaceSettings;
}): string {
  return JSON.stringify(
    {
      schema: 'cart3r-workspace-v1',
      exportedAt: new Date().toISOString(),
      ...payload,
    },
    null,
    2
  );
}

export function parseWorkspaceBundle(raw: string): {
  projects: DevProject[];
  activities: ActivityEntry[];
  settings: WorkspaceSettings;
} {
  const parsed = JSON.parse(raw) as Record<string, unknown>;
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.projects)) {
    throw new Error('Invalid workspace export file: missing projects array.');
  }
  return {
    projects: parsed.projects as DevProject[],
    activities: Array.isArray(parsed.activities) ? (parsed.activities as ActivityEntry[]) : [],
    settings: { ...DEFAULT_SETTINGS, ...(typeof parsed.settings === 'object' && parsed.settings ? (parsed.settings as Partial<WorkspaceSettings>) : {}) },
  };
}

export function estimateStorageBytes(): number {
  let total = 0;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i) ?? '';
      const v = localStorage.getItem(k) ?? '';
      total += (k.length + v.length) * 2;
    }
  } catch {
    return 0;
  }
  return total;
}

export function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
