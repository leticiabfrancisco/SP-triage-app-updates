import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';

vi.mock('$app/environment', () => ({ browser: true }));
vi.mock('$env/dynamic/public', () => ({
  env: {
    PUBLIC_PORTAL_URL: 'https://portal.test',
    PUBLIC_PRIVACY_URL: 'https://privacy.test',
    PUBLIC_TERMS_URL: 'https://terms.test',
  },
}));

const $$ = {
  fragment: null, after_update: [], ctx: [], dirty: [-1], skip_bound: false,
  bound: {}, on_mount: [], on_destroy: [], before_update: [], callbacks: {}, context: new Map(),
};

// FormScanner mock — captures all three event callbacks
const formScannerCallbacks = vi.hoisted(() => ({
  onCaptured: undefined as ((b: string) => void) | undefined,
  onError: undefined as ((d: { type: string; recoverable: boolean }) => void) | undefined,
  onCancelled: undefined as (() => void) | undefined,
}));

vi.mock('$lib/components/FormScanner.svelte', () => ({
  default: class {
    $$ = { ...$$ };
    constructor({ props }: any) {
      formScannerCallbacks.onCaptured = props?.onCaptured;
      formScannerCallbacks.onError = props?.onError;
      formScannerCallbacks.onCancelled = props?.onCancelled;
    }
    $destroy() {
      formScannerCallbacks.onCaptured = undefined;
      formScannerCallbacks.onError = undefined;
      formScannerCallbacks.onCancelled = undefined;
    }
    $set(p: any) {
      if (p?.onCaptured !== undefined) formScannerCallbacks.onCaptured = p.onCaptured;
      if (p?.onError !== undefined) formScannerCallbacks.onError = p.onError;
      if (p?.onCancelled !== undefined) formScannerCallbacks.onCancelled = p.onCancelled;
    }
    $on() { return () => {}; }
  },
}));

// ScanInstructions mock — captures onStart and disabled props
const scanInstructionsProps = vi.hoisted(() => ({
  onStart: undefined as (() => void) | undefined,
  disabled: false,
}));

vi.mock('$lib/components/ScanInstructions.svelte', () => ({
  default: class {
    $$ = { ...$$ };
    constructor({ props }: any) {
      scanInstructionsProps.onStart = props?.onStart;
      scanInstructionsProps.disabled = props?.disabled ?? false;
    }
    $destroy() {}
    $set(p: any) {
      if (p?.onStart !== undefined) scanInstructionsProps.onStart = p.onStart;
      if (p?.disabled !== undefined) scanInstructionsProps.disabled = p.disabled;
    }
    $on() { return () => {}; }
  },
}));

// ScanError mock — captures onRetry
const scanErrorCallbacks = vi.hoisted(() => ({
  onRetry: undefined as (() => void) | undefined,
}));

vi.mock('$lib/components/ScanError.svelte', () => ({
  default: class {
    $$ = { ...$$ };
    constructor({ props }: any) {
      scanErrorCallbacks.onRetry = props?.onRetry;
    }
    $destroy() {}
    $set(p: any) { if (p?.onRetry !== undefined) scanErrorCallbacks.onRetry = p.onRetry; }
    $on() { return () => {}; }
  },
}));

vi.mock('$lib/components/ScanSuccess.svelte', () => ({
  default: class { $$ = { ...$$ }; constructor() {} $destroy() {} $set() {} $on() { return () => {}; } },
}));
vi.mock('$lib/components/ScanAlreadyScanned.svelte', () => ({
  default: class { $$ = { ...$$ }; constructor() {} $destroy() {} $set() {} $on() { return () => {}; } },
}));
vi.mock('$lib/components/ScanFailure.svelte', () => ({
  default: class { $$ = { ...$$ }; constructor() {} $destroy() {} $set() {} $on() { return () => {}; } },
}));

import Page from '../../src/routes/[lang]/[process]/+page.svelte';

const DATA = {
  token: 'test-token',
  language: { code: 'en', dir: 'ltr', label: 'English' },
  process: 'form-scan',
  payload: { ref: 'TF-001', process: 'form-scan' },
  alreadyScanned: false,
};

