import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/svelte';
import ScanError from '$lib/components/ScanError.svelte';
import { t } from '$lib/i18n/messages';

describe('ScanError.svelte', () => {
  it('renders correct error message for permission error type', () => {
    const { container } = render(ScanError, {
      props: { lang: 'en', errorType: 'permission', recoverable: true, onRetry: vi.fn() },
    });
    expect(container.textContent).toContain(t('en', 'error.permission'));
  });

  it('renders retry button when recoverable is true', () => {
    const { container } = render(ScanError, {
      props: { lang: 'en', errorType: 'permission', recoverable: true, onRetry: vi.fn() },
    });
    expect(container.querySelector('button')).not.toBeNull();
  });

  it('does NOT render retry button when recoverable is false', () => {
    const { container } = render(ScanError, {
      props: { lang: 'en', errorType: 'engine-error', recoverable: false, onRetry: undefined },
    });
    expect(container.querySelector('button')).toBeNull();
  });

  it('retry button calls onRetry when clicked', async () => {
    const onRetry = vi.fn();
    const { container } = render(ScanError, {
      props: { lang: 'en', errorType: 'permission', recoverable: true, onRetry },
    });
    const button = container.querySelector('button') as HTMLButtonElement;
    button.click();
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('renders error.engine-error message for engine-error type (no retry)', () => {
    const { container } = render(ScanError, {
      props: { lang: 'en', errorType: 'engine-error', recoverable: false, onRetry: undefined },
    });
    expect(container.textContent).toContain(t('en', 'error.engine-error'));
    expect(container.querySelector('button')).toBeNull();
  });
});
