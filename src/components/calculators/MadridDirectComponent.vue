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
        :model-value="sel[i]"
        @update:model-value="marca(i, $event)"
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
        :detail="`Exploración ${base} · TAS −${penTas} · edad −${penEdad}`"
        :severity="total === null ? 'neutral' : total >= 2 ? 'severe' : 'mild'"
      />
    </template>

    <template #info>
      <h3>Exploración (0 o 1 cada ítem)</h3>
      <ul>
        <li>Motor: puntúa solo la extremidad que no vence la gravedad (balance 0–2, NIHSS 3–4 en el ítem).</li>
        <li>Desviación de la mirada parcial o forzada (NIHSS 1–2).</li>
        <li>Respuesta a órdenes: no obedece la mitad o más de órdenes sencillas (NIHSS 1–2).</li>
        <li>Reconocimiento del déficit: «¿de quién es este brazo?» y «¿puede mover bien los brazos?»; cualquier respuesta incorrecta puntúa 1.</li>
        <li>Respuesta a órdenes y reconocimiento del déficit se excluyen entre sí (máximo 4 puntos de exploración).</li>
      </ul>
      <h3>Penalizaciones</h3>
      <ul>
        <li>TAS 180–189 −1 · 190–199 −2 · 200–209 −3 · ≥ 210 −4</li>
        <li>Edad: −1 por cada año por encima de 85</li>
      </ul>
      <h3>Interpretación</h3>
      <ul>
        <li v-for="i in interpretacion" :key="i.rango">{{ i.rango }} → {{ i.accion }}</li>
        <li>Además: sin comorbilidades importantes ni contraindicaciones para trombectomía.</li>
        <li>Si queda &lt; 2 solo por la edad y la situación basal es excelente, valorar traslado directo con el neurólogo del hospital de guardia para TM.</li>
      </ul>
      <p>Fuente: Plan de atención a los pacientes con ictus, Comunidad de Madrid 2021, anexo III.</p>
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
import { madridDirect, madridDirectPenEdad, madridDirectPenTas } from '../../utils/escalas';

defineProps<{ standalone?: boolean }>();

const md = ictusData.codigo_ictus.evaluacion_inicial.escala_madrid_direct;
const items = md.items.slice(0, 5) as { nombre: string; puntos: { valor: number; descripcion: string }[] }[];
const interpretacion = md.interpretacion_puntuacion;

const sel = reactive<boolean[]>(items.map(() => false));
const tas = ref<number | null>(null);
const edad = ref<number | null>(null);

const base = computed(() => sel.filter(Boolean).length);
const penTas = computed(() => madridDirectPenTas(tas.value));
const penEdad = computed(() => madridDirectPenEdad(edad.value));
// TAS y edad forman parte de la escala: sin ellas no hay puntuación.
const total = computed(() =>
  tas.value === null || edad.value === null ? null : madridDirect(base.value, tas.value, edad.value),
);

const accion = computed(() => {
  if (total.value === null) return `Introduce ${[tas.value === null && 'TAS', edad.value === null && 'edad'].filter(Boolean).join(' y ')}`;
  return total.value >= 2 ? interpretacion[1].accion : interpretacion[0].accion;
});

// «Respuesta a órdenes» (3) y «Reconocimiento déficit» (4) se excluyen entre sí.
const EXCLUYE: Record<number, number> = { 3: 4, 4: 3 };
function marca(i: number, v: boolean) {
  sel[i] = v;
  if (v && i in EXCLUYE) sel[EXCLUYE[i]] = false;
}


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
