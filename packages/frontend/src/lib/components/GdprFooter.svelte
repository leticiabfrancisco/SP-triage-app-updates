<script lang="ts">
  const privacyUrl = import.meta.env.PUBLIC_PRIVACY_URL ?? '#privacy-policy';
  const termsUrl = import.meta.env.PUBLIC_TERMS_URL ?? '#terms-and-conditions';
</script>

<footer class="gdpr-footer">
  <nav class="gdpr-nav" aria-label="Legal links">
    <a
      href={privacyUrl}
      target="_blank"
      rel="noopener noreferrer"
      class="gdpr-link"
    >
      Privacy Policy
    </a>
    <span class="gdpr-separator" aria-hidden="true">·</span>
    <a
      href={termsUrl}
      target="_blank"
      rel="noopener noreferrer"
      class="gdpr-link"
    >
      Terms &amp; Conditions
    </a>
  </nav>
</footer>

<style>
  .gdpr-footer {
    width: 100%;
    padding: var(--space-4) var(--space-6);
    background-color: var(--color-surface);
    border-top: 1px solid var(--color-border);
    text-align: center;
  }

  .gdpr-nav {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-3);
    flex-wrap: wrap;
  }

  .gdpr-link {
    font-family: var(--font-family);
    font-size: var(--font-size-sm);
    color: var(--color-text);
    text-decoration: underline;
    transition: color 150ms ease;
  }

  .gdpr-link:hover {
    color: var(--color-text);
  }

  .gdpr-link:focus-visible {
    outline: 3px solid var(--color-text);
    outline-offset: 2px;
    border-radius: var(--radius-md);
  }

  .gdpr-separator {
    color: var(--color-text);
    opacity: 0.6;
    font-size: var(--font-size-sm);
  }
</style>
