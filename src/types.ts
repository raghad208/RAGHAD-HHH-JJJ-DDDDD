export type ViewId =
  | 'dashboard'
  | 'console'
  | 'codelab'
  | 'security'
  | 'devtools'
  | 'system'
  | 'webstudio'
  | 'android'
  | 'ailab'
  | 'projects'
  | 'activity'
  | 'settings';

export type ThemeMode = 'dark' | 'light';
export type UiLanguage = 'English' | 'Arabic' | 'Spanish' | 'French';
export type FontSizePreset = 'compact' | 'default' | 'comfortable';
export type ThinkingLevel = 'minimal' | 'low' | 'medium' | 'high';

export type ProjectStatus = 'Planning' | 'In Progress' | 'Testing' | 'Completed';

export interface ProjectTask {
  id: string;
  title: string;
  completed: boolean;
}

export interface DevProject {
  id: string;
  name: string;
  description: string;
  language: string;
  status: ProjectStatus;
  tasks: ProjectTask[];
  requirements: string;
  sourceCode: string;
  documentation: string;
  testingNotes: string;
  createdAt: string;
  updatedAt: string;
}

export type ActivityCategory =
  | 'Command'
  | 'Code Lab'
  | 'Security'
  | 'Dev Tools'
  | 'System'
  | 'Web Studio'
  | 'Android'
  | 'AI Lab'
  | 'Projects'
  | 'Settings';

export interface ActivityEntry {
  id: string;
  category: ActivityCategory;
  action: string;
  detail: string;
  timestamp: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  command?: string;
  timestamp: string;
  error?: {
    message: string;
    suggestion?: string;
  };
}

export interface WorkspaceSettings {
  theme: ThemeMode;
  language: UiLanguage;
  fontSize: FontSizePreset;
  notificationsEnabled: boolean;
  compactSidebar: boolean;
  borderGlow: boolean;
  autoSlashSuggestions: boolean;
  thinkingLevel: ThinkingLevel;
}

export interface ToastItem {
  id: string;
  kind: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}

export interface CommandDefinition {
  command: string;
  label: string;
  description: string;
  category: 'Navigation' | 'Engineering' | 'Security' | 'Platforms' | 'Workspace';
  targetView?: ViewId;
  promptTemplate?: string;
}

export interface ServerHealth {
  status: string;
  service: string;
  model: string;
  aiConfigured: boolean;
  nodeVersion: string;
  timestamp: string;
}
