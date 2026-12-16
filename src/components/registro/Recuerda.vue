<template>
  <aside v-if="items.length" class="rc" aria-label="Recuerda">
    <p class="rc-head">Recuerda <span class="rc-note">· no pasa al texto</span></p>
    <ul class="rc-list">
      <li v-for="(t, i) in items" :key="i">{{ t }}</li>
    </ul>
  </aside>
</template>

<script setup lang="ts">
/** Avisos fijos de consulta. Nunca se incluyen en el texto final. */
defineProps<{ items: string[] }>();
</script>

<style scoped>
.rc {
  border: 1px solid rgba(245, 158, 11, 0.35);
  border-left: 3px solid var(--neon-orange);
  border-radius: var(--radius-card);
  background: rgba(245, 158, 11, 0.06);
  padding: 0.5rem 0.7rem 0.6rem;
}
.rc-head {
  margin: 0 0 0.35rem;
  font-family: var(--font-display);
  font-weight: 700;
  font-size: 0.8rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--neon-glow);
}
.rc-note { font-weight: 500; letter-spacing: 0.04em; text-transform: none; color: rgba(251, 191, 36, 0.6); }
.rc-list { margin: 0; padding-left: 0; display: flex; flex-direction: column; gap: 0.25rem; }
.rc-list li { margin: 0; font-size: 0.8rem; line-height: 1.4; color: rgba(228, 239, 248, 0.85); }
.rc-list li::before { color: var(--neon-orange); }
</style>