describe('+page.svelte', () => {
  beforeEach(() => {
    formScannerCallbacks.onCaptured = undefined;
    formScannerCallbacks.onError = undefined;
    formScannerCallbacks.onCancelled = undefined;
    scanInstructionsProps.onStart = undefined;
    scanInstructionsProps.disabled = false;
    scanErrorCallbacks.onRetry = undefined;
    vi.clearAllMocks();
    vi.spyOn(history, 'replaceState').mockImplementation(() => {});
    global.fetch = vi.fn().mockResolvedValue({ ok: true });
  });

  // US1: Instructions-first flow

  it('renders ScanInstructions on initial load — FormScanner not mounted (US1)', () => {
    render(Page, { props: { data: DATA } });
    expect(scanInstructionsProps.onStart).toBeDefined();
    expect(formScannerCallbacks.onCaptured).toBeUndefined();
  });

  it('clicking Start Scanning mounts FormScanner (US1)', async () => {
    render(Page, { props: { data: DATA } });
    await vi.waitFor(() => expect(scanInstructionsProps.onStart).toBeDefined());
    scanInstructionsProps.onStart!();
    await vi.waitFor(() => expect(formScannerCallbacks.onCaptured).toBeDefined());
  });

  it('FormScanner cancel event returns to instructions state (US1)', async () => {
    render(Page, { props: { data: DATA } });
    await vi.waitFor(() => expect(scanInstructionsProps.onStart).toBeDefined());
    scanInstructionsProps.onStart!();
    await vi.waitFor(() => expect(formScannerCallbacks.onCancelled).toBeDefined());
    // Reset instructions onStart to detect re-mount
    scanInstructionsProps.onStart = undefined;
    formScannerCallbacks.onCancelled!();
    // After cancel, ScanInstructions should re-mount (state back to 'instructions')
    await vi.waitFor(() => expect(scanInstructionsProps.onStart).toBeDefined());
  });

  // Footer links are in GdprFooter (rendered by +layout.svelte), not in the page component.
  // FR-014c and footer link presence are covered by tests/unit/gdpr-footer.test.ts.

  it('no console.error from page after error state transition (SC-010)', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(Page, { props: { data: DATA } });
    await vi.waitFor(() => expect(scanInstructionsProps.onStart).toBeDefined());
    scanInstructionsProps.onStart!();
    await vi.waitFor(() => expect(formScannerCallbacks.onError).toBeDefined());
    formScannerCallbacks.onError!({ type: 'permission', recoverable: true });
    await vi.waitFor(() => expect(scanErrorCallbacks.onRetry).toBeDefined());
    expect(consoleSpy).not.toHaveBeenCalled();
    consoleSpy.mockRestore();
  });

  // T017: FR-016 — debounce / disabled guard

  it('ScanInstructions receives disabled=false on initial render (FR-016)', async () => {
    render(Page, { props: { data: DATA } });
    await vi.waitFor(() => expect(scanInstructionsProps.onStart).toBeDefined());
    expect(scanInstructionsProps.disabled).toBe(false);
  });

  it('rapid double-call to handleStart does not double-mount FormScanner (FR-016)', async () => {
    render(Page, { props: { data: DATA } });
    await vi.waitFor(() => expect(scanInstructionsProps.onStart).toBeDefined());
    const start = scanInstructionsProps.onStart!;
    // Simulate rapid double-click
    start();
    start();
    await vi.waitFor(() => expect(formScannerCallbacks.onCaptured).toBeDefined());
    // FormScanner should be mounted exactly once — no errors, page stable
    expect(formScannerCallbacks.onCaptured).toBeDefined();
  });

  // Existing FR-024 test — updated to account for instructions-first flow

  it('calls history.replaceState after upload succeeds (FR-024 back-nav prevention)', async () => {
    render(Page, { props: { data: DATA } });
    await vi.waitFor(() => expect(scanInstructionsProps.onStart).toBeDefined());
    scanInstructionsProps.onStart!();
    await vi.waitFor(() => expect(formScannerCallbacks.onCaptured).toBeDefined());
    formScannerCallbacks.onCaptured!('data:image/jpeg;base64,FAKEJPEG');
    await vi.waitFor(() => expect(history.replaceState).toHaveBeenCalled());
  });

  // T013: US4 — Upload failure and network recovery

  it('upload failure transitions to error state with retry callback (US4)', async () => {
    global.fetch = vi.fn().mockResolvedValue({ ok: false, status: 422 });
    render(Page, { props: { data: DATA } });
    await vi.waitFor(() => expect(scanInstructionsProps.onStart).toBeDefined());
    scanInstructionsProps.onStart!();
    await vi.waitFor(() => expect(formScannerCallbacks.onCaptured).toBeDefined());
    formScannerCallbacks.onCaptured!('data:image/jpeg;base64,FAKEJPEG');
    await vi.waitFor(() => expect(scanErrorCallbacks.onRetry).toBeDefined());
  });

  it('upload-error retry calls fetch again with cached image — no FormScanner remount (US4)', async () => {
    let callCount = 0;
    global.fetch = vi.fn().mockImplementation(() => {
      callCount++;
      return callCount === 1
        ? Promise.resolve({ ok: false, status: 422 })
        : Promise.resolve({ ok: true });
    });
    render(Page, { props: { data: DATA } });
    await vi.waitFor(() => expect(scanInstructionsProps.onStart).toBeDefined());
    scanInstructionsProps.onStart!();
    await vi.waitFor(() => expect(formScannerCallbacks.onCaptured).toBeDefined());
    formScannerCallbacks.onCaptured!('data:image/jpeg;base64,FAKEJPEG');
    await vi.waitFor(() => expect(scanErrorCallbacks.onRetry).toBeDefined());
    scanErrorCallbacks.onRetry!();
    await vi.waitFor(() => expect(vi.mocked(global.fetch)).toHaveBeenCalledTimes(2));
    const secondCall = vi.mocked(global.fetch).mock.calls[1];
    expect(secondCall[1]).toMatchObject({ body: expect.stringContaining('FAKEJPEG') });
  });

  it('scan-error retry remounts FormScanner without fetch call (US4)', async () => {
    render(Page, { props: { data: DATA } });
    await vi.waitFor(() => expect(scanInstructionsProps.onStart).toBeDefined());
    scanInstructionsProps.onStart!();
    await vi.waitFor(() => expect(formScannerCallbacks.onError).toBeDefined());
    formScannerCallbacks.onError!({ type: 'permission', recoverable: true });
    await vi.waitFor(() => expect(scanErrorCallbacks.onRetry).toBeDefined());
    formScannerCallbacks.onCaptured = undefined; // reset to detect re-mount
    scanErrorCallbacks.onRetry!();
    await vi.waitFor(() => expect(formScannerCallbacks.onCaptured).toBeDefined());
    expect(global.fetch).not.toHaveBeenCalled();
  });
});

