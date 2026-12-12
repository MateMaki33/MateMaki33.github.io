<template>
  <button
    type="button"
    role="checkbox"
    :aria-checked="modelValue"
    class="ct"
    :class="[{ 'is-on': modelValue, 'is-disabled': disabled }, `tone-${tone}`]"
    :disabled="disabled"
    @click="emit('update:modelValue', !modelValue)"
  >
    <span class="ct-box" aria-hidden="true">{{ modelValue ? '✓' : '' }}</span>
    <span class="ct-text">
      <span class="ct-main">{{ label }}</span>
      <span v-if="sub" class="ct-sub">{{ sub }}</span>
    </span>
    <span v-if="points !== undefined" class="ct-pts">{{ points }}</span>
  </button>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    modelValue: boolean;
    label: string;
    sub?: string;
    points?: string | number;
    tone?: 'info' | 'warn' | 'bad';
    disabled?: boolean;
  }>(),
  { tone: 'bad', disabled: false },
);
const emit = defineEmits<{ (e: 'update:modelValue', v: boolean): void }>();
</script>

<style scoped>
.ct {
  --c: #ef4444;
  display: flex;
  align-items: center;
  gap: 0.7rem;
  width: 100%;
  min-height: 52px;
  padding: 0.55rem 0.8rem;
  text-align: left;
  border-radius: 10px;
  border: 1px solid rgba(45, 156, 219, 0.2);
  background: rgba(5, 16, 30, 0.7);
  color: rgba(228, 239, 248, 0.8);
  font-family: var(--font-family);
  font-size: 0.93rem;
  line-height: 1.3;
  cursor: pointer;
  touch-action: manipulation;
  transition: background 0.12s, border-color 0.12s;
}
.ct.tone-warn { --c: #f59e0b; }
.ct.tone-info { --c: #2d9cdb; }
.ct:hover:not(:disabled) { border-color: rgba(45, 156, 219, 0.5); }
.ct.is-on {
  border-color: var(--c);
  background: color-mix(in srgb, var(--c) 14%, transparent);
  color: #fff;
}
.ct.is-disabled { opacity: 0.38; cursor: not-allowed; }
.ct-box {
  flex-shrink: 0;
  width: 24px;
  height: 24px;
  border-radius: 6px;
  border: 2px solid rgba(228, 239, 248, 0.3);
  display: grid;
  place-items: center;
  font-size: 0.85rem;
  font-weight: 700;
}
.ct.is-on .ct-box {
  background: var(--c);
  border-color: var(--c);
  color: #fff;
}
.ct-text { display: flex; flex-direction: column; gap: 0.1rem; flex: 1; min-width: 0; }
.ct-sub { font-size: 0.75rem; color: rgba(228, 239, 248, 0.5); }
.ct-pts {
  flex-shrink: 0;
  font-family: var(--font-mono);
  font-size: 0.85rem;
  color: rgba(228, 239, 248, 0.55);
}
.ct.is-on .ct-pts { color: var(--c); }
</style>
