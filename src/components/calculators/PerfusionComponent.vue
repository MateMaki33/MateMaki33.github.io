<template>
  <CalcShell
    title="Calculadora de perfusiones"
    subtitle="Dosis → ritmo de bomba (ml/h) o ritmo → dosis administrada. Selecciona fármaco y presentación o introduce la cantidad a mano."
    tag="Fármacos"
    trigger-label="Perfusiones"
    :standalone="standalone"
    @reset="reset"
  >
    <!-- ── Fármaco ── -->
    <section class="pf-block">
      <h3 class="pf-title">1 · Fármaco</h3>
      <div class="pf-search">
        <input
          v-model="term"
          type="search"
          placeholder="Buscar fármaco (opcional)…"
          autocomplete="off"
          spellcheck="false"
          @focus="showList = true"
          @blur="onBlur"
          @keydown.enter.prevent="matches[0] && pick(matches[0])"
        />
        <ul v-if="showList && matches.length" class="pf-list" role="listbox">
          <li v-for="f in matches" :key="f.nombre">
            <button type="button" @mousedown.prevent="pick(f)">{{ f.nombre }}</button>
          </li>
        </ul>
      </div>

      <div v-if="drug" class="pf-drug">
        <div class="pf-drug-head">
          <b>{{ drug.nombre }}</b>
          <button type="button" class="pf-link" @click="clearDrug">Quitar</button>
        </div>
        <OptionGroup
          v-if="ampPres.length > 1"
          v-model="presIdx"
          label="Presentación"
          :options="ampPres.map((p) => ({ value: p.i, label: presLabel(p.p) }))"
          :show-points="false"
        />
        <p v-else-if="ampPres.length" class="pf-pres">{{ presLabel(ampPres[0].p) }}</p>
        <details v-if="drug.dosis?.length" class="pf-ref">
          <summary>Dosis de referencia</summary>
          <p v-for="d in drug.dosis" :key="d.tipo + d.descripcion"><b>{{ d.tipo }}:</b> {{ d.descripcion }}</p>
        </details>
      </div>
    </section>

    <!-- ── Preparación ── -->
    <section class="pf-block">
      <h3 class="pf-title">2 · Preparación</h3>
      <div class="pf-grid">
        <NumField
          v-if="pres"
          v-model="nAmp"
          :label="`Nº de ${pres.forma}s`"
          :min="0.25"
          :max="50"
          :step="0.5"
          :presets="[0.5, 1, 2, 3, 4, 5]"
          :hint="`= ${fmtQ(totalBase)} ${baseUnit}`"
        />
        <div v-else class="pf-manual">
          <NumField v-model="manualQty" label="Cantidad de fármaco" :min="0" :max="100000" />
          <OptionGroup v-model="manualUnit" label="Unidad" :options="massUnits" :show-points="false" row />
        </div>
        <div>
          <NumField v-model="volSuero" label="Volumen de suero" unit="ml" :min="1" :max="1000" :step="10" :presets="[20, 50, 100, 250, 500]" />
          <label v-if="pres?.volumen" class="pf-check">
            <input v-model="sumarVol" type="checkbox" />
            Sumar volumen del fármaco ({{ fmtQ(drugVol) }} ml)
          </label>
        </div>
      </div>
      <p class="pf-conc">
        Concentración: <b>{{ concLabel }}</b>
        <span v-if="volFinal"> · volumen final {{ fmtQ(volFinal) }} ml</span>
      </p>
    </section>

    <!-- ── Dosis ── -->
    <section class="pf-block">
      <h3 class="pf-title">3 · {{ modo === 'dosis' ? 'Dosis pautada' : 'Ritmo de la bomba' }}</h3>
      <OptionGroup v-model="modo" label="Calcular" :options="modoOpts" :show-points="false" row />

      <div class="pf-grid">
        <NumField v-if="modo === 'dosis'" v-model="dosis" label="Dosis" :min="0" :max="100000" :step="doseStep" />
        <NumField v-else v-model="ritmo" label="Ritmo" unit="ml/h" :min="0" :max="999" :step="0.5" />
        <NumField v-if="perKg" v-model="peso" label="Peso" unit="kg" :min="1" :max="250" :presets="[50, 60, 70, 80, 90, 100]" />
      </div>

      <div class="pf-units">
        <OptionGroup v-model="doseUnit" label="Unidad" :options="doseUnitOpts" :show-points="false" row />
        <OptionGroup v-model="perKg" label="Por peso" :options="kgOpts" :show-points="false" row />
        <OptionGroup v-model="perTime" label="Tiempo" :options="timeOpts" :show-points="false" row />
      </div>
    </section>

    <template #result>
      <ResultPanel
        :value="mainValue"
        :suffix="mainSuffix"
        :label="modo === 'dosis' ? 'Ritmo de bomba' : 'Dosis administrada'"
        :interpretation="mainInterp"
        :detail="warning"
        :severity="warning ? 'moderate' : mainValue ? 'mild' : 'neutral'"
        :rows="rows"
      />
    </template>
  </CalcShell>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import CalcShell from '../calc/CalcShell.vue';
