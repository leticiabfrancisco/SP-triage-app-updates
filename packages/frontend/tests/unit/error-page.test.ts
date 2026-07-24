import { render } from '@testing-library/svelte';
import { describe, it, expect } from 'vitest';
import ErrorPage from '../../src/routes/error/+page.svelte';

describe('Error Page', () => {
  it('renders a heading', () => {
    const { container } = render(ErrorPage, { props: {} });
    const heading = container.querySelector('h1');
    expect(heading).toBeTruthy();
  });

  it('renders a descriptive message', () => {
    const { getAllByText } = render(ErrorPage, { props: {} });
    expect(getAllByText(/link/i).length).toBeGreaterThan(0);
  });

  it('does not contain the string "JWT"', () => {
    const { container } = render(ErrorPage, { props: {} });
    expect(container.textContent).not.toMatch(/JWT/i);
  });

  it('does not contain the string "token"', () => {
    const { container } = render(ErrorPage, { props: {} });
    expect(container.textContent).not.toMatch(/\btoken\b/i);
  });

  it('does not contain numeric error codes', () => {
    const { container } = render(ErrorPage, { props: {} });
    expect(container.textContent).not.toMatch(/error\s*(code|#)\s*\d+/i);
  });

  it('does not contain stack trace patterns', () => {
    const { container } = render(ErrorPage, { props: {} });
    expect(container.textContent).not.toMatch(/at\s+\w+\s*\(/);
  });
});
