import { Type } from '@sinclair/typebox';

// Loose body schema — validates common required fields only.
// Process-specific field validation is performed in the route handler.
export const QrGenerateBodySchema = Type.Object(
  {
    process: Type.String({ minLength: 1 }),
    ref: Type.String({ minLength: 1 }),
    exp: Type.Integer()
  },
  { additionalProperties: true }
);

export const QrGenerateResponseSchema = Type.Object({
  url: Type.String()
});

export const ErrorResponseSchema = Type.Object({
  error: Type.String()
});
