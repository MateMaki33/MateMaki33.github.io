<template>
  <fieldset class="og">
    <legend class="og-legend">
      <span class="og-label">{{ label }}</span>
      <span v-if="badge !== undefined && badge !== null" class="og-badge">{{ badge }}</span>
    </legend>
    <p v-if="hint" class="og-hint">{{ hint }}</p>
    <div class="og-grid" :class="{ 'og-grid--row': row }" role="radiogroup" :aria-label="label">
      <button
        v-for="opt in options"
        :key="String(opt.value)"
        type="button"
        role="radio"
        :aria-checked="opt.value === modelValue"
        class="og-opt"
        :class="[{ 'is-on': opt.value === modelValue }, opt.tone ? `tone-${opt.tone}` : '']"
        @click="emit('update:modelValue', opt.value)"
      >
        <span v-if="showPoints && opt.points !== undefined" class="og-pts">{{ fmtPts(opt.points) }}</span>
        <span class="og-text">
          <span class="og-main">{{ opt.label }}</span>
          <span v-if="opt.sub" class="og-sub">{{ opt.sub }}</span>
        </span>
      </button>
    </div>
  </fieldset>
</template>

<script setup lang="ts">
export interface Opt {
  value: string | number | boolean | null;
  label: string;
  sub?: string;
  points?: number | string;
  tone?: 'ok' | 'warn' | 'bad';
}

const props = withDefaults(
  defineProps<{
    label: string;
    options: Opt[];
    modelValue: Opt['value'];
    hint?: string;
    badge?: string | number | null;
    showPoints?: boolean;
    /** Opciones en fila (segmentado) en vez de lista vertical */
    row?: boolean;
    /** Mostrar signo + en puntuaciones positivas */
    signed?: boolean;
  }>(),
  { showPoints: true, row: false, signed: false },
);
const emit = defineEmits<{ (e: 'update:modelValue', v: Opt['value']): void }>();

const fmtPts = (p: number | string) =>
  typeof p === 'number' && props.signed && p > 0 ? `+${p}` : String(p);
</script>

<style scoped>
.og {
  border: none;
  margin: 0;
  padding: 0;
  min-width: 0;
}
.og-legend {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  width: 100%;
  padding: 0;
  margin-bottom: 0.45rem;
}
.og-label {
  font-family: var(--font-display);
  font-weight: 600;
  font-size: 0.85rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--color-subtitle);
}
.og-badge {
  margin-left: auto;
  font-family: var(--font-mono);
  font-size: 0.85rem;
  color: var(--neon-glow);
  background: rgba(245, 158, 11, 0.1);
  border: 1px solid rgba(245, 158, 11, 0.3);
  border-radius: 6px;
  padding: 0 0.45rem;
}
.og-hint {
  margin: -0.2rem 0 0.5rem;
  font-size: 0.78rem;
  color: rgba(228, 239, 248, 0.5);
}
.og-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 210px), 1fr));
  gap: 0.4rem;
}
.og-grid--row {
  grid-template-columns: repeat(auto-fit, minmax(80px, 1fr));
}
.og-opt {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  min-height: 48px;
  padding: 0.5rem 0.75rem;
  text-align: left;
  border-radius: 9px;
  border: 1px solid rgba(45, 156, 219, 0.2);
  background: rgba(5, 16, 30, 0.7);
  color: rgba(228, 239, 248, 0.78);
  font-family: var(--font-family);
  font-size: 0.92rem;
  line-height: 1.25;
  cursor: pointer;
  touch-action: manipulation;
  transition: background 0.12s, border-color 0.12s, color 0.12s;
}
.og-grid--row .og-opt { justify-content: center; text-align: center; }
.og-opt:hover { border-color: rgba(45, 156, 219, 0.5); color: #fff; }
.og-opt.is-on {
  background: rgba(45, 156, 219, 0.2);
  border-color: var(--color-primary);
  color: #fff;
  box-shadow: inset 0 0 0 1px var(--color-primary);
}
.og-opt.is-on.tone-ok   { background: rgba(16, 185, 129, 0.16); border-color: #10b981; box-shadow: inset 0 0 0 1px #10b981; }
.og-opt.is-on.tone-warn { background: rgba(245, 158, 11, 0.16); border-color: #f59e0b; box-shadow: inset 0 0 0 1px #f59e0b; }
.og-opt.is-on.tone-bad  { background: rgba(239, 68, 68, 0.16); border-color: #ef4444; box-shadow: inset 0 0 0 1px #ef4444; }
.og-pts {
  flex-shrink: 0;
  min-width: 1.9rem;
  height: 1.9rem;
  display: grid;
  place-items: center;
  border-radius: 7px;
  font-family: var(--font-mono);
  font-size: 0.88rem;
  background: rgba(45, 156, 219, 0.1);
  color: var(--color-subtitle);
}
.og-opt.is-on .og-pts { background: var(--color-primary); color: #021018; }
.og-opt.is-on.tone-ok .og-pts { background: #10b981; }
.og-opt.is-on.tone-warn .og-pts { background: #f59e0b; }
.og-opt.is-on.tone-bad .og-pts { background: #ef4444; color: #fff; }
.og-text { display: flex; flex-direction: column; gap: 0.1rem; min-width: 0; }
.og-sub { font-size: 0.74rem; color: rgba(228, 239, 248, 0.5); }
.og-opt.is-on .og-sub { color: rgba(228, 239, 248, 0.75); }
</style>
