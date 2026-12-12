<template>
  <CalcShell
    title="NEWS2"
    subtitle="National Early Warning Score 2 (Royal College of Physicians, 2017). Detección de deterioro clínico y sepsis."
    tag="Gravedad"
    trigger-label="NEWS2"
    :standalone="standalone"
    @reset="reset"
  >
    <div class="grid2">
      <NumField v-model="fr" label="Frec. respiratoria" unit="rpm" :min="0" :max="70" :badge="pts.fr" />
      <NumField v-model="fc" label="Frec. cardiaca" unit="lpm" :min="0" :max="250" :badge="pts.fc" />
      <NumField v-model="tas" label="TA sistólica" unit="mmHg" :min="0" :max="300" :step="5" :badge="pts.tas" />
      <NumField v-model="temp" label="Temperatura" unit="°C" :min="30" :max="43" :step="0.1" :badge="pts.temp" />
      <NumField v-model="sat" label="SpO₂" unit="%" :min="50" :max="100" :badge="pts.sat" />
    </div>

    <OptionGroup v-model="escala" label="Escala de SpO₂" :options="escalaOpts" :show-points="false" row
      hint="Escala 2 solo en insuficiencia respiratoria hipercápnica con objetivo 88–92 % (p. ej. EPOC)" />
    <OptionGroup v-model="o2" label="Aporte de O₂" :options="o2Opts" row :badge="pts.o2" />
    <OptionGroup v-model="avpu" label="Consciencia (ACVPU)" :options="avpuOpts" :badge="pts.avpu" />

    <template #result>
      <ResultPanel
        :value="complete ? total : partialLabel"
        label="NEWS2"
        :interpretation="risk.label"
        :detail="risk.action"
        :severity="risk.sev"
      />
    </template>

    <template #info>
      <h3>Interpretación</h3>
      <ul>
        <li>0–4: riesgo bajo</li>
        <li>3 en un solo parámetro: riesgo bajo-medio → valoración urgente</li>
        <li>5–6: riesgo medio → respuesta urgente · umbral clave de sospecha de sepsis</li>
        <li>≥ 7: riesgo alto → respuesta de emergencia</li>
      </ul>
    </template>
  </CalcShell>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import CalcShell from '../calc/CalcShell.vue';
import NumField from '../calc/NumField.vue';
import OptionGroup from '../calc/OptionGroup.vue';
import ResultPanel from '../calc/ResultPanel.vue';

defineProps<{ standalone?: boolean }>();

const fr = ref<number | null>(null);
const fc = ref<number | null>(null);
const tas = ref<number | null>(null);
const temp = ref<number | null>(null);
const sat = ref<number | null>(null);
const escala = ref<1 | 2>(1);
const o2 = ref<boolean>(false);
const avpu = ref<'A' | 'CVPU' | null>(null);

const escalaOpts = [
  { value: 1, label: 'Escala 1 (general)' },
  { value: 2, label: 'Escala 2 (hipercapnia)' },
];
const o2Opts = [
  { value: false, label: 'Aire ambiente', points: 0 },
  { value: true, label: 'Oxígeno', points: 2 },
];
const avpuOpts = [
  { value: 'A', label: 'Alerta', points: 0 },
  { value: 'CVPU', label: 'Confusión nueva, responde a voz, dolor o no responde', points: 3 },
];

const sFr = (v: number) => (v <= 8 ? 3 : v <= 11 ? 1 : v <= 20 ? 0 : v <= 24 ? 2 : 3);
const sFc = (v: number) => (v <= 40 ? 3 : v <= 50 ? 1 : v <= 90 ? 0 : v <= 110 ? 1 : v <= 130 ? 2 : 3);
const sTas = (v: number) => (v <= 90 ? 3 : v <= 100 ? 2 : v <= 110 ? 1 : v <= 219 ? 0 : 3);
const sTemp = (v: number) => (v <= 35 ? 3 : v <= 36 ? 1 : v <= 38 ? 0 : v <= 39 ? 1 : 2);
function sSat(v: number) {
  if (escala.value === 1) return v <= 91 ? 3 : v <= 93 ? 2 : v <= 95 ? 1 : 0;
  if (v <= 83) return 3;
  if (v <= 85) return 2;
  if (v <= 87) return 1;
  if (v <= 92 || !o2.value) return 0;
  if (v <= 94) return 1;
  if (v <= 96) return 2;
  return 3;
}

const pts = computed(() => ({
  fr: fr.value !== null ? sFr(fr.value) : null,
  fc: fc.value !== null ? sFc(fc.value) : null,
  tas: tas.value !== null ? sTas(tas.value) : null,
  temp: temp.value !== null ? sTemp(temp.value) : null,
  sat: sat.value !== null ? sSat(sat.value) : null,
  o2: o2.value ? 2 : 0,
  avpu: avpu.value ? (avpu.value === 'A' ? 0 : 3) : null,
}));

const values = computed(() => Object.values(pts.value));
const complete = computed(() => values.value.every((x) => x !== null));
const total = computed(() => values.value.reduce<number>((a, b) => a + (b ?? 0), 0));
const anyThree = computed(() => values.value.some((x) => x === 3));
const partialLabel = computed(() => (values.value.some((x) => x !== null && x !== 0) ? `${total.value}…` : null));

const risk = computed(() => {
  if (!complete.value) return { label: 'Completa todos los parámetros', action: '', sev: 'neutral' as const };
  const t = total.value;
  if (t >= 7) return { label: 'Riesgo ALTO', action: 'Respuesta de emergencia · valorar soporte avanzado', sev: 'severe' as const };
  if (t >= 5) return { label: 'Riesgo MEDIO', action: 'Respuesta urgente · descartar sepsis', sev: 'moderate' as const };
  if (anyThree.value) return { label: 'Riesgo BAJO-MEDIO', action: 'Un parámetro con 3 puntos · valoración urgente', sev: 'moderate' as const };
  return { label: 'Riesgo BAJO', action: 'Monitorizar y reevaluar', sev: 'mild' as const };
});


function reset() {
  fr.value = fc.value = tas.value = temp.value = sat.value = null;
  escala.value = 1;
  o2.value = false;
  avpu.value = null;
}
</script>

<style scoped>
.grid2 {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 220px), 1fr));
  gap: 0.9rem;
}
</style>
