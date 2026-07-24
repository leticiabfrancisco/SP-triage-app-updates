import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render } from '@testing-library/svelte';

vi.mock('$app/environment', () => ({ browser: true }));

vi.mock('$lib/scanbot/scanner', () => ({
  getSdk: vi.fn(),
}));

import FormScanner from '$lib/components/FormScanner.svelte';
import * as scannerModule from '$lib/scanbot/scanner';

class MediaPermissionError extends Error {
  constructor() { super('MediaPermissionError'); this.name = 'MediaPermissionError'; }
}
class UnsupportedMediaDevicesError extends Error {
  constructor() { super('UnsupportedMediaDevicesError'); this.name = 'UnsupportedMediaDevicesError'; }
}
class MediaNotAvailableError extends Error {
  constructor() { super('MediaNotAvailableError'); this.name = 'MediaNotAvailableError'; }
}
class LicenseError extends Error {
  constructor() { super('LicenseError'); this.name = 'LicenseError'; }
}

const VALID_BASE64 = 'data:image/jpeg;base64,/9j/fake';

function makeSdkWithResult(result: unknown) {
  return { UI: { createDocumentScanner: vi.fn().mockResolvedValue(result) } };
}

describe('FormScanner.svelte', () => {
  let getSdk: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.clearAllMocks();
    getSdk = vi.mocked(scannerModule.getSdk);
  });

  it('calls onError with { type: "engine-error", recoverable: false } when getSdk() throws', async () => {
    getSdk.mockRejectedValue(new Error('engine load failed'));
    const onError = vi.fn();
    render(FormScanner, { props: { lang: 'en', onError } });
    await vi.waitFor(() => expect(onError).toHaveBeenCalledWith({ type: 'engine-error', recoverable: false }));
  });

  it('calls onCaptured with base64 string when SDK returns valid result', async () => {
    const docImage = { toBase64String: vi.fn().mockResolvedValue(VALID_BASE64) };
    getSdk.mockResolvedValue(makeSdkWithResult({ pages: [{ documentImage: docImage }] }));
    const onCaptured = vi.fn();
    render(FormScanner, { props: { lang: 'en', onCaptured } });
    await vi.waitFor(() => expect(onCaptured).toHaveBeenCalledWith(expect.any(String)));
  });

  it('calls onCancelled when SDK returns null', async () => {
    getSdk.mockResolvedValue(makeSdkWithResult(null));
    const onCancelled = vi.fn();
    render(FormScanner, { props: { lang: 'en', onCancelled } });
    await vi.waitFor(() => expect(onCancelled).toHaveBeenCalled());
  });

  it('calls onCancelled (not onError) when SDK returns null', async () => {
    getSdk.mockResolvedValue(makeSdkWithResult(null));
    const onError = vi.fn();
    const onCancelled = vi.fn();
    render(FormScanner, { props: { lang: 'en', onError, onCancelled } });
    await vi.waitFor(() => expect(onCancelled).toHaveBeenCalled());
    expect(onError).not.toHaveBeenCalled();
  });

  it('calls onError with { type: "permission", recoverable: true } when SDK throws MediaPermissionError', async () => {
    const mockSdk = { UI: { createDocumentScanner: vi.fn().mockRejectedValue(new MediaPermissionError()) } };
    getSdk.mockResolvedValue(mockSdk);
    const onError = vi.fn();
    render(FormScanner, { props: { lang: 'en', onError } });
    await vi.waitFor(() => expect(onError).toHaveBeenCalledWith({ type: 'permission', recoverable: true }));
  });

  it('calls onError with { type: "unsupported", recoverable: false } when SDK throws UnsupportedMediaDevicesError', async () => {
    const mockSdk = { UI: { createDocumentScanner: vi.fn().mockRejectedValue(new UnsupportedMediaDevicesError()) } };
    getSdk.mockResolvedValue(mockSdk);
    const onError = vi.fn();
    render(FormScanner, { props: { lang: 'en', onError } });
    await vi.waitFor(() => expect(onError).toHaveBeenCalledWith({ type: 'unsupported', recoverable: false }));
  });

  it('calls onError with { type: "no-camera", recoverable: false } when SDK throws MediaNotAvailableError', async () => {
    const mockSdk = { UI: { createDocumentScanner: vi.fn().mockRejectedValue(new MediaNotAvailableError()) } };
    getSdk.mockResolvedValue(mockSdk);
    const onError = vi.fn();
    render(FormScanner, { props: { lang: 'en', onError } });
    await vi.waitFor(() => expect(onError).toHaveBeenCalledWith({ type: 'no-camera', recoverable: false }));
  });

  it('calls onError with { type: "license", recoverable: false } when SDK throws LicenseError from createDocumentScanner (US3)', async () => {
    const mockSdk = { UI: { createDocumentScanner: vi.fn().mockRejectedValue(new LicenseError()) } };
    getSdk.mockResolvedValue(mockSdk);
    const onError = vi.fn();
    const onCancelled = vi.fn();
    render(FormScanner, { props: { lang: 'en', onError, onCancelled } });
    await vi.waitFor(() => expect(onError).toHaveBeenCalledWith({ type: 'license', recoverable: false }));
    expect(onCancelled).not.toHaveBeenCalled();
  });

  it('calls onError with { type: "unknown", recoverable: true } when documentImage is null', async () => {
    const docImage = { toBase64String: vi.fn().mockResolvedValue(null) };
    getSdk.mockResolvedValue(makeSdkWithResult({ pages: [{ documentImage: docImage }] }));
    const onError = vi.fn();
    render(FormScanner, { props: { lang: 'en', onError } });
    await vi.waitFor(() => expect(onError).toHaveBeenCalledWith({ type: 'unknown', recoverable: true }));
  });
});

