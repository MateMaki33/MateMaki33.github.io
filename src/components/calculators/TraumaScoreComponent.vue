<template>
  <CalcShell
    title="Trauma Score revisado (RTS)"
    subtitle="Champion 1989. Calcula el RTS ponderado y el T-RTS de triaje."
    tag="Trauma"
    trigger-label="Trauma Score (RTS)"
    :standalone="standalone"
    @reset="reset"
  >
    <div class="grid3">
      <NumField v-model="gcs" label="Glasgow" :min="3" :max="15" :badge="cGcs" :presets="[15, 13, 9, 6, 3]" />
      <NumField v-model="tas" label="TA sistólica" unit="mmHg" :min="0" :max="300" :step="5" :badge="cTas" />
      <NumField v-model="fr" label="Frec. respiratoria" unit="rpm" :min="0" :max="70" :badge="cFr" />
    </div>

    <template #result>
      <ResultPanel
        :value="complete ? rts.toFixed(2).replace('.', ',') : null"
        label="RTS (0 – 7,84)"
        :interpretation="interp"
        :severity="severity"
        :rows="rows"
      />
    </template>

    <template #info>
      <h3>Codificación</h3>
      <table class="ref-table">
        <thead><tr><th>Código</th><th>GCS</th><th>TAS</th><th>FR</th></tr></thead>
        <tbody>
          <tr><td>4</td><td>13–15</td><td>&gt; 89</td><td>10–29</td></tr>
          <tr><td>3</td><td>9–12</td><td>76–89</td><td>&gt; 29</td></tr>
          <tr><td>2</td><td>6–8</td><td>50–75</td><td>6–9</td></tr>
          <tr><td>1</td><td>4–5</td><td>1–49</td><td>1–5</td></tr>
          <tr><td>0</td><td>3</td><td>0</td><td>0</td></tr>
        </tbody>
      </table>
      <ul>
        <li>RTS = 0,9368·GCS + 0,7326·TAS + 0,2908·FR (códigos)</li>
        <li>T-RTS (suma simple, 0–12) ≤ 11 → traslado a centro de trauma</li>
      </ul>
    </template>
  </CalcShell>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import CalcShell from '../calc/CalcShell.vue';
import NumField from '../calc/NumField.vue';
import ResultPanel from '../calc/ResultPanel.vue';

defineProps<{ standalone?: boolean }>();

const gcs = ref<number | null>(null);
const tas = ref<number | null>(null);
const fr = ref<number | null>(null);

const codeGcs = (v: number) => (v >= 13 ? 4 : v >= 9 ? 3 : v >= 6 ? 2 : v >= 4 ? 1 : 0);
const codeTas = (v: number) => (v > 89 ? 4 : v >= 76 ? 3 : v >= 50 ? 2 : v >= 1 ? 1 : 0);
const codeFr = (v: number) => (v > 29 ? 3 : v >= 10 ? 4 : v >= 6 ? 2 : v >= 1 ? 1 : 0);

const cGcs = computed(() => (gcs.value !== null ? codeGcs(gcs.value) : null));
const cTas = computed(() => (tas.value !== null ? codeTas(tas.value) : null));
const cFr = computed(() => (fr.value !== null ? codeFr(fr.value) : null));
const complete = computed(() => cGcs.value !== null && cTas.value !== null && cFr.value !== null);

const rts = computed(() =>
  complete.value ? 0.9368 * cGcs.value! + 0.7326 * cTas.value! + 0.2908 * cFr.value! : 0,
);
const trts = computed(() => (complete.value ? cGcs.value! + cTas.value! + cFr.value! : 0));

// Probabilidad de supervivencia aproximada según T-RTS (Champion et al.)
const SURV = [3.7, 25, 28.6, 33.3, 33.3, 45.5, 63, 63.6, 66.7, 76.6, 87.9, 96.9, 99.5];

const interp = computed(() => {
  if (!complete.value) return 'Introduce GCS, TAS y FR';
  if (trts.value <= 11) return 'Trauma grave · centro de trauma';
  return 'Sin criterio fisiológico de gravedad';
});
const severity = computed(() => {
  if (!complete.value) return 'neutral';
  if (trts.value === 12) return 'mild';
  if (trts.value >= 10) return 'moderate';
  return 'severe';
});
const rows = computed(() =>
  complete.value
    ? [
        { k: 'T-RTS (triaje)', v: `${trts.value} / 12`, hl: true },
        { k: 'Supervivencia estimada', v: `≈ ${String(SURV[trts.value]).replace('.', ',')} %` },
      ]
    : [],
);
function reset() {
  gcs.value = tas.value = fr.value = null;
}
</script>

<style scoped>
.grid3 {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 220px), 1fr));
  gap: 0.9rem;
}
.ref-table { width: 100%; border-collapse: collapse; font-size: 0.82rem; margin-bottom: 0.5rem; }
.ref-table th, .ref-table td { padding: 0.3rem 0.4rem; border-bottom: 1px solid rgba(45, 156, 219, 0.12); text-align: center; }
.ref-table th { font-family: var(--font-display); color: var(--color-subtitle); font-weight: 600; }
.ref-table td:first-child { font-family: var(--font-mono); color: var(--neon-glow); }
</style>
