<script lang="ts">
  // Card is a simple container — no props required beyond the default slot
</script>

<div class="card">
  <slot />
</div>

<style>
  .card {
    background-color: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    padding: var(--space-6);
  }
</style>
