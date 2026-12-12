<template>
  <!-- ── Página dedicada (/escalas/[id]) ── -->
  <section v-if="standalone" class="cs-page">
    <header class="cs-head">
      <div class="cs-topline">
        <a href="/#calculadoras" class="cs-back">← Calculadoras</a>
        <button type="button" class="cs-reset-m" @click="emit('reset')">↺ Reiniciar</button>
      </div>
      <span v-if="tag" class="cs-eyebrow">{{ tag }}</span>
      <h1 class="cs-title">{{ title }}</h1>
      <p v-if="subtitle" class="cs-sub">{{ subtitle }}</p>
    </header>

    <div class="cs-layout">
      <div class="cs-inputs">
        <slot />
      </div>
      <aside class="cs-aside">
        <div class="cs-result">
          <slot name="result" />
          <div class="cs-toolbar">
            <button type="button" class="cs-tool" @click="emit('reset')">↺ Reiniciar</button>
          </div>
        </div>
        <div v-if="$slots.info" class="cs-info">
          <slot name="info" />
        </div>
      </aside>
    </div>
  </section>

  <!-- ── Botón + modal (dentro de páginas de código) ── -->
  <div v-else class="calc-wrapper">
    <button type="button" class="btn-glow calc-trigger" @click="open">
      <span v-if="tag" class="trigger-tag">{{ tag }}</span>
      {{ triggerLabel || title }}
    </button>

    <dialog ref="dlg" class="cs-dialog" @click="onBackdrop" @close="emit('close')">
      <header class="cs-dhead">
        <h2>{{ title }}</h2>
        <button type="button" class="cs-x" aria-label="Cerrar" @click="close">✕</button>
      </header>
      <p v-if="subtitle" class="cs-sub cs-sub--dlg">{{ subtitle }}</p>

      <div class="cs-dbody">
        <slot />
        <div v-if="$slots.info" class="cs-info">
          <slot name="info" />
        </div>
      </div>

      <footer class="cs-dfoot">
        <slot name="result" />
        <div class="cs-toolbar">
          <button type="button" class="cs-tool" @click="emit('reset')">↺ Reiniciar</button>
          <button type="button" class="cs-tool cs-tool--close" @click="close">Cerrar</button>
        </div>
      </footer>
    </dialog>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';

defineProps<{
  title: string;
  subtitle?: string;
  tag?: string;
  triggerLabel?: string;
  standalone?: boolean;
}>();
const emit = defineEmits<{ (e: 'reset'): void; (e: 'close'): void }>();

const dlg = ref<HTMLDialogElement | null>(null);

const open = () => {
  dlg.value?.showModal();
  if (dlg.value) dlg.value.scrollTop = 0;
};
const close = () => dlg.value?.close();

// Cerrar al tocar fuera del cuadro (sobre el backdrop)
function onBackdrop(e: MouseEvent) {
  if (e.target === dlg.value) close();
}


defineExpose({ open, close });
</script>

<style scoped>
/* ═════════ Página dedicada ═════════ */
.cs-page {
  width: 100%;
  max-width: 1040px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}
.cs-head {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}
.cs-back {
  font-family: var(--font-display);
  font-size: 0.8rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: rgba(228, 239, 248, 0.5);
  align-self: flex-start;
  padding: 0.25rem 0;
}
.cs-back:hover { color: var(--color-subtitle); }
.cs-eyebrow {
  font-family: var(--font-display);
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: #a78bfa;
}
.cs-title {
  text-align: left;
  margin: 0;
}
.cs-sub {
  margin: 0;
  font-size: 0.9rem;
  color: rgba(228, 239, 248, 0.6);
  max-width: 70ch;
}
.cs-sub--dlg { margin: -0.6rem 0 1rem; font-size: 0.84rem; }

.cs-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(280px, 360px);
  gap: 1.5rem;
  align-items: start;
}
.cs-inputs {
  display: flex;
  flex-direction: column;
  gap: 1.1rem;
  min-width: 0;
}
.cs-aside {
  position: sticky;
  top: calc(var(--nav-height) + 1rem);
  display: flex;
  flex-direction: column;
  gap: 1rem;
}
.cs-result {
  background: var(--color-card-bg);
  border: 1px solid var(--color-card-border);
  border-radius: var(--radius-card);
  padding: 0.25rem 1rem 0.9rem;
  box-shadow: var(--shadow-card);
}
.cs-info {
  font-size: 0.86rem;
  color: rgba(228, 239, 248, 0.72);
  background: rgba(45, 156, 219, 0.04);
  border: 1px dashed rgba(45, 156, 219, 0.22);
  border-radius: var(--radius-card);
  padding: 0.85rem 1rem;
}
.cs-info :deep(h3) { margin-top: 0; font-size: 0.95rem; }
.cs-info :deep(ul) { margin: 0.25rem 0 0; }
.cs-info :deep(li) { font-size: 0.84rem; margin-top: 0.3rem; }

