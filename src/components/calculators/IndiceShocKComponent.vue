<template>
  <CalcShell
    title="Índice de Shock"
    subtitle="IS = FC / TAS. Marcador precoz de hipoperfusión y de necesidad de transfusión en trauma."
    tag="Hemodinámica"
    trigger-label="Índice de Shock"
    :standalone="standalone"
    @reset="reset"
  >
    <OptionGroup v-model="grupo" label="Edad" :options="grupos" :show-points="false" row />
    <div class="grid2">
      <NumField v-model="fc" label="Frec. cardiaca" unit="lpm" :min="20" :max="250" :step="5" />
      <NumField v-model="tas" label="TA sistólica" unit="mmHg" :min="30" :max="300" :step="5" />
    </div>

    <template #result>
      <ResultPanel
        :value="si !== null ? si.toFixed(2).replace('.', ',') : null"
        label="Índice de shock"
        :interpretation="interp.label"
        :detail="interp.detail"
        :severity="interp.sev"
      />
    </template>

    <template #info>
      <h3>Referencia (adulto)</h3>
      <ul>
        <li>0,5–0,7 normal</li>
        <li>≥ 0,9 anormal · mayor mortalidad, vigilar</li>
        <li>≥ 1,0 shock probable · riesgo de transfusión masiva · activar protocolo de hemorragia</li>
        <li>≥ 1,4 shock grave</li>
      </ul>
      <h3>Pediátrico (SIPA, ajustado a edad)</h3>
      <ul>
        <li>4–6 años: anormal &gt; 1,22</li>
        <li>7–12 años: anormal &gt; 1,0</li>
        <li>13–16 años: anormal &gt; 0,9</li>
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
import { indiceShock } from '../../utils/escalas';

defineProps<{ standalone?: boolean }>();

const grupo = ref<'adulto' | '4-6' | '7-12' | '13-16'>('adulto');
const grupos = [
  { value: 'adulto', label: 'Adulto' },
  { value: '4-6', label: '4–6 a' },
  { value: '7-12', label: '7–12 a' },
  { value: '13-16', label: '13–16 a' },
];
const SIPA: Record<string, number> = { '4-6': 1.22, '7-12': 1.0, '13-16': 0.9 };

const fc = ref<number | null>(null);
const tas = ref<number | null>(null);

const si = computed(() => indiceShock(fc.value, tas.value));

const interp = computed(() => {
  const v = si.value;
  if (v === null) return { label: 'Introduce FC y TAS', detail: '', sev: 'neutral' as const };
  if (grupo.value !== 'adulto') {
    const cut = SIPA[grupo.value];
    return v > cut
      ? { label: 'SIPA elevado', detail: `> ${cut.toFixed(2).replace('.', ',')} · lesión grave / necesidad de transfusión`, sev: 'severe' as const }
      : { label: 'SIPA normal', detail: `Punto de corte ${cut.toFixed(2).replace('.', ',')}`, sev: 'mild' as const };
  }
  if (v >= 1.4) return { label: 'Shock grave', detail: 'Hemorragia masiva probable', sev: 'severe' as const };
  if (v >= 1.0) return { label: 'Shock probable', detail: 'Riesgo de transfusión masiva', sev: 'severe' as const };
  if (v >= 0.9) return { label: 'Anormal', detail: 'Hipoperfusión incipiente · reevaluar', sev: 'moderate' as const };
  if (v >= 0.5) return { label: 'Normal', detail: '', sev: 'mild' as const };
  return { label: 'Bajo', detail: 'Comprobar datos (bradicardia / HTA)', sev: 'neutral' as const };
});

function reset() {
  fc.value = tas.value = null;
  grupo.value = 'adulto';
}
</script>

<style scoped>
.grid2 {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 220px), 1fr));
  gap: 0.9rem;
}
</style>
