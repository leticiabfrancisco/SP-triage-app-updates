// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function applyScannerLocalization(config: any, lang: string): void {
  const strings = scannerStrings[lang] ?? scannerStrings['en'];
  Object.assign(config.localization, strings);
}

const scannerStrings: Record<string, Record<string, string>> = {
  en: {
    cameraTopBarTitle: 'Scan Tax-Free Form',
    cameraUserGuidanceNoDocumentFound: 'Point camera at your form',
    cameraUserGuidanceTooDark: 'Move to a brighter area',
    cameraUserGuidanceTooSmall: 'Move closer to the form',
    cameraUserGuidanceTooBig: 'Move further from the form',
    cameraUserGuidanceOkTooUnsharp: 'Hold steady',
    cameraUserGuidanceOkBadAngles: 'Straighten the form',
  },
  ar: {
    // TODO: professional translation
    cameraTopBarTitle: 'مسح النموذج المعفي من الضريبة',
    cameraUserGuidanceNoDocumentFound: 'وجّه الكاميرا نحو النموذج',
    cameraUserGuidanceTooDark: 'انتقل إلى منطقة أكثر إضاءة',
    cameraUserGuidanceTooSmall: 'اقترب من النموذج',
    cameraUserGuidanceTooBig: 'ابتعد عن النموذج',
    cameraUserGuidanceOkTooUnsharp: 'أبقِ الكاميرا ثابتة',
    cameraUserGuidanceOkBadAngles: 'قوّم النموذج',
  },
  'zh-Hans': {
    // TODO: professional translation
    cameraTopBarTitle: '扫描免税表格',
    cameraUserGuidanceNoDocumentFound: '请将相机对准表格',
    cameraUserGuidanceTooDark: '请移至较亮的地方',
    cameraUserGuidanceTooSmall: '请靠近表格',
    cameraUserGuidanceTooBig: '请远离表格',
    cameraUserGuidanceOkTooUnsharp: '请保持稳定',
    cameraUserGuidanceOkBadAngles: '请将表格摆正',
  },
  'zh-Hant': {
    // TODO: professional translation
    cameraTopBarTitle: '掃描免稅表格',
    cameraUserGuidanceNoDocumentFound: '請將相機對準表格',
    cameraUserGuidanceTooDark: '請移至較亮的地方',
    cameraUserGuidanceTooSmall: '請靠近表格',
    cameraUserGuidanceTooBig: '請遠離表格',
    cameraUserGuidanceOkTooUnsharp: '請保持穩定',
    cameraUserGuidanceOkBadAngles: '請將表格擺正',
  },
  ko: {
    // TODO: professional translation
    cameraTopBarTitle: '면세 양식 스캔',
    cameraUserGuidanceNoDocumentFound: '카메라를 양식 쪽으로 향하세요',
    cameraUserGuidanceTooDark: '더 밝은 곳으로 이동하세요',
    cameraUserGuidanceTooSmall: '양식에 더 가까이 이동하세요',
    cameraUserGuidanceTooBig: '양식에서 더 멀리 이동하세요',
    cameraUserGuidanceOkTooUnsharp: '카메라를 고정하세요',
    cameraUserGuidanceOkBadAngles: '양식을 바르게 놓으세요',
  },
  pt: {
    // TODO: professional translation
    cameraTopBarTitle: 'Escanear formulário',
    cameraUserGuidanceNoDocumentFound: 'Aponte a câmara para o formulário',
    cameraUserGuidanceTooDark: 'Mova-se para um local mais iluminado',
    cameraUserGuidanceTooSmall: 'Aproxime-se do formulário',
    cameraUserGuidanceTooBig: 'Afaste-se do formulário',
    cameraUserGuidanceOkTooUnsharp: 'Mantenha a câmara estável',
    cameraUserGuidanceOkBadAngles: 'Endireite o formulário',
  },
  es: {
    // TODO: professional translation
    cameraTopBarTitle: 'Escanear formulario',
    cameraUserGuidanceNoDocumentFound: 'Apunta la cámara al formulario',
    cameraUserGuidanceTooDark: 'Muévete a un lugar más iluminado',
    cameraUserGuidanceTooSmall: 'Acércate al formulario',
    cameraUserGuidanceTooBig: 'Aléjate del formulario',
    cameraUserGuidanceOkTooUnsharp: 'Mantén la cámara estable',
    cameraUserGuidanceOkBadAngles: 'Endereza el formulario',
  },
  hi: {
    // TODO: professional translation
    cameraTopBarTitle: 'टैक्स-फ्री फॉर्म स्कैन करें',
    cameraUserGuidanceNoDocumentFound: 'कैमरे को फॉर्म की ओर रखें',
    cameraUserGuidanceTooDark: 'अधिक रोशनी वाली जगह पर जाएं',
    cameraUserGuidanceTooSmall: 'फॉर्म के करीब जाएं',
    cameraUserGuidanceTooBig: 'फॉर्म से दूर जाएं',
    cameraUserGuidanceOkTooUnsharp: 'कैमरे को स्थिर रखें',
    cameraUserGuidanceOkBadAngles: 'फॉर्म को सीधा करें',
  },
  fr: {
    // TODO: professional translation
    cameraTopBarTitle: 'Scanner le formulaire',
    cameraUserGuidanceNoDocumentFound: 'Pointez l\'appareil photo vers le formulaire',
    cameraUserGuidanceTooDark: 'Déplacez-vous dans un endroit plus éclairé',
    cameraUserGuidanceTooSmall: 'Rapprochez-vous du formulaire',
    cameraUserGuidanceTooBig: 'Éloignez-vous du formulaire',
    cameraUserGuidanceOkTooUnsharp: 'Gardez l\'appareil photo stable',
    cameraUserGuidanceOkBadAngles: 'Redressez le formulaire',
  },
  ja: {
    // TODO: professional translation
    cameraTopBarTitle: '免税フォームをスキャン',
    cameraUserGuidanceNoDocumentFound: 'カメラをフォームに向けてください',
    cameraUserGuidanceTooDark: '明るい場所に移動してください',
    cameraUserGuidanceTooSmall: 'フォームに近づいてください',
    cameraUserGuidanceTooBig: 'フォームから離れてください',
    cameraUserGuidanceOkTooUnsharp: 'カメラを安定させてください',
    cameraUserGuidanceOkBadAngles: 'フォームをまっすぐにしてください',
  },
};
