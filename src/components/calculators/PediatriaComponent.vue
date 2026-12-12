<template>
  <CalcShell
    title="Pediatría · peso, dosis y material"
    subtitle="Peso estimado por edad (APLS) o real, dosis de emergencia con volumen a cargar y tamaño de material."
    tag="Pediatría"
    trigger-label="Peso y dosis pediátricas"
    :standalone="standalone"
    @reset="reset"
  >
    <OptionGroup v-model="modo" label="Peso" :options="modoOpts" :show-points="false" row />

    <div v-if="modo === 'edad'" class="grid2">
      <NumField v-model="anios" label="Edad" unit="años" :min="0" :max="14" :presets="[1, 2, 4, 6, 8, 10, 12]" />
      <NumField v-model="meses" label="Meses" unit="m" :min="0" :max="11" hint="Solo para menores de 1 año o ajuste fino" />
    </div>
    <NumField v-else v-model="pesoReal" label="Peso real" unit="kg" :min="1" :max="80" :step="0.5" :presets="[5, 10, 15, 20, 30, 40]" />

    <section v-if="w" class="block">
      <h3 class="block-title">Fármacos de emergencia · {{ fmt(w) }} kg</h3>
      <div class="drug-table" role="table">
        <div class="dt-row dt-head" role="row">
          <span role="columnheader">Fármaco</span>
          <span role="columnheader">Pauta</span>
          <span role="columnheader">Dosis</span>
          <span role="columnheader">Cargar</span>
        </div>
        <template v-for="g in grupos" :key="g.titulo">
          <div class="dt-group" role="row"><span role="cell">{{ g.titulo }}</span></div>
          <div v-for="d in g.items" :key="d.n + d.pauta" class="dt-row" role="row">
            <span class="dt-name" role="cell">{{ d.n }}<small v-if="d.pres">{{ d.pres }}</small></span>
            <span class="dt-pauta" role="cell">{{ d.pauta }}</span>
            <span class="dt-dose" role="cell">{{ d.dosis }}<small v-if="d.capped" class="cap">máx</small></span>
            <span class="dt-vol" role="cell">{{ d.vol }}</span>
          </div>
        </template>
      </div>
    </section>

    <section v-if="w" class="block">
      <h3 class="block-title">Material y constantes</h3>
      <dl class="kv">
        <div v-for="r in material" :key="r.k"><dt>{{ r.k }}</dt><dd>{{ r.v }}</dd></div>
      </dl>
    </section>

    <template #result>
      <ResultPanel
        :value="w ? fmt(w) : null"
        suffix=" kg"
        :label="modo === 'edad' ? 'Peso estimado (APLS)' : 'Peso real'"
        :interpretation="w ? `Adrenalina PCR ${dose(0.01, 1, 'mg')} · Desfib. ${Math.min(Math.round(4 * w), 200)} J` : 'Introduce edad o peso'"
        :detail="w ? `Bolo de fluidos ${Math.round(10 * w)} ml · Glucosa 10 % ${fmt(2 * w)} ml` : ''"
        :severity="w ? 'moderate' : 'neutral'"
      />
    </template>

    <template #info>
      <h3>Fórmulas</h3>
      <ul>
        <li>Peso APLS: &lt; 1 a (0,5 × meses) + 4 · 1–5 a (2 × años) + 8 · 6–12 a (3 × años) + 7</li>
        <li>TET con balón: edad/4 + 3,5 · sin balón: edad/4 + 4 · profundidad oral ≈ edad/2 + 12 cm</li>
        <li>Dosis limitadas a la máxima de adulto (marcadas “máx”)</li>
        <li>Diluciones según la chuleta de trauma pediátrico (adrenalina 1:10.000 = 1 mg en 10 ml)</li>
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
import pedData from '../../collections/trauma_pediatrico.json';

defineProps<{ standalone?: boolean }>();

const modo = ref<'edad' | 'real'>('edad');
const modoOpts = [
  { value: 'edad', label: 'Estimar por edad' },
  { value: 'real', label: 'Peso real' },
];
const anios = ref<number | null>(null);
const meses = ref<number | null>(null);
const pesoReal = ref<number | null>(null);

const edadAnios = computed(() => (anios.value ?? 0) + (meses.value ?? 0) / 12);

