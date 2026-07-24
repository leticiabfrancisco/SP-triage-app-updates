import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/svelte';
import ScanAlreadyScanned from '$lib/components/ScanAlreadyScanned.svelte';
import { t } from '$lib/i18n/messages';

describe('ScanAlreadyScanned.svelte', () => {
  it('renders already_scanned.title text for English', () => {
    const { container } = render(ScanAlreadyScanned, { props: { lang: 'en' } });
    expect(container.textContent).toContain(t('en', 'already_scanned.title'));
  });

  it('renders already_scanned.message text for English', () => {
    const { container } = render(ScanAlreadyScanned, { props: { lang: 'en' } });
    expect(container.textContent).toContain(t('en', 'already_scanned.message'));
  });

  it('does not render a retry button', () => {
    const { container } = render(ScanAlreadyScanned, { props: { lang: 'en' } });
    expect(container.querySelector('button')).toBeNull();
  });
});
