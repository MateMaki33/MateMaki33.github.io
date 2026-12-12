<template>
  <CalcShell
    title="qSOFA"
    subtitle="Cribado rápido de mal pronóstico en sospecha de infección (Sepsis-3)."
    tag="Sepsis"
    trigger-label="qSOFA"
    :standalone="standalone"
    @reset="reset"
  >
    <div class="crit-list">
      <CheckTile v-model="fr" label="Frecuencia respiratoria ≥ 22 rpm" points="+1" />
      <CheckTile v-model="tas" label="TA sistólica ≤ 100 mmHg" points="+1" />
      <CheckTile v-model="mental" label="Alteración del nivel de consciencia" sub="GCS < 15 / confusión aguda" points="+1" />
    </div>

    <template #result>
      <ResultPanel
        :value="score"
        suffix="/3"
        label="qSOFA"
        :interpretation="interp"
        :severity="score >= 2 ? 'severe' : score === 1 ? 'moderate' : 'mild'"
      />
    </template>

    <template #info>
      <h3>A tener en cuenta</h3>
      <ul>
        <li>≥ 2 puntos con sospecha de infección → alto riesgo de mala evolución: activar Código Sepsis</li>
        <li>La Surviving Sepsis Campaign 2021 desaconseja usar qSOFA como <em>única</em> herramienta de cribado: es poco sensible. Un qSOFA bajo no descarta sepsis</li>
        <li>Complementar con <a href="/escalas/news2">NEWS2</a> (≥ 5 riesgo medio-alto) y lactato si está disponible</li>
      </ul>
    </template>
  </CalcShell>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import CalcShell from '../calc/CalcShell.vue';
import CheckTile from '../calc/CheckTile.vue';
import ResultPanel from '../calc/ResultPanel.vue';

defineProps<{ standalone?: boolean }>();

const fr = ref(false);
const tas = ref(false);
const mental = ref(false);

const score = computed(() => +fr.value + +tas.value + +mental.value);
const interp = computed(() =>
  score.value >= 2 ? 'Positivo · alto riesgo' : score.value === 1 ? 'Negativo · vigilar' : 'Negativo',
);
function reset() {
  fr.value = tas.value = mental.value = false;
}
</script>

<style scoped>
.crit-list { display: flex; flex-direction: column; gap: 0.5rem; }
</style>
