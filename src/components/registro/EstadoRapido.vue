<template>
  <div class="er">
    <!-- Paciente: edad, sexo, peso y adulto / pediátrico en una fila (sin nombre ni identificadores) -->
    <div class="er-pac">
      <div class="er-f er-edad">
        <label class="er-l" :for="`${uid}-edad`">{{ vida ? 'Tiempo de vida' : 'Edad' }}</label>
        <div class="er-row">
          <input
            :id="`${uid}-edad`"
            class="er-in"
            :class="{ warn: edadFuera }"
            type="text"
            inputmode="decimal"
            autocomplete="off"
            enterkeyhint="next"
            :aria-invalid="edadFuera || undefined"
            :value="typeof estado.edad === 'number' ? String(estado.edad).replace('.', ',') : ''"
            @input="setNum('edad', ($event.target as HTMLInputElement).value)"
          />
          <button
            v-for="u in unidades"
            :key="u"
            type="button"
            class="chip"
            :class="{ on: unidad === u }"
            :aria-pressed="unidad === u"
            @click="estado.edadUnidad = u"
          >{{ u }}</button>
        </div>
      </div>
      <div class="er-f">
        <span class="er-l">Sexo</span>
        <div class="er-row">
          <button
            v-for="s in SEXOS"
            :key="s.value"
            type="button"
            class="chip"
            :class="{ on: estado.sexo === s.value }"
            :aria-pressed="estado.sexo === s.value"
            :aria-label="s.sub"
            :title="s.sub"
            @click="estado.sexo = estado.sexo === s.value ? null : s.value"
          >{{ s.label }}</button>
        </div>
      </div>
      <div class="er-f er-peso">
        <label class="er-l" :for="`${uid}-peso`">Peso aprox.</label>
        <div class="er-unitwrap">
          <input
            :id="`${uid}-peso`"
            class="er-in"
            :class="{ warn: pesoFuera }"
            type="text"
            inputmode="decimal"
            autocomplete="off"
            enterkeyhint="next"
            :aria-invalid="pesoFuera || undefined"
            :value="typeof estado.peso === 'number' ? String(estado.peso).replace('.', ',') : ''"
            @input="setNum('peso', ($event.target as HTMLInputElement).value)"
          />
          <span class="er-unit">kg</span>
        </div>
      </div>
      <div v-if="poblacion" class="er-f">
        <span class="er-l">Paciente</span>
        <div class="er-row">
          <button
            v-for="p in POBLACION"
            :key="p.value"
            type="button"
            class="chip"
            :class="{ on: estado.poblacion === p.value }"
            :aria-pressed="estado.poblacion === p.value"
            @click="estado.poblacion = estado.poblacion === p.value ? null : p.value"
          >{{ p.label }}</button>
        </div>
      </div>
    </div>
    <p v-if="edadFuera || pesoFuera" class="er-warn">Comprobar {{ edadFuera ? 'edad' : '' }}{{ edadFuera && pesoFuera ? ' y ' : '' }}{{ pesoFuera ? 'peso' : '' }}</p>

    <Campos :campos="CAMPOS_ANTECEDENTES" :valores="estado" />
    <Campos :campos="constantes" :valores="estado" />

  </div>
</template>

<script setup lang="ts">
import { computed, useId, watch } from 'vue';
import Campos from './Campos.vue';
import type { Valores } from '../../data/registro/esquema';
import {
  CAMPOS_ANTECEDENTES, CAMPOS_CONSTANTES, PESO, POBLACION, RANGO_EDAD, SEXOS,
  UNIDADES_EDAD, UNIDADES_VIDA, type UnidadEdad,
} from '../../data/registro/estado';

const props = defineProps<{
  estado: Valores;
  glasgow: boolean;
  /** Tiempo de vida en lugar de edad (neonato). */
  vida: boolean;
  /** Mostrar Adulto / Pediátrico. */
  poblacion: boolean;
}>();

/* eslint-disable vue/no-mutating-props -- `estado` es el estado reactivo compartido del formulario */

const uid = useId();

function setNum(k: string, raw: string) {
  const t = raw.trim().replace(',', '.');
  if (t === '') return (props.estado[k] = null);
  const n = Number(t);
  if (Number.isFinite(n)) props.estado[k] = n;
}

// ── Edad / tiempo de vida ────────────────────────────────────────────
const unidades = computed(() => (props.vida ? UNIDADES_VIDA : UNIDADES_EDAD));
const unidad = computed<UnidadEdad>(() => {
  const u = props.estado.edadUnidad as UnidadEdad | undefined;
  return u && unidades.value.includes(u) ? u : unidades.value[0];
});
watch(unidad, (u) => { props.estado.edadUnidad = u; }, { immediate: true });

const edadFuera = computed(() => typeof props.estado.edad === 'number' && (props.estado.edad < 0 || props.estado.edad > RANGO_EDAD[unidad.value]));
const pesoFuera = computed(() => typeof props.estado.peso === 'number' && (props.estado.peso < PESO.min || props.estado.peso > PESO.max));

// El neonato no usa Glasgow.
const constantes = computed(() => (props.glasgow ? CAMPOS_CONSTANTES : CAMPOS_CONSTANTES.filter((c) => c.key !== 'gcs')));
</script>

<style scoped>
.er { display: flex; flex-direction: column; gap: 0.55rem; }
.er-l {
  font-family: var(--font-display);
  font-weight: 600;
  font-size: 0.72rem;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--color-subtitle);
  padding: 0;
}
.er-pac { display: flex; flex-wrap: wrap; gap: 0.45rem 0.75rem; align-items: flex-end; }
.er-f { display: flex; flex-direction: column; gap: 0.2rem; }
.er-row { display: flex; gap: 0.25rem; align-items: center; }
.er-in {
  height: 2.25rem;
  padding: 0.3rem 0.5rem;
  font-size: max(1rem, 1em);
  font-family: var(--font-mono);
  border-radius: 7px;
}
.er-in.warn { border-color: #f59e0b; }
.er-edad .er-in { width: 3.8rem; }
.er-peso .er-in { width: 5.2rem; padding-right: 1.8rem; }
.er-unitwrap { position: relative; }
.er-unit { position: absolute; right: 0.45rem; top: 50%; transform: translateY(-50%); font-size: 0.68rem; color: rgba(228, 239, 248, 0.4); }
.er-warn { margin: -0.3rem 0 0; font-size: 0.7rem; color: #fbbf24; }


</style>
