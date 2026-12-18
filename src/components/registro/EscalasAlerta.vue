<template>
  <div class="es">
    <template v-for="r in resultados" :key="r.id">
      <!-- Madrid-DIRECT: ítems de exploración (0/1) menos TAS y edad, que se comparten con el paciente -->
      <div v-if="r.id === 'madrid'" class="es-md" role="group" :aria-labelledby="`${uid}-md`">
        <div class="es-row">
          <span :id="`${uid}-md`" class="es-l">Madrid-DIRECT</span>
          <output class="es-v" :class="{ vacio: r.valor === null }">{{ r.valor ?? '—' }}</output>
        </div>
        <div class="es-chips">
          <button
            v-for="it in MADRID_ITEMS" :key="it.value" type="button" class="chip" :class="{ on: marcado(it.value) }"
            :aria-pressed="marcado(it.value)" :title="it.title" @click="alterna(it.value)"
          >{{ it.label }} <span class="es-pt">+1</span></button>
          <button type="button" class="chip" :class="{ on: ninguno }" :aria-pressed="ninguno" @click="esp.md = ninguno ? null : {}">Ninguno</button>
        </div>
        <div class="es-pens">
          <label class="es-pen">
            <span class="es-l">TAS</span>
            <input
              class="es-in" type="text" inputmode="numeric" autocomplete="off"
              :value="num(estado.tas)" @input="setNum('tas', ($event.target as HTMLInputElement).value)"
            />
            <span class="es-u">mmHg</span>
            <span class="es-b" :class="{ on: penTas }">−{{ penTas }}</span>
          </label>
          <label v-if="enAnios" class="es-pen">
            <span class="es-l">Edad</span>
            <input
              class="es-in" type="text" inputmode="numeric" autocomplete="off"
              :value="num(estado.edad)" @input="setNum('edad', ($event.target as HTMLInputElement).value)"
            />
            <span class="es-u">años</span>
            <span class="es-b" :class="{ on: penEdad }">−{{ penEdad }}</span>
          </label>
        </div>
        <p class="es-nota es-regla">TAS 180–189 −1 · 190–199 −2 · 200–209 −3 · ≥ 210 −4 · edad −1 por año desde los 85. ≥ 2 → hospital con trombectomía.</p>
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
import { MADRID_EXCLUYENTES, MADRID_ITEMS, type CodigoAlerta } from '../../data/registro/alertas';
import { madridDirectPenEdad, madridDirectPenTas } from '../../utils/escalas';
import type { Valores } from '../../data/registro/esquema';
import { calcularEscalas } from '../../utils/registro/escalas';
import { esMarcas } from '../../utils/registro/campos';

const props = defineProps<{ codigo: CodigoAlerta; esp: Valores; estado: Valores }>();

/* eslint-disable vue/no-mutating-props -- `esp` y `estado` son el estado reactivo compartido del formulario */

const uid = useId();
const resultados = computed(() => calcularEscalas(props.codigo, props.esp, props.estado));

const marcas = computed(() => (esMarcas(props.esp.md) ? props.esp.md : null));
const marcado = (k: string) => !!marcas.value && k in marcas.value;
const ninguno = computed(() => !!marcas.value && Object.keys(marcas.value).length === 0);

function alterna(k: string) {
  const m = { ...(marcas.value ?? {}) };
  if (k in m) delete m[k];
  else {
    m[k] = '';
    const excluido = MADRID_EXCLUYENTES[k];
    if (excluido) delete m[excluido];
  }
  props.esp.md = m;
}

// TAS y edad: los mismos campos que en Paciente, editables aquí para no olvidarlos.
const enAnios = computed(() => (props.estado.edadUnidad ?? 'años') === 'años');
const numero = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const penTas = computed(() => madridDirectPenTas(numero(props.estado.tas)));
const penEdad = computed(() => (enAnios.value ? madridDirectPenEdad(numero(props.estado.edad)) : 0));
const num = (v: unknown) => (typeof v === 'number' ? String(v).replace('.', ',') : '');
function setNum(k: 'tas' | 'edad', raw: string) {
  const t = raw.trim().replace(',', '.');
  if (t === '') { props.estado[k] = null; return; }
  const v = Number(t);
  if (Number.isFinite(v)) props.estado[k] = v;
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
.es-pt { font-size: 0.7em; opacity: 0.6; }
.es-pens { display: flex; flex-wrap: wrap; gap: 0.4rem 1rem; margin-top: 0.4rem; }
.es-pen { display: flex; align-items: center; gap: 0.35rem; }
.es-in {
  width: 4.2rem;
  height: 2.1rem;
  padding: 0.3rem 0.45rem;
  font-size: max(1rem, 1em);
  font-family: var(--font-mono);
  border-radius: 7px;
}
.es-u { font-size: 0.7rem; opacity: 0.55; }
.es-b { font-family: var(--font-display); font-weight: 700; font-variant-numeric: tabular-nums; opacity: 0.4; }
.es-b.on { opacity: 1; color: #fbbf24; }
.es-regla { opacity: 0.55; }
</style>
