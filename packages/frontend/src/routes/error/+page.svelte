<script lang="ts">
  // No props — this page is always the same regardless of error type
</script>

<main class="error-page">
  <div class="error-card">
    <h1 class="error-heading">This link is no longer valid</h1>
    <p class="error-message">
      The link you followed has expired or cannot be used.
      Please check your original document and try again, or contact support.
    </p>
  </div>
</main>

<style>
  .error-page {
    min-height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: var(--space-4);
    background-color: var(--color-background);
  }

  .error-card {
    background-color: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    padding: var(--space-8);
    max-width: 480px;
    width: 100%;
    text-align: center;
  }

  .error-heading {
    font-family: var(--font-family);
    font-size: var(--font-size-xl);
    font-weight: 700;
    color: var(--color-text);
    margin: 0 0 var(--space-4);
  }

  .error-message {
    font-family: var(--font-family);
    font-size: var(--font-size-base);
    color: var(--color-text);
    line-height: 1.6;
    margin: 0;
  }
</style>
