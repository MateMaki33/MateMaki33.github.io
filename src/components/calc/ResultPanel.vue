<template>
  <div class="score-panel rp" :class="`score-${severity}`" role="status" aria-live="polite">
    <div class="score-value rp-value">
      {{ value ?? '—' }}<small v-if="suffix && value !== null && value !== undefined">{{ suffix }}</small>
    </div>
    <div class="score-details">
      <div class="score-label">{{ label }}</div>
      <div class="score-interpretation">{{ interpretation }}</div>
      <div v-if="detail" class="rp-detail">{{ detail }}</div>
    </div>
  </div>
  <dl v-if="rows?.length" class="rp-rows">
    <div v-for="r in rows" :key="r.k" class="rp-row" :class="{ 'rp-row--hl': r.hl }">
      <dt>{{ r.k }}</dt>
      <dd>{{ r.v }}</dd>
    </div>
  </dl>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    value: string | number | null;
    label: string;
    interpretation?: string;
    detail?: string;
    suffix?: string;
    severity?: 'neutral' | 'mild' | 'moderate' | 'severe';
    rows?: { k: string; v: string; hl?: boolean }[];
  }>(),
  { severity: 'neutral' },
);
</script>

<style scoped>
.rp { margin: 0.9rem 0 0.6rem; }
.rp-value { font-variant-numeric: tabular-nums; white-space: nowrap; }
.rp-value small { margin-left: 0.15rem; }
.rp-detail {
  font-size: 0.8rem;
  color: rgba(228, 239, 248, 0.65);
  line-height: 1.35;
}
.rp-rows {
  margin: 0 0 0.7rem;
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
}
.rp-row {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.35rem 0.1rem;
  border-bottom: 1px dashed rgba(45, 156, 219, 0.14);
  font-size: 0.86rem;
}
.rp-row:last-child { border-bottom: none; }
.rp-row dt { color: rgba(228, 239, 248, 0.6); margin: 0; }
.rp-row dd {
  margin: 0;
  font-family: var(--font-mono);
  color: var(--color-text);
  text-align: right;
}
.rp-row--hl dd { color: var(--neon-glow); font-weight: 500; }
</style>
