<template>
  <CalcShell
    title="Superficie corporal quemada"
    subtitle="Tabla de Lund-Browder ajustada por edad (niño y adulto). Marca la fracción quemada de cada región (solo 2.º profundo y 3.er grado)."
    tag="Quemados"
    trigger-label="% SCQ (Lund-Browder)"
    :standalone="standalone"
    @reset="reset"
  >
    <OptionGroup v-model="ageIdx" label="Edad" :options="ageOpts" :show-points="false" row />

    <div class="regions">
      <div v-for="r in regiones" :key="r.nombre" class="region" :class="{ 'is-on': estado[r.nombre] > 0 }">
        <div class="region-head">
          <span class="region-name">{{ r.nombre }}</span>
          <span class="region-pct">
            <b>{{ fmt(r.vals[ageIdx] * estado[r.nombre]) }}</b> / {{ r.vals[ageIdx] }} %
          </span>
        </div>
        <div class="fracs" role="radiogroup" :aria-label="r.nombre">
          <button
            v-for="f in fracciones"
            :key="f.v"
            type="button"
            role="radio"
            :aria-checked="estado[r.nombre] === f.v"
            class="frac"
            :class="{ 'is-on': estado[r.nombre] === f.v }"
            @click="estado[r.nombre] = f.v"
          >{{ f.label }}</button>
        </div>
      </div>
    </div>

    <NumField v-model="peso" label="Peso (opcional · fluidoterapia)" unit="kg" :min="2" :max="250" />

    <template #result>
      <ResultPanel
        :value="fmt(totalScq)"
        suffix="%"
        label="Superficie quemada"
        :interpretation="gravedad.label"
        :detail="gravedad.detail"
        :severity="gravedad.sev"
        :rows="rows"
      />
    </template>

    <template #info>
      <h3>Recordatorios</h3>
      <ul>
        <li>Regla de la palma: la palma del paciente con dedos ≈ 1 % SCQ (útil en quemaduras parcheadas)</li>
        <li>Regla de los 9 (adulto): cabeza 9 · cada brazo 9 · tronco anterior 18 · posterior 18 · cada pierna 18 · periné 1</li>
        <li>No incluir eritema / 1.er grado en el cálculo</li>
        <li>Criterios ABA: menor ≤ 10 % niño / ≤ 15 % adulto · mayor &gt; 20 % niño / &gt; 25 % adulto o &gt; 10 % de 3.er grado</li>
      </ul>
    </template>
  </CalcShell>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import CalcShell from '../calc/CalcShell.vue';
import NumField from '../calc/NumField.vue';
import OptionGroup from '../calc/OptionGroup.vue';
import ResultPanel from '../calc/ResultPanel.vue';

defineProps<{ standalone?: boolean }>();

// Lund-Browder — % SCT por región completa (ambos lados).
// Columnas: <1 · 1-4 · 5-9 · 10-14 · 15 · adulto. Cada columna suma 100.
const ageOpts = [
  { value: 0, label: '< 1 a' },
  { value: 1, label: '1–4 a' },
  { value: 2, label: '5–9 a' },
  { value: 3, label: '10–14 a' },
  { value: 4, label: '15 a' },
  { value: 5, label: 'Adulto' },
];
const regiones = [
  { nombre: 'Cabeza', vals: [19, 17, 13, 11, 9, 7] },
  { nombre: 'Cuello', vals: [2, 2, 2, 2, 2, 2] },
  { nombre: 'Tronco anterior', vals: [13, 13, 13, 13, 13, 13] },
  { nombre: 'Tronco posterior', vals: [13, 13, 13, 13, 13, 13] },
  { nombre: 'Nalgas (ambas)', vals: [5, 5, 5, 5, 5, 5] },
  { nombre: 'Genitales', vals: [1, 1, 1, 1, 1, 1] },
  { nombre: 'Brazos (ambos)', vals: [8, 8, 8, 8, 8, 8] },
  { nombre: 'Antebrazos (ambos)', vals: [6, 6, 6, 6, 6, 6] },
  { nombre: 'Manos (ambas)', vals: [5, 5, 5, 5, 5, 5] },
  { nombre: 'Muslos (ambos)', vals: [11, 13, 16, 17, 18, 19] },
  { nombre: 'Piernas (ambas)', vals: [10, 10, 11, 12, 13, 14] },
  { nombre: 'Pies (ambos)', vals: [7, 7, 7, 7, 7, 7] },
];
const fracciones = [
  { v: 0, label: '0' },
  { v: 0.25, label: '¼' },
  { v: 0.5, label: '½' },
  { v: 0.75, label: '¾' },
  { v: 1, label: 'Todo' },
];

