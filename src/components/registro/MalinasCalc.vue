<template>
  <details class="ml" :open="abierto" @toggle="abierto = ($event.target as HTMLDetailsElement).open">
    <summary class="ml-sum">
      <span class="ml-title">Test de Malinas</span>
      <span class="ml-score" :class="{ 'is-total': r.total !== null }">
        {{ r.total !== null ? `${r.total}/10` : r.tocado || r.bolsa !== null ? `${r.parcial}…` : '—' }}
      </span>
    </summary>

    <div class="ml-body">
      <div v-for="item in MALINAS_ITEMS" :key="item.key" class="ml-row" role="radiogroup" :aria-label="item.label">
        <span class="ml-l">{{ item.label }}</span>
        <div class="ml-chips">
        <button
          v-for="o in item.opciones"
          :key="o.value"
          type="button"
          role="radio"
          class="chip"
          :class="{ on: esp[item.key] === o.value }"
          :aria-checked="esp[item.key] === o.value"
          @click="alternar(item.key, o.value)"
        >{{ o.label }}</button>
        </div>
      </div>
      <p class="ml-bolsa">Bolsa: <strong>{{ bolsaTexto }}</strong> <span v-if="r.bolsa !== null">({{ r.bolsa }} p)</span> · de la pregunta “Bolsa”</p>
    </div>
  </details>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { MALINAS_BOLSA, MALINAS_ITEMS } from '../../data/registro/malinas';
import type { Campo, Valores } from '../../data/registro/esquema';
import { calcularMalinas } from '../../utils/registro/malinas';

const props = defineProps<{ esp: Valores; campos: Campo[] }>();

const r = computed(() => calcularMalinas(props.esp));

const bolsaTexto = computed(() => {
  const campo = props.campos.find((c) => c.key === MALINAS_BOLSA.key);
  const v = props.esp[MALINAS_BOLSA.key];
  const opt = campo?.tipo === 'opciones' ? campo.opciones.find((o) => o.value === v) : undefined;
  return opt?.label ?? 'sin responder';
});

// Plegado; se despliega solo si hay dinámica de parto (y siempre se puede abrir a mano).
const abierto = ref(props.esp.dinamica === true);
watch(() => props.esp.dinamica, (v) => { if (v === true) abierto.value = true; });

function alternar(k: string, v: number) {
  // eslint-disable-next-line vue/no-mutating-props -- estado reactivo compartido con el formulario
  props.esp[k] = props.esp[k] === v ? null : v;
}
</script>

<style scoped>
.ml {
  border: 1px solid rgba(167, 139, 250, 0.35);
  border-radius: 9px;
  background: rgba(167, 139, 250, 0.05);
}
.ml-sum {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.35rem 0.6rem;
  cursor: pointer;
  list-style: none;
}
.ml-sum::-webkit-details-marker { display: none; }
.ml-sum::before { content: '▸'; color: #a78bfa; transition: transform 0.15s; }
.ml[open] > .ml-sum::before { transform: rotate(90deg); }
.ml-title {
  flex: 1;
  font-family: var(--font-display);
  font-weight: 700;
  font-size: 0.78rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #c4b5fd;
}
.ml-score { font-family: var(--font-mono); font-size: 0.9rem; color: rgba(228, 239, 248, 0.6); }
.ml-score.is-total { color: #fff; font-weight: 700; }
.ml-body { padding: 0 0.6rem 0.5rem; display: flex; flex-direction: column; gap: 0.45rem; }
/* Igual que el resto de opciones: etiqueta arriba y botones en fila debajo. */
.ml-row { display: flex; flex-direction: column; gap: 0.2rem; }
.ml-chips { display: flex; flex-wrap: wrap; gap: 0.25rem; }
.ml-l { font-size: 0.75rem; color: rgba(228, 239, 248, 0.7); }
.ml-bolsa { margin: 0.1rem 0 0; font-size: 0.72rem; color: rgba(228, 239, 248, 0.55); }
</style>
