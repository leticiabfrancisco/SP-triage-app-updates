import { render, fireEvent } from '@testing-library/svelte';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import Page from '../../src/routes/+page.svelte';

// Mock $app/navigation so goto() is a no-op in jsdom
vi.mock('$app/navigation', () => ({ goto: vi.fn() }));

const FAKE_TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.fake.fake';

function makeData(process = 'form-scan') {
  return { token: FAKE_TOKEN, process };
}

beforeEach(() => {
  // Reset dir before each test
  document.documentElement.removeAttribute('dir');
});

describe('selectLanguage — RTL behaviour', () => {
  it('sets document.documentElement.dir to rtl when Arabic is selected', async () => {
    const { getAllByRole } = render(Page, { props: { data: makeData() } });
    // Find the Arabic button (lang="ar")
    const arBtn = getAllByRole('button').find(b => b.getAttribute('lang') === 'ar');
    expect(arBtn).toBeDefined();
    await fireEvent.click(arBtn!);
    expect(document.documentElement.getAttribute('dir')).toBe('rtl');
  });

  it('sets document.documentElement.dir to ltr when English is selected', async () => {
    document.documentElement.setAttribute('dir', 'rtl'); // start in RTL
    const { getAllByRole } = render(Page, { props: { data: makeData() } });
    const enBtn = getAllByRole('button').find(b => b.getAttribute('lang') === 'en');
    expect(enBtn).toBeDefined();
    await fireEvent.click(enBtn!);
    expect(document.documentElement.getAttribute('dir')).toBe('ltr');
  });
});
