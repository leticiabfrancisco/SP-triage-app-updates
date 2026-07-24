import { Type } from '@sinclair/typebox';

export const KioskTokenQuerySchema = Type.Object({
  airport: Type.String({ minLength: 1 }),
  location: Type.String({ minLength: 1 }),
  kiosk_id: Type.String({ minLength: 1 })
});

export const KioskTokenResponseSchema = Type.Object({
  url: Type.String(),
  expiresIn: Type.Integer()
});

export const ErrorResponseSchema = Type.Object({
  error: Type.String()
});
