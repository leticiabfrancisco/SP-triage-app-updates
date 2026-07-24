import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';

vi.mock('$app/environment', () => ({ browser: true }));

vi.mock('$lib/i18n/messages', () => ({
  t: (_lang: string, key: string) => `${_lang}:${key}`,
}));

import ScanInstructions from '$lib/components/ScanInstructions.svelte';

describe('ScanInstructions.svelte', () => {
  it('renders all 3 tips in the correct language', () => {
    const { container } = render(ScanInstructions, { props: { lang: 'en', onStart: vi.fn() } });
    expect(container.textContent).toContain('en:instructions.tip1');
    expect(container.textContent).toContain('en:instructions.tip2');
    expect(container.textContent).toContain('en:instructions.tip3');
  });

  it('renders the Start scanning button with localised label', () => {
    render(ScanInstructions, { props: { lang: 'en', onStart: vi.fn() } });
    const button = screen.getByRole('button');
    expect(button).toBeTruthy();
    expect(button.textContent).toContain('en:instructions.start');
  });

  it('button click invokes onStart prop', async () => {
    const onStart = vi.fn();
    render(ScanInstructions, { props: { lang: 'en', onStart } });
    const button = screen.getByRole('button');
    await fireEvent.click(button);
    expect(onStart).toHaveBeenCalledTimes(1);
  });

  it('renders tips in Arabic when lang=ar', () => {
    const { container } = render(ScanInstructions, { props: { lang: 'ar', onStart: vi.fn() } });
    expect(container.textContent).toContain('ar:instructions.tip1');
    expect(container.textContent).toContain('ar:instructions.tip3');
  });

  it('button has disabled attribute when disabled prop is true', () => {
    render(ScanInstructions, { props: { lang: 'en', onStart: vi.fn(), disabled: true } });
    const button = screen.getByRole('button');
    expect(button).toHaveAttribute('disabled');
  });

  it('button does not have disabled attribute when disabled prop is false', () => {
    render(ScanInstructions, { props: { lang: 'en', onStart: vi.fn(), disabled: false } });
    const button = screen.getByRole('button');
    expect(button).not.toHaveAttribute('disabled');
  });
});
