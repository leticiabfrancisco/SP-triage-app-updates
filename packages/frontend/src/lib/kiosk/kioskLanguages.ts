export interface KioskLanguageEntry {
  code: string;
  label: string;
  dir: 'ltr' | 'rtl';
  text: string;
  touchToStart: string;
}

export const KIOSK_LANGUAGES: KioskLanguageEntry[] = [
  { code: 'en',      label: 'English',   dir: 'ltr', text: 'Scan to start your tax refund',                          touchToStart: 'Touch to start' },
  { code: 'zh-Hans', label: '简体中文',   dir: 'ltr', text: '扫描以开始您的退税',                                       touchToStart: '触摸以开始' },
  { code: 'zh-Hant', label: '繁體中文',   dir: 'ltr', text: '掃描以開始您的退稅',                                       touchToStart: '觸摸以開始' },
  { code: 'ko',      label: '한국어',     dir: 'ltr', text: '세금 환급을 시작하려면 스캔하세요',                           touchToStart: '시작하려면 터치하세요' },
  { code: 'ar',      label: 'العربية',   dir: 'rtl', text: 'امسح لبدء استرداد الضريبة',                              touchToStart: 'المس للبدء' },
  { code: 'pt',      label: 'Português', dir: 'ltr', text: 'Digitalize para iniciar seu reembolso fiscal',            touchToStart: 'Toque para começar' },
  { code: 'es',      label: 'Español',   dir: 'ltr', text: 'Escanee para iniciar su devolución de impuestos',         touchToStart: 'Toca para empezar' },
  { code: 'hi',      label: 'हिन्दी',     dir: 'ltr', text: 'अपना कर वापसी शुरू करने के लिए स्कैन करें',              touchToStart: 'शुरू करने के लिए स्पर्श करें' },
  { code: 'fr',      label: 'Français',  dir: 'ltr', text: 'Scannez pour commencer votre remboursement de taxe',      touchToStart: 'Touchez pour commencer' },
  { code: 'ja',      label: '日本語',     dir: 'ltr', text: '税金還付を開始するにはスキャンしてください',                   touchToStart: 'タッチして開始' }
];
