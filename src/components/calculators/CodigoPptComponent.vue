<template>
  <CalcShell
    :title="ppt.titulo"
    subtitle="Evalúa las prioridades en orden (P0 → P3). La primera que se cumpla activa el código; las inferiores ya no se evalúan."
    tag="Trauma pediátrico"
    trigger-label="Código PPT · activación"
    :standalone="standalone"
    @reset="reset"
  >
    <section
      v-for="(p, pi) in prioridades"
      :key="p.nivel"
      class="prio"
      :class="[`prio-${p.color}`, stateClass(pi)]"
    >
      <header class="prio-head">
        <span class="prio-level">{{ p.nivel }}</span>
        <span class="prio-sub">{{ p.subtitulo }}</span>
        <span v-if="stateLabel(pi)" class="prio-state">{{ stateLabel(pi) }}</span>
      </header>
      <div class="prio-list">
        <CheckTile
          v-for="(c, ci) in p.criterios"
          :key="ci"
          v-model="checked[`${pi}-${ci}`]"
          :label="c"
          :disabled="!interactive(pi)"
          :tone="p.color === 'critical' ? 'bad' : p.color === 'cyan' ? 'info' : 'warn'"
        />
      </div>
      <p v-if="p.nota" class="prio-note">{{ p.nota }}</p>
    </section>

    <template #result>
      <ResultPanel
        :value="activado ? 'SÍ' : 'NO'"
        label="Código PPT"
        :interpretation="resultTitle"
        :detail="resultDetail"
        :severity="activado ? (triggered === 0 ? 'severe' : 'moderate') : 'neutral'"
      />
    </template>
  </CalcShell>
</template>

<script setup lang="ts">
import { computed, reactive } from 'vue';
import CalcShell from '../calc/CalcShell.vue';
import CheckTile from '../calc/CheckTile.vue';
import ResultPanel from '../calc/ResultPanel.vue';
import data from '../../collections/trauma_pediatrico.json';

defineProps<{ standalone?: boolean }>();

const ppt = data.trauma_pediatrico.codigo_ppt;
const prioridades = ppt.prioridades as {
  nivel: string; subtitulo: string; destino: string; color: string; criterios: string[]; nota?: string;
}[];

const initChecked = () => {
  const o: Record<string, boolean> = {};
  prioridades.forEach((p, pi) => p.criterios.forEach((_, ci) => (o[`${pi}-${ci}`] = false)));
  return o;
};
const checked = reactive(initChecked());

const triggered = computed(() =>
  prioridades.findIndex((p, pi) => p.criterios.some((_, ci) => checked[`${pi}-${ci}`])),
);
const activado = computed(() => triggered.value !== -1);
const interactive = (pi: number) => !activado.value || pi <= triggered.value;

const stateLabel = (pi: number) => {
  if (!activado.value) return '';
  if (pi === triggered.value) return 'Cumple · activar';
  if (pi > triggered.value) return 'No se evalúa';
  return '';
};
const stateClass = (pi: number) => {
  if (activado.value && pi === triggered.value) return 'is-triggered';
  if (activado.value && pi > triggered.value) return 'is-locked';
  return '';
};

const resultTitle = computed(() => (activado.value ? 'ACTIVAR Código PPT' : 'Sin criterios marcados'));
const resultDetail = computed(() => {
  if (!activado.value) return 'Si no se cumple ningún criterio, no se activa.';
  const p = prioridades[triggered.value];
  return `${p.nivel} (${p.subtitulo}) → traslado a ${p.destino}`;
});


function reset() {
  Object.assign(checked, initChecked());
}
</script>

<style scoped>
.prio {
  --c: #f59e0b;
  border: 1px solid color-mix(in srgb, var(--c) 30%, transparent);
  border-left: 3px solid var(--c);
  border-radius: 10px;
  padding: 0.7rem 0.75rem;
  background: color-mix(in srgb, var(--c) 4%, transparent);
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
  transition: opacity 0.2s;
}
.prio-critical { --c: #ef4444; }
.prio-cyan { --c: #56ccf2; }
.prio.is-locked { opacity: 0.45; }
.prio.is-triggered { box-shadow: 0 0 0 1px var(--c), 0 0 22px color-mix(in srgb, var(--c) 25%, transparent); }
.prio-head { display: flex; align-items: baseline; gap: 0.6rem; flex-wrap: wrap; }
.prio-level {
  font-family: var(--font-display);
  font-weight: 700;
  font-size: 1rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--c);
}
.prio-sub { font-size: 0.85rem; color: rgba(228, 239, 248, 0.65); }
.prio-state {
  margin-left: auto;
  font-family: var(--font-display);
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--c);
}
.prio-list { display: flex; flex-direction: column; gap: 0.35rem; }
.prio-note { margin: 0; font-size: 0.78rem; color: rgba(228, 239, 248, 0.5); font-style: italic; }
</style>
