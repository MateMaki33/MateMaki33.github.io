<template>
  <dialog ref="dlg" class="gs" aria-label="Buscar" @click="onBackdrop" @close="isOpen = false">
    <CommandSearch v-if="isOpen" ref="cmd" :global-key="false" autofocus @navigate="close" />
    <p class="gs-hint">
      <kbd>↑</kbd><kbd>↓</kbd> moverse · <kbd>↵</kbd> abrir · <kbd>Esc</kbd> cerrar
    </p>
  </dialog>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import CommandSearch from './CommandSearch.vue';

const dlg = ref<HTMLDialogElement | null>(null);
const isOpen = ref(false);

function open() {
  if (!dlg.value || dlg.value.open) return;
  isOpen.value = true;
  dlg.value.showModal();
}
function close() {
  dlg.value?.close();
}
function onBackdrop(e: MouseEvent) {
  if (e.target === dlg.value) close();
}

function onKey(e: KeyboardEvent) {
  const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes((document.activeElement as HTMLElement)?.tagName);
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    open();
    return;
  }
  // "/" abre la búsqueda global salvo en la portada (que ya tiene buscador propio)
  if (e.key === '/' && !typing && !document.querySelector('[data-inline-search]')) {
    e.preventDefault();
    open();
  }
}

onMounted(() => {
  window.addEventListener('mr:search', open);
  document.addEventListener('keydown', onKey);
});
onBeforeUnmount(() => {
  window.removeEventListener('mr:search', open);
  document.removeEventListener('keydown', onKey);
});
</script>

<style scoped>
.gs {
  width: min(94vw, 680px);
  max-height: none;
  overflow: visible;
  margin: 10vh auto auto;
  padding: 0;
  background: transparent;
  border: none;
  box-shadow: none;
}
.gs[open] { animation: gsIn 0.18s ease-out; }
@keyframes gsIn {
  from { opacity: 0; transform: translateY(-8px); }
  to { opacity: 1; transform: none; }
}
.gs-hint {
  margin: 0.75rem 0 0;
  text-align: center;
  font-size: 0.72rem;
  color: rgba(228, 239, 248, 0.4);
}
.gs-hint kbd {
  font-family: var(--font-mono);
  font-size: 0.68rem;
  padding: 0.05rem 0.35rem;
  margin: 0 0.1rem;
  border: 1px solid rgba(45, 156, 219, 0.3);
  border-radius: 4px;
}
@media (max-width: 600px) {
  .gs { margin-top: 1rem; }
  .gs-hint { display: none; }
}
</style>