const w = computed<number | null>(() => {
  if (modo.value === 'real') return pesoReal.value && pesoReal.value > 0 ? pesoReal.value : null;
  const totalM = (anios.value ?? 0) * 12 + (meses.value ?? 0);
  if (anios.value === null && meses.value === null) return null;
  if (totalM < 12) return Math.round((0.5 * totalM + 4) * 10) / 10;
  const y = totalM / 12;
  return Math.round((y <= 5 ? 2 * y + 8 : 3 * y + 7) * 10) / 10;
});

const fmt = (n: number, d = 1) => Number(n.toFixed(d)).toLocaleString('es-ES');

/** Dosis en texto con tope de adulto */
function dose(perKg: number, max: number, unit: string) {
  const v = Math.min(perKg * w.value!, max);
  return `${fmt(v, v < 1 ? 2 : 1)} ${unit}`;
}

interface Row { n: string; pres?: string; pauta: string; dosis: string; vol: string; capped?: boolean }
function row(n: string, pauta: string, perKg: number, max: number, unit: string, conc?: number, concUnit = 'ml', pres?: string): Row {
  const raw = perKg * w.value!;
  const v = Math.min(raw, max);
  const vol = conc ? `${fmt(v / conc, v / conc < 1 ? 2 : 1)} ${concUnit}` : '—';
  return { n, pres, pauta, dosis: `${fmt(v, v < 1 ? 2 : 1)} ${unit}`, vol, capped: raw > max };
}

const grupos = computed(() => {
  if (!w.value) return [];
  return [
    {
      titulo: 'Parada / arritmia',
      items: [
        row('Adrenalina IV/IO', '0,01 mg/kg', 0.01, 1, 'mg', 0.1, 'ml', '1:10.000 (0,1 mg/ml)'),
        row('Amiodarona', '5 mg/kg', 5, 300, 'mg', 50, 'ml', '50 mg/ml sin diluir'),
        { n: 'Desfibrilación', pauta: '4 J/kg', dosis: `${Math.min(Math.round(4 * w.value), 200)} J`, vol: '—', capped: 4 * w.value > 200 },
        { n: 'Cardioversión sincr.', pauta: '1 → 2 J/kg', dosis: `${Math.round(w.value)} → ${Math.round(2 * w.value)} J`, vol: '—' },
      ],
    },
    {
      titulo: 'Shock / hemorragia / metabólico',
      items: [
        row('Bolo cristaloide', '10 ml/kg', 10, 1000, 'ml'),
        row('Ácido tranexámico', '15 mg/kg', 15, 1000, 'mg', 100, 'ml', '100 mg/ml'),
        row('Glucosa 10 %', '2 ml/kg', 2, 250, 'ml'),
        row('Adrenalina IM (anafilaxia)', '0,01 mg/kg', 0.01, 0.5, 'mg', 1, 'ml', '1 mg/ml sin diluir'),
      ],
    },
    {
      titulo: 'Analgesia / sedación / convulsión',
      items: [
        row('Fentanilo IV/IN', '1 mcg/kg (hasta 2)', 1, 100, 'mcg', 50, 'ml', '50 mcg/ml'),
        row('Ketamina analgesia', '0,5 mg/kg', 0.5, 50, 'mg', 50, 'ml', '50 mg/ml'),
        row('Midazolam IV', '0,15 mg/kg', 0.15, 5, 'mg', 5, 'ml', '5 mg/ml'),
        row('Midazolam IN/bucal', '0,3 mg/kg', 0.3, 10, 'mg', 5, 'ml', '5 mg/ml'),
      ],
    },
    {
      titulo: 'Secuencia rápida de intubación',
      items: [
        row('Etomidato', '0,3 mg/kg', 0.3, 20, 'mg', 2, 'ml', '2 mg/ml'),
        row('Ketamina inducción', '2 mg/kg', 2, 150, 'mg', 50, 'ml', '50 mg/ml'),
        row('Rocuronio', '1 mg/kg', 1, 100, 'mg', 10, 'ml', '10 mg/ml'),
        row('Succinilcolina', '2 mg/kg (lactante) · 1 mg/kg', 1, 150, 'mg', 50, 'ml', '50 mg/ml'),
      ],
    },
  ];
});

const LMA = (kg: number) =>
  kg < 5 ? '1' : kg < 10 ? '1,5' : kg < 20 ? '2' : kg < 30 ? '2,5' : kg < 50 ? '3' : kg < 70 ? '4' : '5';