import NumField from '../calc/NumField.vue';
import OptionGroup from '../calc/OptionGroup.vue';
import ResultPanel from '../calc/ResultPanel.vue';
import { FARMACOS } from '../../data/farmacos';

defineProps<{ standalone?: boolean }>();

type Unit = 'mcg' | 'mg' | 'g' | 'UI';
interface Pres {
  forma: string;
  cantidad: { valor: number; unidad: string };
  volumen?: { valor: number; unidad: string };
}
interface Drug { nombre: string; presentaciones: Pres[]; dosis?: { tipo: string; descripcion: string }[] }

const ALL = (Object.values(FARMACOS) as Drug[]).sort((a, b) => a.nombre.localeCompare(b.nombre));
const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// ── Fármaco ──
const term = ref('');
const showList = ref(false);
const drug = ref<Drug | null>(null);
const presIdx = ref(0);

const matches = computed(() => {
  const t = norm(term.value.trim());
  if (t.length < 2) return [];
  const starts = ALL.filter((f) => norm(f.nombre).startsWith(t));
  const contains = ALL.filter((f) => !norm(f.nombre).startsWith(t) && norm(f.nombre).includes(t));
  return [...starts, ...contains].slice(0, 10);
});

const isMass = (u: string) => ['mcg', 'mg', 'g', 'UI'].includes(u);
// Solo presentaciones parenterales con cantidad en masa/UI
const ampPres = computed(() =>
  (drug.value?.presentaciones ?? [])
    .map((p, i) => ({ p, i }))
    .filter(({ p }) => isMass(p.cantidad?.unidad) && !/comprimido|supositorio|gotas|sobre|parche/i.test(p.forma)),
);
const pres = computed<Pres | null>(() => {
  if (!drug.value) return null;
  const found = ampPres.value.find((x) => x.i === presIdx.value) ?? ampPres.value[0];
  return found?.p ?? null;
});

function pick(f: Drug) {
  drug.value = f;
  term.value = '';
  showList.value = false;
  presIdx.value = ampPres.value[0]?.i ?? 0;
  nAmp.value = 1;
  const u = pres.value?.cantidad.unidad as Unit | undefined;
  if (u === 'UI') doseUnit.value = 'UI';
  else if (doseUnit.value === 'UI') doseUnit.value = 'mg';
}
function clearDrug() {
  drug.value = null;
}
function onBlur() {
  setTimeout(() => (showList.value = false), 150);
}
const presLabel = (p: Pres) =>
  `${p.forma} ${fmtQ(p.cantidad.valor)} ${p.cantidad.unidad}${p.volumen ? ` / ${fmtQ(p.volumen.valor)} ml` : ''}`;

// ── Preparación ──
const nAmp = ref<number | null>(1);
const manualQty = ref<number | null>(null);
const manualUnit = ref<Unit>('mg');
const volSuero = ref<number | null>(100);
const sumarVol = ref(false);

const massUnits = [
  { value: 'mcg', label: 'mcg' },
  { value: 'mg', label: 'mg' },
  { value: 'g', label: 'g' },
  { value: 'UI', label: 'UI' },
];

const toBase = (v: number, u: string) => (u === 'mcg' ? v / 1000 : u === 'g' ? v * 1000 : v); // mg o UI
const baseUnit = computed(() => ((pres.value?.cantidad.unidad ?? manualUnit.value) === 'UI' ? 'UI' : 'mg'));
const totalBase = computed(() => {
  if (pres.value) return toBase(pres.value.cantidad.valor, pres.value.cantidad.unidad) * (nAmp.value ?? 0);
  return manualQty.value ? toBase(manualQty.value, manualUnit.value) : 0;
});
const drugVol = computed(() => (pres.value?.volumen ? pres.value.volumen.valor * (nAmp.value ?? 0) : 0));
const volFinal = computed(() => (volSuero.value ? volSuero.value + (sumarVol.value ? drugVol.value : 0) : 0));
const conc = computed(() => (totalBase.value && volFinal.value ? totalBase.value / volFinal.value : 0)); // mg/ml o UI/ml

