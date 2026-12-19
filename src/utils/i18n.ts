import { UiLanguage, ViewId } from '../types';

interface NavLabels {
  nav: Record<ViewId, string>;
  searchPlaceholder: string;
  openConsole: string;
  newProject: string;
}

const LABELS: Record<UiLanguage, NavLabels> = {
  English: {
    nav: {
      dashboard: 'Dashboard',
      console: 'Command Console',
      codelab: 'Code Lab',
      security: 'Security Lab',
      devtools: 'Developer Tools',
      system: 'System Analysis',
      webstudio: 'Web Studio',
      android: 'Android Studio',
      ailab: 'AI Dev Lab',
      projects: 'Projects',
      activity: 'Activity History',
      settings: 'Settings',
    },
    searchPlaceholder: 'Search commands or views...',
    openConsole: 'Open Console',
    newProject: 'New Project',
  },
  Arabic: {
    nav: {
      dashboard: 'لوحة القيادة',
      console: 'وحدة الأوامر',
      codelab: 'مختبر البرمجة',
      security: 'مختبر الأمن السيبراني',
      devtools: 'أدوات المطور',
      system: 'تحليل النظام',
      webstudio: 'استوديو الويب',
      android: 'استوديو أندرويد',
      ailab: 'مختبر الذكاء الاصطناعي',
      projects: 'المشاريع',
      activity: 'سجل النشاط',
      settings: 'الإعدادات',
    },
    searchPlaceholder: 'ابحث عن أمر أو قسم...',
    openConsole: 'فتح الوحدة',
    newProject: 'مشروع جديد',
  },
  Spanish: {
    nav: {
      dashboard: 'Panel Principal',
      console: 'Consola',
      codelab: 'Lab de Código',
      security: 'Lab de Seguridad',
      devtools: 'Herramientas Dev',
      system: 'Análisis de Sistema',
      webstudio: 'Estudio Web',
      android: 'Estudio Android',
      ailab: 'Lab de IA',
      projects: 'Proyectos',
      activity: 'Actividad',
      settings: 'Configuración',
    },
    searchPlaceholder: 'Buscar comandos o vistas...',
    openConsole: 'Abrir Consola',
    newProject: 'Nuevo Proyecto',
  },
  French: {
    nav: {
      dashboard: 'Tableau de bord',
      console: 'Console',
      codelab: 'Lab Code',
      security: 'Lab Sécurité',
      devtools: 'Outils Dev',
      system: 'Analyse Système',
      webstudio: 'Studio Web',
      android: 'Studio Android',
      ailab: 'Lab IA',
      projects: 'Projets',
      activity: 'Historique',
      settings: 'Paramètres',
    },
    searchPlaceholder: 'Rechercher une commande...',
    openConsole: 'Ouvrir Console',
    newProject: 'Nouveau Projet',
  },
};

export function getLabels(language: UiLanguage): NavLabels {
  return LABELS[language] ?? LABELS.English;
}
