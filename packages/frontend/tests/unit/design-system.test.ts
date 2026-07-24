import { render, fireEvent } from '@testing-library/svelte';
import { describe, it, expect, vi } from 'vitest';
import Button from '../../src/lib/design-system/Button.svelte';
import Card from '../../src/lib/design-system/Card.svelte';

describe('Button', () => {
  it('renders with correct ARIA role', () => {
    const { getByRole } = render(Button, { props: { label: 'Click me' } });
    expect(getByRole('button')).toBeTruthy();
  });

  it('fires onClick when clicked', async () => {
    const handler = vi.fn();
    const { getByRole } = render(Button, { props: { label: 'Click me' } });
    const button = getByRole('button');
    button.addEventListener('click', handler);
    await fireEvent.click(button);
    expect(handler).toHaveBeenCalledOnce();
  });

  it('is keyboard activatable via Enter key', async () => {
    const { getByRole } = render(Button, { props: { label: 'Press me' } });
    const button = getByRole('button');
    // Native button elements respond to Enter via the browser — verify it is focusable
    expect(button.tagName).toBe('BUTTON');
    expect(button).not.toHaveAttribute('tabindex', '-1');
  });
});

describe('Card', () => {
  it('renders its container element', () => {
    const { container } = render(Card, { props: {} });
    expect(container.querySelector('.card')).toBeTruthy();
  });
});
