export interface Language {
  code: string;
  label: string;
  dir: 'ltr' | 'rtl';
  initial: boolean;
}

export const LANGUAGES: Language[] = [
  { code: 'en',      label: 'English',   dir: 'ltr', initial: true  },
  { code: 'zh-Hans', label: '简体中文',   dir: 'ltr', initial: true  },
  { code: 'zh-Hant', label: '繁體中文',   dir: 'ltr', initial: true  },
  { code: 'ko',      label: '한국어',     dir: 'ltr', initial: true  },
  { code: 'ar',      label: 'العربية',   dir: 'rtl', initial: true  },
  { code: 'pt',      label: 'Português', dir: 'ltr', initial: true  },
  { code: 'es',      label: 'Español',   dir: 'ltr', initial: true  },
  { code: 'hi',      label: 'हिन्दी',     dir: 'ltr', initial: true  },
  { code: 'fr',      label: 'Français',  dir: 'ltr', initial: false },
  { code: 'ja',      label: '日本語',     dir: 'ltr', initial: false },
];

export const VALID_PROCESSES = ['form-scan', 'kiosk-verification'] as const;
export type ValidProcess = typeof VALID_PROCESSES[number];
