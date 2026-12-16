<template>
  <div class="nf" :class="{ 'nf--warn': outOfRange }">
    <label class="nf-label" :for="id">
      {{ label }}
      <span v-if="badge !== undefined && badge !== null" class="nf-badge">{{ badge }}</span>
    </label>
    <div class="nf-row">
      <button type="button" class="nf-step" :aria-label="`Restar ${step}`" @click="bump(-1)">−</button>
      <div class="nf-input-wrap">
        <input
          :id="id"
          class="nf-input"
          type="number"
          inputmode="decimal"
          autocomplete="off"
          :aria-invalid="outOfRange || undefined"
          :aria-describedby="outOfRange ? `${id}-msg` : undefined"
          :min="min"
          :max="max"
          :step="step"
          :placeholder="placeholder"
          :value="modelValue ?? ''"
          @input="onInput"
          @focus="($event.target as HTMLInputElement).select()"
        />
        <span v-if="unit" class="nf-unit">{{ unit }}</span>
      </div>
      <button type="button" class="nf-step" :aria-label="`Sumar ${step}`" @click="bump(1)">+</button>
    </div>
    <div v-if="presets?.length" class="nf-presets">
      <button
        v-for="p in presets"
        :key="p"
        type="button"
        class="nf-preset"
        :class="{ 'is-on': p === modelValue }"
        @click="emit('update:modelValue', p)"
      >{{ p }}</button>
    </div>
    <p v-if="outOfRange" :id="`${id}-msg`" class="nf-msg">Valor fuera de rango habitual ({{ min }}–{{ max }}{{ unit ? ' ' + unit : '' }}) · comprobar</p>
    <p v-else-if="hint" class="nf-hint">{{ hint }}</p>
  </div>
</template>

<script setup lang="ts">
import { computed, useId } from 'vue';

const props = withDefaults(
  defineProps<{
    modelValue: number | null;
    label: string;
    unit?: string;
    min?: number;
    max?: number;
    step?: number;
    placeholder?: string;
    hint?: string;
    presets?: number[];
    badge?: string | number | null;
  }>(),
  { step: 1 },
);
const emit = defineEmits<{ (e: 'update:modelValue', v: number | null): void }>();

const id = `nf-${useId()}`;

const outOfRange = computed(() => {
  const v = props.modelValue;
  if (v === null || v === undefined || Number.isNaN(v)) return false;
  return (props.min !== undefined && v < props.min) || (props.max !== undefined && v > props.max);
});

function onInput(e: Event) {
  const raw = (e.target as HTMLInputElement).value.replace(',', '.');
  if (raw === '') return emit('update:modelValue', null);
  const n = Number(raw);
  emit('update:modelValue', Number.isFinite(n) ? n : null);
}

function bump(dir: 1 | -1) {
  const base = props.modelValue ?? props.min ?? 0;
  let next = +(base + dir * props.step).toFixed(4);
  if (props.min !== undefined && next < props.min) next = props.min;
  emit('update:modelValue', next);
}
</script>

<style scoped>
.nf { display: flex; flex-direction: column; gap: 0.4rem; min-width: 0; }
.nf-label {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.85rem;
  font-weight: 600;
  letter-spacing: 0.06em;
}
.nf-badge {
  margin-left: auto;
  font-family: var(--font-mono);
  font-size: 0.85rem;
  text-transform: none;
  letter-spacing: 0;
  color: var(--neon-glow);
  background: rgba(245, 158, 11, 0.1);
  border: 1px solid rgba(245, 158, 11, 0.3);
  border-radius: 6px;
  padding: 0 0.45rem;
}
.nf-row { display: flex; gap: 0.4rem; align-items: stretch; }
.nf-step {
  flex-shrink: 0;
  width: 48px;
  border-radius: var(--radius-default);
  border: 1px solid rgba(45, 156, 219, 0.3);
  background: rgba(45, 156, 219, 0.08);
  color: var(--color-subtitle);
  font-size: 1.35rem;
  line-height: 1;
  cursor: pointer;
  touch-action: manipulation;
}
.nf-step:hover { background: rgba(45, 156, 219, 0.2); color: #fff; }
.nf-input-wrap { position: relative; flex: 1; min-width: 0; }
.nf-input {
  text-align: center;
  font-family: var(--font-mono);
  font-size: 1.2rem;
  padding-right: 2.75rem;
  padding-left: 2.75rem;
}
.nf-unit {
  position: absolute;
  right: 0.75rem;
  top: 50%;
  transform: translateY(-50%);
  font-size: 0.78rem;
  color: rgba(228, 239, 248, 0.45);
  pointer-events: none;
}
.nf--warn .nf-input { border-color: #f59e0b; }
.nf-msg { margin: 0; font-size: 0.75rem; color: #fbbf24; }
.nf-hint { margin: 0; font-size: 0.75rem; color: rgba(228, 239, 248, 0.45); }
.nf-presets { display: flex; flex-wrap: wrap; gap: 0.3rem; }
.nf-preset {
  min-width: 44px;
  min-height: 34px;
  padding: 0.2rem 0.5rem;
  border-radius: 7px;
  border: 1px solid rgba(45, 156, 219, 0.2);
  background: transparent;
  color: rgba(228, 239, 248, 0.65);
  font-family: var(--font-mono);
  font-size: 0.82rem;
  cursor: pointer;
}
.nf-preset:hover { border-color: rgba(45, 156, 219, 0.5); color: #fff; }
.nf-preset.is-on { background: rgba(45, 156, 219, 0.2); border-color: var(--color-primary); color: #fff; }
</style>
