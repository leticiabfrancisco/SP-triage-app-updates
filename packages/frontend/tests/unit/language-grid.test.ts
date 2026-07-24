import { render, fireEvent } from '@testing-library/svelte';
import { describe, it, expect, vi } from 'vitest';
import LanguageGrid from '../../src/lib/components/LanguageGrid.svelte';

describe('LanguageGrid', () => {
  it('renders exactly 8 language buttons initially', () => {
    const { getAllByRole } = render(LanguageGrid, { props: { onSelect: vi.fn() } });
    // Buttons in the grid (exclude the "Show more" toggle)
    const langButtons = getAllByRole('button').filter(
      b => b.getAttribute('lang') !== null
    );
    expect(langButtons).toHaveLength(8);
  });

  it('does not render French (fr) before Show more is tapped', () => {
    const { queryByRole } = render(LanguageGrid, { props: { onSelect: vi.fn() } });
    expect(queryByRole('button', { name: /Français/i })).toBeNull();
  });

  it('does not render Japanese (ja) before Show more is tapped', () => {
    const { queryByRole } = render(LanguageGrid, { props: { onSelect: vi.fn() } });
    expect(queryByRole('button', { name: /日本語/i })).toBeNull();
  });

  it('has a Show more toggle button that is keyboard-accessible', () => {
    const { getByRole } = render(LanguageGrid, { props: { onSelect: vi.fn() } });
    const toggle = getByRole('button', { name: /show more/i });
    expect(toggle.tagName).toBe('BUTTON');
  });

  it('shows fr and ja language buttons after tapping Show more', async () => {
    const { getByRole, getAllByRole } = render(LanguageGrid, { props: { onSelect: vi.fn() } });
    await fireEvent.click(getByRole('button', { name: /show more/i }));
    const allButtons = getAllByRole('button').filter(b => b.getAttribute('lang') !== null);
    expect(allButtons).toHaveLength(10);
    expect(getAllByRole('button', { name: /Français/i })).toHaveLength(1);
    expect(getAllByRole('button', { name: /日本語/i })).toHaveLength(1);
  });

  it('fires onSelect with the correct language from the initial grid', async () => {
    const onSelect = vi.fn();
    const { getByRole } = render(LanguageGrid, { props: { onSelect } });
    await fireEvent.click(getByRole('button', { name: /English/i }));
    expect(onSelect).toHaveBeenCalledOnce();
    expect(onSelect.mock.calls[0][0]).toMatchObject({ code: 'en' });
  });

  it('fires onSelect with the correct language from the expanded grid', async () => {
    const onSelect = vi.fn();
    const { getByRole } = render(LanguageGrid, { props: { onSelect } });
    await fireEvent.click(getByRole('button', { name: /show more/i }));
    await fireEvent.click(getByRole('button', { name: /Français/i }));
    expect(onSelect).toHaveBeenCalledOnce();
    expect(onSelect.mock.calls[0][0]).toMatchObject({ code: 'fr' });
  });
});
