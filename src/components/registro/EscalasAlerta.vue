<template>
  <div class="es">
    <template v-for="r in resultados" :key="r.id">
      <!-- Madrid-DIRECT: los ítems se marcan aquí; TAS y edad salen del paciente -->
      <div v-if="r.id === 'madrid'" class="es-md" role="group" :aria-labelledby="`${uid}-md`">
        <div class="es-row">
          <span :id="`${uid}-md`" class="es-l">Madrid-DIRECT · déficits</span>
          <output class="es-v" :class="{ vacio: r.valor === null }">{{ r.valor ?? '—' }}</output>
        </div>
        <div class="es-chips">
          <button
            v-for="it in MADRID_ITEMS" :key="it.value" type="button" class="chip" :class="{ on: marcado(it.value) }"
            :aria-pressed="marcado(it.value)" :title="it.title" @click="alterna(it.value)"
          >{{ it.label }}</button>
          <button type="button" class="chip" :class="{ on: ninguno }" :aria-pressed="ninguno" @click="esp.md = ninguno ? null : {}">Ninguno</button>
        </div>
        <p class="es-nota">{{ r.nota }}</p>
      </div>

      <!-- Resto: calculadas de las constantes ya registradas -->
      <div v-else class="es-row es-calc">
        <span class="es-l">{{ r.label }}</span>
        <output class="es-v" :class="{ vacio: r.valor === null }">{{ r.valor ?? '—' }}</output>
        <span class="es-nota">{{ r.nota }}</span>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, useId } from 'vue';
import { MADRID_ITEMS, type CodigoAlerta } from '../../data/registro/alertas';
import type { Valores } from '../../data/registro/esquema';
import { calcularEscalas } from '../../utils/registro/escalas';
import { esMarcas } from '../../utils/registro/campos';

const props = defineProps<{ codigo: CodigoAlerta; esp: Valores; estado: Valores }>();

/* eslint-disable vue/no-mutating-props -- `esp` es el estado reactivo compartido del formulario */

const uid = useId();
const resultados = computed(() => calcularEscalas(props.codigo, props.esp, props.estado));

const marcas = computed(() => (esMarcas(props.esp.md) ? props.esp.md : null));
const marcado = (k: string) => !!marcas.value && k in marcas.value;
const ninguno = computed(() => !!marcas.value && Object.keys(marcas.value).length === 0);

function alterna(k: string) {
  const m = { ...(marcas.value ?? {}) };
  if (k in m) delete m[k];
  else m[k] = '';
  props.esp.md = m;
}
</script>

<style scoped>
.es { display: flex; flex-direction: column; gap: 0.5rem; margin-top: 0.5rem; }
.es-row { display: flex; align-items: baseline; gap: 0.5rem; flex-wrap: wrap; }
.es-l {
  font-family: var(--font-display);
  font-weight: 600;
  font-size: 0.72rem;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--color-subtitle);
}
.es-v {
  font-family: var(--font-display);
  font-size: 1.15rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  margin-left: auto;
}
.es-calc .es-v { margin-left: 0; }
.es-v.vacio { opacity: 0.4; }
.es-chips { display: flex; flex-wrap: wrap; gap: 0.25rem; margin-top: 0.25rem; }
.es-nota { margin: 0.15rem 0 0; font-size: 0.75rem; opacity: 0.7; }
.es-calc .es-nota { margin: 0; flex-basis: 100%; }
</style>