// ── Dosis ──
const modo = ref<'dosis' | 'ritmo'>('dosis');
const modoOpts = [
  { value: 'dosis', label: 'Dosis → ml/h' },
  { value: 'ritmo', label: 'ml/h → dosis' },
];
const dosis = ref<number | null>(null);
const ritmo = ref<number | null>(null);
const peso = ref<number | null>(70);
const doseUnit = ref<Unit>('mcg');
const perKg = ref(true);
const perTime = ref<'min' | 'h'>('min');

const doseUnitOpts = computed(() =>
  baseUnit.value === 'UI'
    ? [{ value: 'UI', label: 'UI' }]
    : [
        { value: 'mcg', label: 'mcg' },
        { value: 'mg', label: 'mg' },
        { value: 'g', label: 'g' },
      ],
);
watch(baseUnit, (u) => {
  if (u === 'UI') doseUnit.value = 'UI';
  else if (doseUnit.value === 'UI') doseUnit.value = 'mg';
});
const kgOpts = [
  { value: true, label: '/kg' },
  { value: false, label: 'Total' },
];
const timeOpts = [
  { value: 'min', label: '/min' },
  { value: 'h', label: '/h' },
];
const doseStep = computed(() => (doseUnit.value === 'mcg' && perKg.value ? 0.01 : 0.1));

const unitLabel = computed(() => `${doseUnit.value}${perKg.value ? '/kg' : ''}/${perTime.value}`);
const factor = computed(() => {
  // multiplica la dosis (en su unidad) para obtener base/h
  const w = perKg.value ? peso.value ?? 0 : 1;
  const t = perTime.value === 'min' ? 60 : 1;
  return toBase(1, doseUnit.value) * w * t;
});

const mlh = computed(() => {
  if (modo.value !== 'dosis' || !dosis.value || !conc.value || !factor.value) return null;
  return (dosis.value * factor.value) / conc.value;
});
const dosisCalc = computed(() => {
  if (modo.value !== 'ritmo' || !ritmo.value || !conc.value || !factor.value) return null;
  return (ritmo.value * conc.value) / factor.value;
});

// ── Formato ──
function fmtQ(n: number) {
  if (!Number.isFinite(n)) return '—';
  const d = Math.abs(n) >= 100 ? 0 : Math.abs(n) >= 10 ? 1 : Math.abs(n) >= 1 ? 2 : 3;
  return Number(n.toFixed(d)).toLocaleString('es-ES');
}
const concLabel = computed(() => {
  if (!conc.value) return '—';
  if (baseUnit.value === 'UI') return `${fmtQ(conc.value)} UI/ml`;
  return conc.value < 1 ? `${fmtQ(conc.value * 1000)} mcg/ml` : `${fmtQ(conc.value)} mg/ml`;
});

const mainValue = computed(() => {
  if (mlh.value !== null) return fmtQ(mlh.value);
  if (dosisCalc.value !== null) return fmtQ(dosisCalc.value);
  return null;
});
const mainSuffix = computed(() => (modo.value === 'dosis' ? ' ml/h' : ` ${unitLabel.value}`));
const mainInterp = computed(() => {
  if (!conc.value) return 'Define cantidad de fármaco y volumen';
  if (modo.value === 'dosis') return dosis.value ? `${fmtQ(dosis.value)} ${unitLabel.value}` : 'Introduce la dosis';
  return ritmo.value ? `a ${fmtQ(ritmo.value)} ml/h` : 'Introduce el ritmo';
});
const warning = computed(() => {
  if (perKg.value && !peso.value) return 'Falta el peso';
  if (mlh.value !== null && mlh.value > 999) return 'Ritmo > 999 ml/h · revisar unidades o concentrar';
  if (mlh.value !== null && mlh.value < 0.5) return 'Ritmo < 0,5 ml/h · considerar diluir más';
  return '';
});