// Fila de constantes del JSON más cercana a la edad
const constantes = pedData.trauma_pediatrico.constantes;
function filaConstantes(y: number) {
  const ages: [number, number][] = [[0.5, 2], [1, 3], [2, 4], [4, 5], [6, 6], [8, 7], [10, 8], [12, 9], [14, 10]];
  let idx = 1;
  for (const [a, i] of ages) if (y >= a) idx = i;
  return constantes.filas[idx];
}

const material = computed(() => {
  if (!w.value) return [];
  const y = modo.value === 'edad' ? edadAnios.value : null;
  const out: { k: string; v: string }[] = [];
  if (y !== null && y >= 1) {
    out.push({ k: 'TET con balón', v: `${fmt(Math.round((y / 4 + 3.5) * 2) / 2)} mm` });
    out.push({ k: 'TET sin balón', v: `${fmt(Math.round((y / 4 + 4) * 2) / 2)} mm` });
    out.push({ k: 'Profundidad oral', v: `≈ ${Math.round(y / 2 + 12)} cm` });
  } else if (y !== null) {
    out.push({ k: 'TET', v: 'RN 3,0–3,5 · lactante 3,5 (balón) / 4,0' });
  }
  out.push({ k: 'Mascarilla laríngea', v: `nº ${LMA(w.value)}` });
  if (y !== null) {
    const f = filaConstantes(y);
    out.push({ k: `Constantes (${f[0]})`, v: `FC ${f[2]} · FR ${f[3]} · TA ${f[4]}` });
  }
  return out;
});


function reset() {
  anios.value = meses.value = pesoReal.value = null;
  modo.value = 'edad';
}
</script>

<style scoped>
.grid2 {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 220px), 1fr));
  gap: 0.9rem;
}
.block { display: flex; flex-direction: column; gap: 0.5rem; }
.block-title {
  margin: 0;
  font-size: 0.82rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--neon-glow);
}
.drug-table {
  display: flex;
  flex-direction: column;
  border: 1px solid rgba(45, 156, 219, 0.18);
  border-radius: 10px;
  overflow: hidden;
}
.dt-row {
  display: grid;
  grid-template-columns: 1.6fr 1fr 0.9fr 0.8fr;
  gap: 0.5rem;
  align-items: center;
  padding: 0.45rem 0.7rem;
  border-bottom: 1px solid rgba(45, 156, 219, 0.08);
  font-size: 0.86rem;
}
.dt-head {
  background: rgba(45, 156, 219, 0.08);
  font-family: var(--font-display);
  font-size: 0.7rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--color-subtitle);
}
.dt-group {
  padding: 0.35rem 0.7rem;
  background: rgba(245, 158, 11, 0.06);
  font-family: var(--font-display);
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--neon-orange);
}
.dt-name { display: flex; flex-direction: column; font-weight: 500; }
.dt-name small { font-size: 0.7rem; color: rgba(228, 239, 248, 0.45); font-weight: 400; }
.dt-pauta { font-size: 0.78rem; color: rgba(228, 239, 248, 0.6); }
.dt-dose, .dt-vol { font-family: var(--font-mono); white-space: nowrap; }
.dt-dose { color: var(--color-text); }
.dt-vol { color: var(--neon-glow); }
.cap {
  margin-left: 0.3rem;
  font-size: 0.62rem;
  color: #fca5a5;
  border: 1px solid rgba(239, 68, 68, 0.4);
  border-radius: 4px;
  padding: 0 0.2rem;
}
@media (max-width: 560px) {
  .dt-row { grid-template-columns: 1fr auto; row-gap: 0.1rem; }
  .dt-head { display: none; }
  .dt-pauta { grid-column: 1; grid-row: 2; }
  .dt-dose { grid-column: 2; grid-row: 1; text-align: right; }
  .dt-vol { grid-column: 2; grid-row: 2; text-align: right; }
}
.kv { margin: 0; display: flex; flex-direction: column; gap: 0.2rem; }
.kv > div {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.4rem 0.1rem;
  border-bottom: 1px dashed rgba(45, 156, 219, 0.14);
  font-size: 0.88rem;
}
.kv dt { color: rgba(228, 239, 248, 0.6); }
.kv dd { margin: 0; font-family: var(--font-mono); text-align: right; }
</style>
