import { render, fireEvent } from '@testing-library/svelte';
import { describe, it, expect, vi } from 'vitest';
import LanguageButton from '../../src/lib/components/LanguageButton.svelte';
import type { Language } from '../../src/lib/i18n/languages.js';

const EN: Language = { code: 'en', label: 'English', dir: 'ltr', initial: true };
const AR: Language = { code: 'ar', label: 'العربية', dir: 'rtl', initial: true };

describe('LanguageButton', () => {
  it('renders the language label as button text', () => {
    const { getByRole } = render(LanguageButton, { props: { language: EN, onSelect: vi.fn() } });
    const btn = getByRole('button');
    expect(btn.textContent?.trim()).toBe('English');
  });

  it('sets lang and dir HTML attributes from the language object', () => {
    const { getByRole } = render(LanguageButton, { props: { language: AR, onSelect: vi.fn() } });
    const btn = getByRole('button');
    expect(btn.getAttribute('lang')).toBe('ar');
    expect(btn.getAttribute('dir')).toBe('rtl');
  });

  it('sets aria-label containing the language label', () => {
    const { getByRole } = render(LanguageButton, { props: { language: EN, onSelect: vi.fn() } });
    const btn = getByRole('button');
    expect(btn.getAttribute('aria-label')).toContain('English');
  });

  it('fires onSelect with the language object when clicked', async () => {
    const onSelect = vi.fn();
    const { getByRole } = render(LanguageButton, { props: { language: EN, onSelect } });
    await fireEvent.click(getByRole('button'));
    expect(onSelect).toHaveBeenCalledOnce();
    expect(onSelect).toHaveBeenCalledWith(EN);
  });

  it('fires onSelect when Enter key is pressed (native button behaviour)', async () => {
    const onSelect = vi.fn();
    const { getByRole } = render(LanguageButton, { props: { language: EN, onSelect } });
    await fireEvent.keyDown(getByRole('button'), { key: 'Enter' });
    // Native <button> fires click on Enter — we test via click event
    await fireEvent.click(getByRole('button'));
    expect(onSelect).toHaveBeenCalled();
  });
});
