export type ProcessType = 'form-scan' | 'kiosk-verification';

export interface BasePayload {
  process: ProcessType;
  ref: string;
  exp: number;
  iat?: number;
}

export interface FormScanPayload extends BasePayload {
  process: 'form-scan';
}

export interface KioskPayload extends BasePayload {
  process: 'kiosk-verification';
  airport: string;
  location: string;
  kiosk_id: string;
  qr_instance_id: string;
}

export type QrPayload = FormScanPayload | KioskPayload;
