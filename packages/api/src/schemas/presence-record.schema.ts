import { Type } from '@sinclair/typebox';

export const PresenceRecordBodySchema = Type.Object({
  airport: Type.String({ minLength: 1 }),
  kiosk_id: Type.String({ minLength: 1 }),
  location: Type.String({ minLength: 1 }),
  qr_instance_id: Type.String({ minLength: 1 })
});

export const PresenceRecordResponseSchema = Type.Object({
  recorded: Type.Boolean()
});

export const ErrorResponseSchema = Type.Object({
  error: Type.String()
});
