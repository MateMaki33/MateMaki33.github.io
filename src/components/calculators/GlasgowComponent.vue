<template>
  <CalcShell
    title="Escala de Glasgow"
    subtitle="GCS con terminología 2014 · versión lactante (&lt; 2 años) · GCS-P (reactividad pupilar)."
    tag="Neuro"
    trigger-label="Glasgow (GCS)"
    :standalone="standalone"
    @reset="reset"
  >
    <OptionGroup v-model="mode" label="Paciente" :options="modeOpts" :show-points="false" row />

    <OptionGroup v-model="o" label="Apertura ocular (O)" :options="ocular" :badge="o" />
    <OptionGroup v-model="v" label="Respuesta verbal (V)" :options="verbal" :badge="v" />
    <OptionGroup v-model="m" label="Respuesta motora (M)" :options="motora" :badge="m" />
    <OptionGroup
      v-model="pupils"
      label="Reactividad pupilar (opcional · GCS-P)"
      hint="GCS-P = GCS − nº de pupilas que NO reaccionan a la luz"
      :options="pupilOpts"
    />

    <template #result>
      <ResultPanel
        :value="display"
        label="Glasgow"
        :interpretation="interp"
        :detail="detail"
        :severity="severity"
        :rows="rows"
      />
    </template>

    <template #info>
      <h3>Referencia</h3>
      <ul>
        <li>13–15 leve · 9–12 moderado · ≤ 8 grave (TCE)</li>
        <li>GCS ≤ 8: valorar aislamiento definitivo de la vía aérea</li>
        <li>Reportar siempre los componentes (p. ej. O3 V4 M5) — la motora es el mejor predictor</li>
        <li>No valorable: ojos cerrados por edema (O) o intubado/traqueostomía (V) → “NV”</li>
        <li>Estímulo: presión en lecho ungueal, trapecio o escotadura supraorbitaria</li>
      </ul>
    </template>
  </CalcShell>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import CalcShell from '../calc/CalcShell.vue';
import OptionGroup from '../calc/OptionGroup.vue';
import ResultPanel from '../calc/ResultPanel.vue';

defineProps<{ standalone?: boolean }>();

type V = number | 'NV' | null;
const mode = ref<'adulto' | 'lactante'>('adulto');
const o = ref<V>(null);
const v = ref<V>(null);
const m = ref<V>(null);
const pupils = ref<number | null>(null);

const modeOpts = [
  { value: 'adulto', label: 'Adulto / niño ≥ 2 a' },
  { value: 'lactante', label: 'Lactante < 2 a' },
];

const ocular = computed(() => [
  { value: 4, points: 4, label: 'Espontánea' },
  { value: 3, points: 3, label: mode.value === 'adulto' ? 'Al sonido / a la orden' : 'Al hablarle / al sonido' },
  { value: 2, points: 2, label: 'A la presión (dolor)' },
  { value: 1, points: 1, label: 'Ninguna' },
  { value: 'NV', points: 'NV', label: 'No valorable', sub: 'Ojos cerrados por edema/lesión' },
]);

const verbal = computed(() =>
  mode.value === 'adulto'
    ? [
        { value: 5, points: 5, label: 'Orientado' },
        { value: 4, points: 4, label: 'Confuso' },
        { value: 3, points: 3, label: 'Palabras inapropiadas' },
        { value: 2, points: 2, label: 'Sonidos incomprensibles' },
        { value: 1, points: 1, label: 'Ninguna' },
        { value: 'NV', points: 'NV', label: 'No valorable', sub: 'Intubado / traqueostomía' },
      ]
    : [
        { value: 5, points: 5, label: 'Sonríe, balbucea, sigue objetos' },
        { value: 4, points: 4, label: 'Llanto consolable' },
        { value: 3, points: 3, label: 'Llanto inconsolable / persistente' },
        { value: 2, points: 2, label: 'Quejido / gemido al dolor' },
        { value: 1, points: 1, label: 'Ninguna' },
        { value: 'NV', points: 'NV', label: 'No valorable', sub: 'Intubado' },
      ],
);

const motora = computed(() =>
  mode.value === 'adulto'
    ? [
        { value: 6, points: 6, label: 'Obedece órdenes' },
        { value: 5, points: 5, label: 'Localiza el estímulo' },
        { value: 4, points: 4, label: 'Flexión normal (retirada)' },
        { value: 3, points: 3, label: 'Flexión anormal', sub: 'Decorticación' },
        { value: 2, points: 2, label: 'Extensión', sub: 'Descerebración' },
        { value: 1, points: 1, label: 'Ninguna' },
      ]
    : [
        { value: 6, points: 6, label: 'Movimientos espontáneos normales' },
        { value: 5, points: 5, label: 'Retira al tacto' },
        { value: 4, points: 4, label: 'Retira al dolor' },
        { value: 3, points: 3, label: 'Flexión anormal', sub: 'Decorticación' },
        { value: 2, points: 2, label: 'Extensión', sub: 'Descerebración' },
        { value: 1, points: 1, label: 'Ninguna' },
      ],
);

const pupilOpts = [
  { value: 0, points: '0', label: 'Ambas reactivas' },
  { value: 1, points: '−1', label: 'Una no reactiva' },
  { value: 2, points: '−2', label: 'Ninguna reactiva' },
];

const parts = computed(() => [o.value, v.value, m.value]);
const complete = computed(() => parts.value.every((x) => x !== null));
const hasNV = computed(() => parts.value.includes('NV'));
const total = computed<number | null>(() => {
  if (!complete.value || hasNV.value) return null;
  return (o.value as number) + (v.value as number) + (m.value as number);
});
const gcsP = computed(() =>
  total.value !== null && pupils.value !== null ? Math.max(1, total.value - pupils.value) : null,
);

const code = computed(
  () => `O${o.value ?? '?'} V${v.value === 'NV' ? 'T' : v.value ?? '?'} M${m.value ?? '?'}`,
);

const display = computed(() => {
  if (total.value !== null) return total.value;
  if (!complete.value) {
    const partial = parts.value.filter((x) => typeof x === 'number') as number[];
    return partial.length ? `${partial.reduce((a, b) => a + b, 0)}…` : null;
  }
  return 'NV';
});

const interp = computed(() => {
  if (!complete.value) return 'Completa los tres componentes';
  if (total.value === null) return `No calculable · reportar ${code.value}`;
  if (total.value >= 13) return 'Leve';
  if (total.value >= 9) return 'Moderado';
  return 'Grave · valorar vía aérea';
});

const detail = computed(() => (complete.value && total.value !== null ? code.value : ''));

const severity = computed(() => {
  if (total.value === null) return 'neutral';
  if (total.value >= 13) return 'mild';
  if (total.value >= 9) return 'moderate';
  return 'severe';
});

const rows = computed(() =>
  gcsP.value !== null ? [{ k: 'GCS-P (con pupilas)', v: String(gcsP.value), hl: true }] : [],
);


function reset() {
  o.value = v.value = m.value = null;
  pupils.value = null;
}
</script>
