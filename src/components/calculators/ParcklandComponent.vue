<template>
  <CalcShell
    title="Fluidoterapia del quemado"
    subtitle="Parkland (4 ml) o ABLS (2 ml adulto · 3 ml niño · 4 ml eléctrica) × kg × % SCQ, con ajuste por horas transcurridas."
    tag="Quemados"
    trigger-label="Parkland / ABLS"
    :standalone="standalone"
    @reset="reset"
  >
    <OptionGroup v-model="formula" label="Fórmula" :options="formulas" :show-points="false" />
    <div class="grid2">
      <NumField v-model="peso" label="Peso" unit="kg" :min="2" :max="250" :presets="[10, 20, 50, 70, 90]" />
      <NumField v-model="scq" label="SCQ (2.º prof. + 3.er grado)" unit="%" :min="1" :max="100" hint="No sumar quemaduras de 1.er grado" />
      <NumField v-model="horas" label="Horas desde la quemadura" unit="h" :min="0" :max="8" :step="0.5" hint="Las primeras 8 h cuentan desde la quemadura, no desde la llegada" />
    </div>

    <template #result>
      <ResultPanel
        :value="ritmo8 !== null ? ritmo8 : null"
        suffix=" ml/h"
        label="Ritmo inicial (hasta la hora 8)"
        :interpretation="total ? `Total 24 h: ${fmt(total)} ml` : 'Introduce peso y % SCQ'"
        :detail="detail"
        :severity="total ? 'moderate' : 'neutral'"
        :rows="rows"
      />
    </template>

    <template #info>
      <h3>Claves</h3>
      <ul>
        <li>Fluidoterapia formal si SCQ &gt; 20 % en adulto o &gt; 10–15 % en niño</li>
        <li>Ringer lactato / cristaloide balanceado templado</li>
        <li>Prehospitalario sin SCQ calculada (ABLS): ≤ 5 años 125 ml/h · 6–13 años 250 ml/h · ≥ 14 años 500 ml/h</li>
        <li>Ajustar por diuresis: adulto 0,5 ml/kg/h (eléctrica 1–1,5) · niño &lt; 30 kg 1 ml/kg/h</li>
        <li>Niño &lt; 30 kg: añadir mantenimiento con glucosa</li>
        <li>Evitar sobrecarga hídrica (“fluid creep”)</li>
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

const formulas = [
  { value: 'parkland', label: 'Parkland · 4 ml/kg/%', sub: 'Clásica' },
  { value: 'abls-a', label: 'ABLS adulto · 2 ml/kg/%', sub: 'Quemadura térmica ≥ 14 años' },
  { value: 'abls-n', label: 'ABLS niño · 3 ml/kg/%', sub: '< 14 años' },
  { value: 'elec', label: 'Eléctrica · 4 ml/kg/%', sub: 'Alto voltaje' },
];

const formula = ref<'parkland' | 'abls-a' | 'abls-n' | 'elec'>('parkland');
const ML: Record<string, number> = { parkland: 4, 'abls-a': 2, 'abls-n': 3, elec: 4 };
const peso = ref<number | null>(70);
const scq = ref<number | null>(null);
const horas = ref<number | null>(0);

const mlKg = computed(() => ML[formula.value]);
const fmt = (n: number) => Math.round(n).toLocaleString('es-ES');

const total = computed(() => (peso.value && scq.value ? mlKg.value * peso.value * Math.min(scq.value, 100) : null));
const first8 = computed(() => (total.value ? total.value / 2 : null));
const ritmo8 = computed(() => {
  if (!first8.value) return null;
  const left = Math.max(0.5, 8 - (horas.value ?? 0));
  return Math.round(first8.value / left);
});
const ritmo16 = computed(() => (total.value ? Math.round(total.value / 2 / 16) : null));

const mantenimiento = computed(() => {
  const w = peso.value;
  if (!w || w >= 30) return null;
  const mlh = w <= 10 ? 4 * w : w <= 20 ? 40 + 2 * (w - 10) : 60 + (w - 20);
  return Math.round(mlh);
});

const diuresis = computed(() => {
  if (!peso.value) return '';
  const k = formula.value === 'elec' ? 1 : peso.value < 30 ? 1 : 0.5;
  return `${(k * peso.value).toFixed(0)} ml/h`;
});

const detail = computed(() =>
  horas.value && first8.value ? `Ajustado a ${Math.max(0, 8 - horas.value)} h restantes de las primeras 8` : '',
);

const rows = computed(() => {
  if (!total.value) return [];
  const r = [
    { k: 'Primeras 8 h (50 %)', v: `${fmt(first8.value!)} ml` },
    { k: 'Siguientes 16 h', v: `${fmt(first8.value!)} ml · ${ritmo16.value} ml/h` },
    { k: 'Diuresis objetivo', v: diuresis.value },
  ];
  if (mantenimiento.value) r.push({ k: '+ Mantenimiento (glucosado)', v: `${mantenimiento.value} ml/h`, hl: true } as any);
  return r;
});


function reset() {
  formula.value = 'parkland';
  peso.value = 70;
  scq.value = null;
  horas.value = 0;
}
</script>

<style scoped>
.grid2 {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 220px), 1fr));
  gap: 0.9rem;
}
</style>