@media (max-width: 860px) {
  .cs-layout { grid-template-columns: 1fr; }
  .cs-aside { position: static; }
  /* En móvil el resultado se queda pegado abajo mientras se rellenan datos */
  .cs-result {
    position: sticky;
    bottom: calc(var(--bottom-bar, 0px) + env(safe-area-inset-bottom) + 0.5rem);
    z-index: 5;
    background: rgba(10, 26, 46, 0.97);
    backdrop-filter: blur(12px);
  }
  .cs-layout { display: flex; flex-direction: column; align-items: stretch; }
  .cs-aside { display: contents; }
  .cs-info { order: 3; }
  .cs-result { padding: 0 0.6rem 0.1rem; }
  .cs-result :deep(.score-panel) { margin: 0.5rem 0; padding: 0.55rem 0.8rem; gap: 0.9rem; }
  .cs-result :deep(.score-value) { font-size: 2rem; }
  .cs-result :deep(.rp-rows) { max-height: 5.5rem; overflow-y: auto; margin-bottom: 0.4rem; }
  .cs-result .cs-toolbar { display: none; }
}
.cs-topline { display: flex; justify-content: space-between; align-items: center; }
.cs-reset-m {
  display: none;
  align-items: center;
  min-height: 34px;
  padding: 0 0.7rem;
  border-radius: 8px;
  border: 1px solid rgba(45, 156, 219, 0.3);
  background: rgba(45, 156, 219, 0.06);
  color: rgba(228, 239, 248, 0.75);
  font-family: var(--font-display);
  font-weight: 600;
  font-size: 0.78rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  cursor: pointer;
}
@media (max-width: 860px) { .cs-reset-m { display: inline-flex; } }

/* ═════════ Toolbar ═════════ */
.cs-toolbar {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}
.cs-tool {
  flex: 1;
  min-height: 40px;
  padding: 0.4rem 0.8rem;
  border-radius: 8px;
  border: 1px solid rgba(45, 156, 219, 0.28);
  background: rgba(45, 156, 219, 0.06);
  color: rgba(228, 239, 248, 0.75);
  font-family: var(--font-display);
  font-weight: 600;
  font-size: 0.82rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  cursor: pointer;
  transition: background 0.15s, border-color 0.15s, color 0.15s;
}
.cs-tool:hover {
  background: rgba(45, 156, 219, 0.16);
  border-color: var(--color-primary);
  color: #fff;
}
.cs-tool--close {
  border-color: rgba(45, 156, 219, 0.5);
  color: var(--color-btn-text);
}

/* ═════════ Modal ═════════ */
.cs-dialog {
  padding: 0;
  width: min(96vw, 680px);
  max-height: 92dvh;
  display: none;
  overflow: hidden;
}
.cs-dialog[open] {
  display: flex;
  flex-direction: column;
}
.cs-dhead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 1rem 1.25rem 0;
}
.cs-dhead h2 {
  border: none;
  margin: 0;
  padding: 0;
}
.cs-x {
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  border-radius: 10px;
  border: 1px solid rgba(45, 156, 219, 0.25);
  background: transparent;
  color: rgba(228, 239, 248, 0.7);
  font-size: 1rem;
  cursor: pointer;
}
.cs-x:hover { color: #fff; border-color: var(--color-primary); }
.cs-dialog > .cs-sub--dlg { padding: 0 1.25rem; margin: 0.35rem 0 0; }
.cs-dbody {
  overflow-y: auto;
  padding: 1rem 1.25rem 1rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
  overscroll-behavior: contain;
}
.cs-dfoot {
  border-top: 1px solid var(--color-card-border);
  padding: 0 1.25rem 1rem;
  background: rgba(6, 16, 30, 0.96);
}
.cs-dfoot :deep(.score-panel) { margin: 0.75rem 0 0.65rem; }
</style>
