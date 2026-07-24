import { Type } from '@sinclair/typebox';

export const SessionExchangeBodySchema = Type.Object({
  token: Type.String({ minLength: 1 })
});

export const SessionExchangeResponseSchema = Type.Object({
  token: Type.String()
});

export const ErrorResponseSchema = Type.Object({
  error: Type.String()
});
