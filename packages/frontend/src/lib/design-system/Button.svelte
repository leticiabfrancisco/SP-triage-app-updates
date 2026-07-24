<script lang="ts">
  export let label: string;
  export let variant: 'primary' | 'secondary' = 'primary';
  export let disabled = false;
</script>

<button
  class="btn btn--{variant}"
  {disabled}
  aria-disabled={disabled}
  on:click
>
  {label}
</button>

<style>
  .btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: var(--space-3) var(--space-6);
    font-family: var(--font-family);
    font-size: var(--font-size-base);
    font-weight: 600;
    border-radius: var(--radius-md);
    border: 2px solid transparent;
    cursor: pointer;
    transition: background-color 150ms ease, outline 150ms ease;
    text-decoration: none;
  }

  .btn:focus-visible {
    outline: 3px solid var(--color-text);
    outline-offset: 2px;
  }

  .btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .btn--primary {
    background-color: var(--color-text);
    color: var(--color-surface);
    border-color: var(--color-text);
  }

  .btn--primary:hover:not(:disabled) {
    background-color: var(--color-text);
    border-color: var(--color-text);
  }

  .btn--secondary {
    background-color: var(--color-surface);
    color: var(--color-text);
    border-color: var(--color-text);
  }

  .btn--secondary:hover:not(:disabled) {
    background-color: var(--color-background);
  }
</style>
