<template>
  <CalcShell
    title="Escala Madrid-DIRECT"
    subtitle="Predicción de oclusión de gran vaso en Código Ictus para decidir traslado directo a centro con trombectomía."
    tag="Ictus"
    trigger-label="Madrid-DIRECT"
    :standalone="standalone"
    @reset="reset"
  >
    <div class="crit-list">
      <CheckTile
        v-for="(item, i) in items"
        :key="item.nombre"
        v-model="sel[i]"
        :label="item.nombre"
        :sub="sel[i] ? item.puntos[1].descripcion : item.puntos[0].descripcion"
        points="+1"
        tone="warn"
      />
    </div>

    <div class="grid2">
      <NumField v-model="tas" label="TA sistólica" unit="mmHg" :min="60" :max="280" :step="5" :badge="penTas ? `−${penTas}` : 0" />
      <NumField v-model="edad" label="Edad" unit="años" :min="18" :max="110" :badge="penEdad ? `−${penEdad}` : 0" />
    </div>

    <template #result>
      <ResultPanel
        :value="total"
        label="Madrid-DIRECT"
        :interpretation="accion"
        :detail="`Base ${base} · TAS −${penTas} · edad −${penEdad}`"
        :severity="total >= 2 ? 'severe' : 'mild'"
      />
    </template>

    <template #info>
      <h3>Penalizaciones</h3>
      <ul>
        <li>TAS 180–189 −1 · 190–199 −2 · 200–209 −3 · ≥ 210 −4</li>
        <li>Edad: −1 por cada año por encima de 85</li>
      </ul>
      <h3>Interpretación</h3>
      <ul>
        <li v-for="i in interpretacion" :key="i.rango">{{ i.rango }} → {{ i.accion }}</li>
      </ul>
    </template>
  </CalcShell>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import CalcShell from '../calc/CalcShell.vue';
import CheckTile from '../calc/CheckTile.vue';
import NumField from '../calc/NumField.vue';
import ResultPanel from '../calc/ResultPanel.vue';
import ictusData from '../../collections/ictus.json';

defineProps<{ standalone?: boolean }>();

const md = ictusData.codigo_ictus.evaluacion_inicial.escala_madrid_direct;
const items = md.items.slice(0, 5) as { nombre: string; puntos: { valor: number; descripcion: string }[] }[];
const interpretacion = md.interpretacion_puntuacion;

const sel = reactive<boolean[]>(items.map(() => false));
const tas = ref<number | null>(null);
const edad = ref<number | null>(null);

const base = computed(() => sel.filter(Boolean).length);
const penTas = computed(() => {
  const t = tas.value ?? 0;
  if (t >= 210) return 4;
  if (t >= 200) return 3;
  if (t >= 190) return 2;
  if (t >= 180) return 1;
  return 0;
});
const penEdad = computed(() => (edad.value && edad.value > 85 ? Math.floor(edad.value - 85) : 0));
const total = computed(() => base.value - penTas.value - penEdad.value);

const accion = computed(() =>
  total.value >= 2 ? interpretacion[1].accion : interpretacion[0].accion,
);


function reset() {
  sel.forEach((_, i) => (sel[i] = false));
  tas.value = edad.value = null;
}
</script>

<style scoped>
.crit-list { display: flex; flex-direction: column; gap: 0.5rem; }
.grid2 {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 220px), 1fr));
  gap: 0.9rem;
}
</style>