const ageIdx = ref(1);
const peso = ref<number | null>(null);
const initEstado = () => Object.fromEntries(regiones.map((r) => [r.nombre, 0])) as Record<string, number>;
const estado = reactive(initEstado());

const fmt = (n: number) => Number(n.toFixed(2)).toLocaleString('es-ES');
const isChild = computed(() => ageIdx.value <= 3);

const totalScq = computed(() => regiones.reduce((s, r) => s + r.vals[ageIdx.value] * estado[r.nombre], 0));

const gravedad = computed(() => {
  const s = totalScq.value;
  if (s === 0) return { label: 'Sin superficie marcada', detail: '', sev: 'neutral' as const };
  const [menor, mayor] = isChild.value ? [10, 20] : [15, 25];
  if (s <= menor) return { label: 'Quemadura menor (por extensión)', detail: 'Valorar localización y profundidad', sev: 'mild' as const };
  if (s <= mayor) return { label: 'Quemadura moderada', detail: 'Iniciar fluidoterapia · valorar UGQ', sev: 'moderate' as const };
  return { label: 'Quemadura mayor', detail: 'Unidad de Grandes Quemados', sev: 'severe' as const };
});

const rows = computed(() => {
  if (!peso.value || !totalScq.value) return [];
  const t4 = 4 * peso.value * totalScq.value;
  const abls = (isChild.value ? 3 : 2) * peso.value * totalScq.value;
  return [
    { k: 'Parkland 4 ml · 24 h', v: `${Math.round(t4)} ml` },
    { k: 'Parkland · ritmo 8 h', v: `${Math.round(t4 / 16)} ml/h`, hl: true },
    { k: `ABLS ${isChild.value ? 3 : 2} ml · 24 h`, v: `${Math.round(abls)} ml` },
    { k: 'ABLS · ritmo 8 h', v: `${Math.round(abls / 16)} ml/h`, hl: true },
  ];
});


function reset() {
  Object.assign(estado, initEstado());
  peso.value = null;
}
</script>

<style scoped>
.regions {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 280px), 1fr));
  gap: 0.5rem;
}
.region {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  padding: 0.55rem 0.65rem;
  border-radius: 10px;
  border: 1px solid rgba(45, 156, 219, 0.16);
  background: rgba(5, 16, 30, 0.55);
  transition: border-color 0.15s, background 0.15s;
}
.region.is-on {
  border-color: rgba(251, 146, 60, 0.55);
  background: rgba(251, 146, 60, 0.07);
}
.region-head { display: flex; justify-content: space-between; align-items: baseline; gap: 0.5rem; }
.region-name {
  font-family: var(--font-display);
  font-weight: 600;
  font-size: 0.9rem;
  letter-spacing: 0.02em;
}
.region-pct { font-family: var(--font-mono); font-size: 0.78rem; color: rgba(228, 239, 248, 0.45); }
.region-pct b { color: #fb923c; font-weight: 500; }
.fracs { display: grid; grid-template-columns: repeat(5, 1fr); gap: 0.25rem; }
.frac {
  min-height: 38px;
  border-radius: 7px;
  border: 1px solid rgba(45, 156, 219, 0.18);
  background: transparent;
  color: rgba(228, 239, 248, 0.6);
  font-family: var(--font-display);
  font-weight: 600;
  font-size: 0.9rem;
  cursor: pointer;
  touch-action: manipulation;
}
.frac:hover { border-color: rgba(251, 146, 60, 0.5); color: #fff; }
.frac.is-on { background: #fb923c; border-color: #fb923c; color: #1a0e04; }
</style>