const rows = computed(() => {
  if (!conc.value || (perKg.value && !peso.value)) return [];
  const r: { k: string; v: string; hl?: boolean }[] = [];
  const per1 = conc.value / factor.value; // dosis por 1 ml/h
  r.push({ k: '1 ml/h equivale a', v: `${fmtQ(per1)} ${unitLabel.value}`, hl: true });
  const hourly = modo.value === 'dosis' && dosis.value ? dosis.value * factor.value : dosisCalc.value !== null ? ritmo.value! * conc.value : null;
  if (hourly) r.push({ k: 'Fármaco por hora', v: `${fmtQ(hourly)} ${baseUnit.value}/h` });
  const rate = mlh.value ?? ritmo.value;
  if (rate && volFinal.value) r.push({ k: 'Duración de la bolsa', v: `${fmtQ(volFinal.value / rate)} h` });
  if (rate) r.push({ k: 'Macrogotero (20 gt/ml)', v: `${fmtQ((rate / 60) * 20)} gt/min` });
  return r;
});


// Deep link desde el vademécum: /escalas/perfusiones?f=NOMBRE
onMounted(() => {
  const q = new URLSearchParams(location.search).get('f');
  if (!q) return;
  const f = ALL.find((d) => norm(d.nombre) === norm(q));
  if (f) pick(f);
});

function reset() {
  drug.value = null;
  term.value = '';
  nAmp.value = 1;
  manualQty.value = null;
  manualUnit.value = 'mg';
  volSuero.value = 100;
  sumarVol.value = false;
  modo.value = 'dosis';
  dosis.value = ritmo.value = null;
  peso.value = 70;
  doseUnit.value = 'mcg';
  perKg.value = true;
  perTime.value = 'min';
}
</script>

<style scoped>
.pf-block {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  padding: 0.9rem;
  border: 1px solid rgba(45, 156, 219, 0.16);
  border-radius: var(--radius-card);
  background: rgba(5, 16, 30, 0.45);
}
.pf-title {
  margin: 0;
  font-size: 0.8rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--neon-glow);
}
.pf-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 240px), 1fr));
  gap: 0.9rem;
}
.pf-manual { display: flex; flex-direction: column; gap: 0.5rem; }
.pf-units {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 180px), 1fr));
  gap: 0.7rem;
}
.pf-search { position: relative; }
.pf-list {
  position: absolute;
  z-index: 10;
  inset: calc(100% + 4px) 0 auto;
  margin: 0;
  padding: 0.3rem;
  list-style: none;
  max-height: 280px;
  overflow-y: auto;
  background: #0b1c31;
  border: 1px solid var(--color-card-border-hover);
  border-radius: 10px;
  box-shadow: 0 16px 40px rgba(0, 0, 0, 0.6);
}
.pf-list li { margin: 0; padding: 0; }
.pf-list li::before { display: none; }
.pf-list button {
  width: 100%;
  text-align: left;
  padding: 0.6rem 0.75rem;
  border: none;
  border-radius: 7px;
  background: transparent;
  color: var(--color-text);
  font-family: var(--font-display);
  font-size: 0.95rem;
  letter-spacing: 0.03em;
  cursor: pointer;
}
.pf-list button:hover { background: rgba(45, 156, 219, 0.15); }
.pf-drug { display: flex; flex-direction: column; gap: 0.6rem; }
.pf-drug-head { display: flex; justify-content: space-between; align-items: center; }
.pf-drug-head b { font-family: var(--font-display); font-size: 1.15rem; letter-spacing: 0.04em; color: #fff; }
.pf-link {
  background: none;
  border: none;
  color: rgba(228, 239, 248, 0.5);
  font-size: 0.8rem;
  text-decoration: underline;
  cursor: pointer;
}
.pf-pres { margin: 0; font-family: var(--font-mono); font-size: 0.85rem; color: var(--color-subtitle); }
.pf-ref {
  font-size: 0.82rem;
  color: rgba(228, 239, 248, 0.7);
  border-top: 1px dashed rgba(45, 156, 219, 0.2);
  padding-top: 0.5rem;
}
.pf-ref summary {
  cursor: pointer;
  font-family: var(--font-display);
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  font-size: 0.78rem;
  color: var(--color-subtitle);
}
.pf-ref p { margin: 0.4rem 0 0; font-size: 0.82rem; }
.pf-ref b { color: var(--color-subtitle); text-transform: capitalize; }
.pf-check {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-top: 0.5rem;
  text-transform: none;
  font-family: var(--font-family);
  font-size: 0.82rem;
  letter-spacing: 0;
  color: rgba(228, 239, 248, 0.7);
  cursor: pointer;
}
.pf-check input { width: 18px; height: 18px; accent-color: var(--color-primary); }
.pf-conc { margin: 0; font-size: 0.88rem; color: rgba(228, 239, 248, 0.7); }
.pf-conc b { font-family: var(--font-mono); color: var(--neon-glow); font-weight: 500; }
</style>
