<template>
  <CalcShell
    title="Pediatría · peso, dosis y material"
    subtitle="Peso real o estimado por edad (tabla RCUK/ERC 2025), dosis de emergencia con volumen a cargar y material. Cada fila indica su fuente."
    tag="Pediatría"
    trigger-label="Peso y dosis pediátricas"
    :standalone="standalone"
    @reset="reset"
  >
    <OptionGroup v-model="modo" label="Peso" :options="modoOpts" :show-points="false" row />

    <div v-if="modo === 'edad'" class="grid2">
      <NumField v-model="anios" label="Edad" unit="años" :min="0" :max="17" :presets="[1, 2, 4, 6, 8, 10, 12]" />
      <NumField v-model="meses" label="Meses" unit="m" :min="0" :max="11" hint="Solo para menores de 1 año o ajuste fino" />
    </div>
    <NumField v-else v-model="pesoReal" label="Peso real" unit="kg" :min="1" :max="80" :step="0.5" :presets="[5, 10, 15, 20, 30, 40]" />

    <p class="warn" v-if="w">
      ERC 2025: usa preferentemente el peso que refieran los padres; si no, una cinta por talla corregida por constitución.
      La estimación por edad es la menos precisa. En obesidad, calcula con el <strong>peso ideal</strong>.
      Comprueba siempre la presentación disponible antes de cargar.
    </p>

    <section v-if="w" class="block">
      <h3 class="block-title">Fármacos de emergencia · {{ fmt(w) }} kg<span v-if="fila && modo === 'edad'" class="row-ref"> (fila RCUK {{ fila.edad }})</span></h3>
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
            <span class="dt-name" role="cell">{{ d.n }}<small v-if="d.pres">{{ d.pres }}</small><small v-if="d.nota" class="nota">{{ d.nota }}</small></span>
            <span class="dt-pauta" role="cell">{{ d.pauta }}<small class="src">{{ d.src }}</small></span>
            <span class="dt-dose" role="cell">{{ d.dosis }}<small v-if="d.capped" class="cap">máx</small></span>
            <span class="dt-vol" role="cell">{{ d.vol }}</span>
          </div>
        </template>
      </div>
    </section>

    <section v-if="w" class="block">
      <h3 class="block-title">Material y constantes</h3>
      <dl class="kv">
        <div v-for="r in material" :key="r.k"><dt>{{ r.k }}<small v-if="r.src" class="src">{{ r.src }}</small></dt><dd>{{ r.v }}</dd></div>
      </dl>
    </section>

    <template #result>
      <ResultPanel
        :value="w ? fmt(w) : null"
        suffix=" kg"
        :label="modo === 'edad' ? 'Peso estimado por edad (RCUK 2025)' : 'Peso real'"
        :interpretation="w ? `Adrenalina PCR ${dose(0.01, 1, 'mg')} · Desfib. ${julios} J` : 'Introduce edad o peso'"
        :detail="w ? `Bolo de fluidos ${fmt(Math.min(10 * w, 500), 0)} ml · Glucosa 10 % ${fmt(Math.min(2 * w, 50))} ml` : ''"
        :severity="w ? 'moderate' : 'neutral'"
      />
    </template>

    <template #info>
      <h3>Criterios</h3>
      <ul>
        <li>Peso por edad: tabla RCUK 2025 (pesos medios sobre masa magra, percentil 50). Se toma la fila de edad inmediatamente inferior.</li>
        <li>Tubo endotraqueal: con balón en todos los niños &gt; 30 días (ERC 2025); tamaños de la tabla RCUK. Confirmar posición clínicamente y con ETCO₂.</li>
        <li>Desfibrilación: 4 J/kg sin superar la dosis de adulto (120–200 J según equipo); FV/TVSP refractaria tras la 5.ª descarga hasta 8 J/kg (máx. 360 J).</li>
        <li>Dosis limitadas a la máxima indicada por la fuente (marcadas “máx”). Cuando la máxima depende de la edad y solo hay peso real, se aplica la menor.</li>
        <li>Mascarilla laríngea: tallas orientativas del fabricante; varían según el modelo.</li>
        <li>Fármacos de intubación: no hay dosis en ERC 2025; se usan SEUP 2024 y el manual de H. U. Virgen del Rocío. Las filas marcadas “pendiente de fuente” deben verificarse con el protocolo local.</li>
      </ul>
      <h3>Fuentes</h3>
      <ol class="refs">
        <li>Djakow J, Turner NM, Skellett S, Buysse CMP, Cardona F, de Lucas N, et al. European Resuscitation Council Guidelines 2025 Paediatric Life Support. Resuscitation. 2025;215 Suppl 1:110767. doi: <a href="https://doi.org/10.1016/j.resuscitation.2025.110767" target="_blank" rel="noopener noreferrer">10.1016/j.resuscitation.2025.110767</a></li>
        <li>Resuscitation Council UK. Paediatric emergency algorithms &amp; resources. Version 6 [Internet]. London: Resuscitation Council UK; 2026 feb [citado 12 dic 2026]. Disponible en: <a href="https://educationacademy.bartshealth.nhs.uk/wp-content/uploads/2026/07/RCUK-Paediatric-emergency-algorithms-and-resources-Feb-26-V6.pdf" target="_blank" rel="noopener noreferrer">https://educationacademy.bartshealth.nhs.uk/wp-content/uploads/2026/07/RCUK-Paediatric-emergency-algorithms-and-resources-Feb-26-V6.pdf</a></li>
        <li>de la Hoz Caballer B, Diéguez Pastor MC, González de Olano D, Habernau Mena A, Muñoz Cano R, coordinadores. Guía de actuación en anafilaxia: GALAXIA 2022 [Internet]. [Lugar desconocido]: Fundación SEAIC; 2022 [citado 12 dic 2026]. Disponible en: <a href="https://guiagalaxia.com/uploads/Librito_Galaxia_v5.pdf" target="_blank" rel="noopener noreferrer">https://guiagalaxia.com/uploads/Librito_Galaxia_v5.pdf</a></li>
        <li>Sociedad Española de Urgencias de Pediatría. Estatus epiléptico [Internet]. [Lugar desconocido]: SEUP; 2025 ene [citado 12 dic 2026]. Disponible en: <a href="https://seup.org/wp-content/uploads/2025/01/12_Epilepsia_ene2025.pdf" target="_blank" rel="noopener noreferrer">https://seup.org/wp-content/uploads/2025/01/12_Epilepsia_ene2025.pdf</a></li>
        <li>Míguez Navarro MC, Fernández Santervás Y, de Ceano Vivas la Calle M, Barasoain Millán A, Clerigué Arrieta N, González Posada A, et al. Sedoanalgesia en Urgencias pediátricas. En: Protocolos diagnósticos y terapéuticos en Urgencias de Pediatría [Internet]. 4.ª ed. [Lugar desconocido]: Sociedad Española de Urgencias de Pediatría; 2024 [citado 12 dic 2026]. Disponible en: <a href="https://seup.org/wp-content/uploads/2024/04/27_Sedoanalgesia_4ed.pdf" target="_blank" rel="noopener noreferrer">https://seup.org/wp-content/uploads/2024/04/27_Sedoanalgesia_4ed.pdf</a></li>
        <li>Guerrero Márquez G, Benito Ruiz E, Pérez Llarena G, Sánchez García I, García González S, Míguez Navarro MC, et al. Hojas de medicación de sedoanalgesia por peso para administración intravenosa [Internet]. [Lugar desconocido]: Grupo de Trabajo de Analgesia y Sedación de la SEUP; 2020 feb [citado 12 dic 2026]. Disponible en: <a href="https://seup.org/pdf_public/gt/Analge_hojas_medica_(SEUP-SEFH).pdf" target="_blank" rel="noopener noreferrer">https://seup.org/pdf_public/gt/Analge_hojas_medica_(SEUP-SEFH).pdf</a></li>
        <li>Cabezas Berdión C, Taguas-Casaño Corriente M, coordinadoras. Manual de atención inicial al paciente pediátrico con traumatismo grave [Internet]. Sevilla: Hospitales Universitarios Virgen del Rocío; 2024 [citado 18 jun 2026]. Disponible en: <a href="https://hospitaluvrocio.es/wp-content/uploads/2018/12/Manual-Atencion-Inicial-Paciente-Pediatrico-Trauma-Grave.pdf" target="_blank" rel="noopener noreferrer">https://hospitaluvrocio.es/wp-content/uploads/2018/12/Manual-Atencion-Inicial-Paciente-Pediatrico-Trauma-Grave.pdf</a></li>
        <li>Teleflex. Supraglottic airways [Internet]. [Lugar desconocido]: Teleflex; [citado 12 dic 2026]. Disponible en: <a href="https://teleflex.com/emea/en/product-areas/military-federal/airway-management/supraglottic-airways/" target="_blank" rel="noopener noreferrer">https://teleflex.com/emea/en/product-areas/military-federal/airway-management/supraglottic-airways/</a></li>
      </ol>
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
import { filaPorEdad, filaPorPeso, adrenalinaImPorEdad, mascarillaLaringea, type FilaRcuk } from '../../data/pediatria';

defineProps<{ standalone?: boolean }>();

const modo = ref<'edad' | 'real'>('edad');
const modoOpts = [
  { value: 'edad', label: 'Estimar por edad' },
  { value: 'real', label: 'Peso real' },
];
const anios = ref<number | null>(null);
const meses = ref<number | null>(null);
const pesoReal = ref<number | null>(null);

const totalMeses = computed<number | null>(() => {
  if (modo.value !== 'edad' || (anios.value === null && meses.value === null)) return null;
  return (anios.value ?? 0) * 12 + (meses.value ?? 0);
});

/** Fila de la tabla RCUK: por edad en modo edad, por peso en modo peso real. */
const fila = computed<FilaRcuk | null>(() => {
  if (totalMeses.value !== null) return filaPorEdad(totalMeses.value);
  if (modo.value === 'real' && pesoReal.value && pesoReal.value > 0) return filaPorPeso(pesoReal.value);
  return null;
});

const w = computed<number | null>(() => {
  if (modo.value === 'real') return pesoReal.value && pesoReal.value > 0 ? pesoReal.value : null;
  return fila.value ? fila.value.kg : null;
});

const fmt = (n: number, d = 1) => Number(n.toFixed(d)).toLocaleString('es-ES');
const fmtAuto = (v: number) => fmt(v, v < 1 ? 2 : 1);

/** Dosis en texto con tope */
function dose(perKg: number, max: number, unit: string) {
  return `${fmtAuto(Math.min(perKg * w.value!, max))} ${unit}`;
}

/** Desfibrilación inicial: tabla RCUK por edad; con peso real, 4 J/kg con tope de la tabla (150 J). */
const julios = computed(() => {
  if (!w.value) return 0;
  if (modo.value === 'edad' && fila.value) return fila.value.julios;
  return Math.min(Math.round(4 * w.value), 150);
});

interface Row { n: string; pres?: string; pauta: string; dosis: string; vol: string; capped?: boolean; src: string; nota?: string }
interface RowSpec {
  n: string; pauta: string; src: string;
  /** dosis por kg (límite inferior si hay rango) */
  kg: number;
  /** límite superior del rango por kg */
  kgHi?: number;
  max?: number; unit: string;
  /** concentración de la presentación (unidad de dosis por ml) */
  conc?: number; pres?: string; nota?: string;
}
function row(s: RowSpec): Row {
  const cap = s.max ?? Infinity;
  const rawLo = s.kg * w.value!;
  const rawHi = s.kgHi !== undefined ? s.kgHi * w.value! : rawLo;
  const lo = Math.min(rawLo, cap);
  const hi = Math.min(rawHi, cap);
  const range = hi > lo;
  const dosis = range ? `${fmtAuto(lo)}–${fmtAuto(hi)} ${s.unit}` : `${fmtAuto(lo)} ${s.unit}`;
  const vol = s.conc
    ? range
      ? `${fmtAuto(lo / s.conc)}–${fmtAuto(hi / s.conc)} ml`
      : `${fmtAuto(lo / s.conc)} ml`
    : '—';
  return { n: s.n, pres: s.pres, pauta: s.pauta, dosis, vol, capped: rawHi > cap, src: s.src, nota: s.nota };
}

const edadConocida = computed(() => totalMeses.value !== null);
const edadAniosVal = computed(() => (totalMeses.value ?? 0) / 12);

const grupos = computed(() => {
  if (!w.value) return [];
  const kg = w.value;
  const menor6 = edadConocida.value ? edadAniosVal.value < 6 : true;
  const menor12 = edadConocida.value ? edadAniosVal.value < 12 : true;
  const lactante6m = edadConocida.value && (totalMeses.value ?? 0) < 6;
  const sinEdad = !edadConocida.value;
  return [
    {
      titulo: 'Parada / arritmia',
      items: [
        row({ n: 'Adrenalina IV/IO', pauta: '10 mcg/kg · cada 3–5 min', kg: 0.01, max: 1, unit: 'mg', conc: 0.1, pres: '1:10.000 (1 mg en 10 ml = 0,1 mg/ml)', src: 'ERC 2025' }),
        row({ n: 'Amiodarona 1.ª dosis', pauta: '5 mg/kg tras 3.ª descarga', kg: 5, max: 300, unit: 'mg', conc: 50, pres: '50 mg/ml sin diluir', src: 'ERC 2025' }),
        row({ n: 'Amiodarona 2.ª dosis', pauta: '5 mg/kg tras 5.ª descarga', kg: 5, max: 150, unit: 'mg', conc: 50, pres: '50 mg/ml sin diluir', src: 'ERC 2025' }),
        row({ n: 'Lidocaína IV', pauta: '1 mg/kg', kg: 1, unit: 'mg', src: 'ERC 2025', nota: 'Alternativa si no hay amiodarona' }),
        {
          n: 'Desfibrilación', pauta: modo.value === 'edad' ? 'Tabla RCUK (≈ 4 J/kg)' : '4 J/kg', dosis: `${julios.value} J`, vol: '—',
          capped: modo.value === 'real' && 4 * kg > 150, src: 'ERC 2025 · RCUK',
          nota: 'No superar la dosis de adulto de tu equipo (120–200 J)',
        },
        {
          n: 'Desfib. FV/TVSP refractaria', pauta: 'Hasta 8 J/kg (> 5 descargas)', dosis: `${Math.min(Math.round(8 * kg), 360)} J`, vol: '—',
          capped: 8 * kg > 360, src: 'ERC 2025', nota: 'Subir de forma escalonada · adolescentes: 360 J',
        },
        {
          n: 'Cardioversión sincr.', pauta: '1 J/kg, doblando hasta 4 J/kg',
          dosis: `${Math.round(kg)} → ${Math.round(2 * kg)} → ${Math.round(4 * kg)} J`, vol: '—', src: 'ERC 2025',
        },
        row({ n: 'Adenosina 1.ª dosis', pauta: '0,1–0,2 mg/kg bolo rápido', kg: 0.1, kgHi: 0.2, max: 6, unit: 'mg', src: 'ERC 2025', nota: 'TSV · lavado rápido con SSF' }),
        row({ n: 'Adenosina 2.ª dosis', pauta: '0,3 mg/kg', kg: 0.3, max: 12, unit: 'mg', src: 'ERC 2025', nota: 'Máx. 12–18 mg (se aplica 12)' }),
        row({ n: 'Atropina IV', pauta: '20 mcg/kg', kg: 0.02, max: 0.5, unit: 'mg', src: 'ERC 2025', nota: 'Solo bradicardia vagal o por anticolinesterásicos; no como premedicación rutinaria de IOT' }),
      ],
    },
    {
      titulo: 'Shock / hemorragia / metabólico',
      items: [
        row({ n: 'Bolo cristaloide', pauta: '10 ml/kg, repetible', kg: 10, max: 500, unit: 'ml', src: 'ERC 2025 · RCUK', nota: 'Reevaluar tras cada bolo · cardiogénico 5 ml/kg · hemorrágico máx. 20 ml/kg total' }),
        row({ n: 'Ácido tranexámico carga', pauta: '15–20 mg/kg en 10 min', kg: 15, kgHi: 20, max: 1000, unit: 'mg', conc: 100, pres: '100 mg/ml', src: 'ERC 2025', nota: 'Antes de 3 h' }),
        row({ n: 'Ácido tranexámico perfusión', pauta: '2 mg/kg/h ≥ 8 h', kg: 2, unit: 'mg/h', src: 'ERC 2025', nota: 'Máx. 1 g en total de perfusión' }),
        row({ n: 'Glucosa 10 %', pauta: '2 ml/kg (0,2 g/kg)', kg: 2, max: 50, unit: 'ml', src: 'ERC 2025 · RCUK', nota: 'Recontrolar glucemia a los 5–10 min' }),
        row({
          n: 'Adrenalina IM (anafilaxia)', pauta: '0,01 mg/kg en muslo', kg: 0.01, max: 0.5, unit: 'mg', conc: 1, pres: '1 mg/ml (1:1.000) sin diluir', src: 'GALAXIA 2022',
          nota: edadConocida.value ? `Por edad: ${adrenalinaImPorEdad(totalMeses.value!)} · repetir cada 5–15 min` : 'Repetir cada 5–15 min',
        }),
      ],
    },
    {
      titulo: 'Convulsión (estatus epiléptico)',
      items: [
        row({ n: 'Midazolam IM', pauta: '0,2 mg/kg', kg: 0.2, max: 10, unit: 'mg', conc: 5, pres: '5 mg/ml', src: 'SEUP 2025 · ERC' }),
        row({ n: 'Midazolam bucal / IN', pauta: '0,3 mg/kg', kg: 0.3, max: 10, unit: 'mg', conc: 5, pres: '5 mg/ml', src: 'SEUP 2025 · ERC' }),
        row({
          n: 'Midazolam IV/IO', pauta: '0,1–0,2 mg/kg en 2 min', kg: 0.1, kgHi: 0.2, max: menor6 ? 5 : 10, unit: 'mg', conc: 5, pres: '5 mg/ml', src: 'SEUP 2025',
          nota: sinEdad ? 'Máx. 5 mg < 6 años · 10 mg ≥ 6 años (aplicado 5 mg)' : undefined,
        }),
        row({ n: 'Diazepam rectal', pauta: '0,5 mg/kg', kg: 0.5, max: 10, unit: 'mg', src: 'SEUP 2025' }),
        row({ n: 'Levetiracetam IV', pauta: '40–60 mg/kg en 5 min', kg: 40, kgHi: 60, max: 4500, unit: 'mg', src: 'SEUP 2025 · ERC', nota: '2.ª línea de elección' }),
        row({ n: 'Valproato IV', pauta: '40 mg/kg en 5 min', kg: 40, max: 3000, unit: 'mg', src: 'SEUP 2025', nota: 'No en < 2 años ni hepatopatía; posibilidad de embarazo: evitar' }),
        row({ n: 'Fenitoína IV', pauta: '20 mg/kg en 20 min', kg: 20, max: 1500, unit: 'mg', src: 'SEUP 2025', nota: 'Máx. 1 mg/kg/min · monitorizar ECG' }),
        row({ n: 'Fenobarbital IV', pauta: '20 mg/kg lento', kg: 20, max: 1000, unit: 'mg', src: 'ERC 2025', nota: 'Máx. 1 mg/kg/min' }),
      ],
    },
    {
      titulo: 'Analgesia / sedación',
      items: [
        row({
          n: 'Fentanilo IV', pauta: lactante6m ? '0,5–1 mcg/kg (< 6 meses)' : '1–2 mcg/kg en 2–3 min',
          kg: lactante6m ? 0.5 : 1, kgHi: lactante6m ? 1 : 2, max: menor12 ? 50 : 100, unit: 'mcg', conc: 50, pres: '50 mcg/ml', src: 'SEUP 2024',
          nota: sinEdad ? 'Máx. 50 mcg < 12 años · 100 mcg > 12 años (aplicado 50)' : undefined,
        }),
        row({
          n: 'Fentanilo IN', pauta: '1,5–2 mcg/kg', kg: 1.5, kgHi: 2, max: menor12 ? 50 : 100, unit: 'mcg', conc: 50, pres: '50 mcg/ml · atomizador', src: 'SEUP 2024',
          nota: sinEdad ? 'Máx. 50 mcg < 12 años · 100 mcg > 12 años (aplicado 50)' : undefined,
        }),
        row({ n: 'Morfina IV', pauta: '0,05–0,2 mg/kg', kg: 0.05, kgHi: 0.2, max: 15, unit: 'mg', src: 'SEUP 2024', nota: 'Titular 0,1 mg/kg cada 10–20 min' }),
        row({
          n: 'Ketamina IV (sedoanalgesia)', pauta: '1–2 mg/kg', kg: 1, kgHi: 2, max: 50, unit: 'mg', conc: 50, pres: '50 mg/ml', src: 'SEUP 2024',
          nota: 'Tope de 50 mg pendiente de fuente citable · precaución < 3 meses',
        }),
        row({ n: 'Midazolam IN (sedación)', pauta: '0,3–0,5 mg/kg', kg: 0.3, kgHi: 0.5, max: 10, unit: 'mg', conc: 5, pres: '5 mg/ml · máx. 1 ml por narina', src: 'SEUP 2024' }),
      ],
    },
    {
      titulo: 'Secuencia rápida de intubación',
      items: [
        row({ n: 'Etomidato', pauta: '0,3 mg/kg (0,15–0,3)', kg: 0.3, max: 20, unit: 'mg', conc: 2, pres: '2 mg/ml', src: 'SEUP 2024 · HUVR', nota: 'Evitar en sepsis / insuficiencia suprarrenal' }),
        row({ n: 'Ketamina inducción', pauta: '1–2 mg/kg', kg: 1, kgHi: 2, max: 50, unit: 'mg', conc: 50, pres: '50 mg/ml', src: 'SEUP 2024 · HUVR', nota: 'Tope de 50 mg pendiente de fuente citable' }),
        row({ n: 'Rocuronio inicial', pauta: '1 mg/kg (rango 0,6–1,2)', kg: 1, unit: 'mg', conc: 10, pres: '10 mg/ml', src: 'HUVR' }),
        row({ n: 'Rocuronio posterior', pauta: '0,6 mg/kg', kg: 0.6, unit: 'mg', conc: 10, pres: '10 mg/ml', src: 'Pendiente de fuente', nota: 'Verificar con protocolo local' }),
        row({ n: 'Succinilcolina inicial', pauta: '1–2 mg/kg', kg: 1, kgHi: 2, max: 150, unit: 'mg', conc: 50, pres: '50 mg/ml', src: 'HUVR', nota: 'Tope de 150 mg pendiente de fuente citable · contraindicada en hiperpotasemia, aplastamiento, enf. neuromuscular' }),
        row({ n: 'Succinilcolina posterior', pauta: '0,3–0,6 mg/kg', kg: 0.3, kgHi: 0.6, unit: 'mg', conc: 50, pres: '50 mg/ml', src: 'Pendiente de fuente', nota: 'Verificar con protocolo local' }),
      ],
    },
  ];
});

// Fila de constantes del JSON más cercana a la edad
const constantes = pedData.trauma_pediatrico.constantes;
function filaConstantes(y: number) {
  const ages: [number, number][] = [[0.5, 2], [1, 3], [2, 4], [4, 5], [6, 6], [8, 7], [10, 8], [12, 9], [14, 10]];
  let idx = 1;
  for (const [a, i] of ages) if (y >= a) idx = i;
  return constantes.filas[idx];
}

const material = computed(() => {
  if (!w.value || !fila.value) return [];
  const f = fila.value;
  const out: { k: string; v: string; src?: string }[] = [];
  const ref = modo.value === 'edad' ? '' : ` (fila RCUK ${f.kg} kg)`;
  if (f.tetCon) out.push({ k: `TET con balón${ref}`, v: `${f.tetCon} mm`, src: 'RCUK · ERC 2025' });
  if (f.tetSin && (!f.tetCon || f.desdeMeses === 0)) out.push({ k: 'TET sin balón', v: `${f.tetSin} mm`, src: 'RCUK' });
  out.push({ k: 'Posición del tubo', v: 'Clínica + ETCO₂ (+ Rx)', src: 'ERC 2025' });
  out.push({ k: 'Mascarilla laríngea', v: `nº ${mascarillaLaringea(w.value)}`, src: 'Fabricante · orientativo' });
  if (totalMeses.value !== null) {
    const c = filaConstantes(edadAniosVal.value);
    out.push({ k: `Constantes (${c[0]})`, v: `FC ${c[2]} · FR ${c[3]} · TA ${c[4]}`, src: 'HUVR' });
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
.dt-pauta { display: flex; flex-direction: column; font-size: 0.78rem; color: rgba(228, 239, 248, 0.6); }
.dt-name small.nota { color: rgba(250, 204, 21, 0.75); }
.src { font-size: 0.64rem; color: rgba(125, 211, 252, 0.55); letter-spacing: 0.02em; }
.kv dt { display: flex; flex-direction: column; }
.row-ref { font-weight: 500; letter-spacing: 0.04em; text-transform: none; color: rgba(228, 239, 248, 0.5); }
.warn {
  margin: 0;
  padding: 0.55rem 0.75rem;
  font-size: 0.8rem;
  line-height: 1.45;
  color: rgba(253, 230, 138, 0.9);
  background: rgba(245, 158, 11, 0.07);
  border: 1px solid rgba(245, 158, 11, 0.25);
  border-radius: 8px;
}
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
.refs { padding-left: 1.2rem; font-size: 0.8rem; line-height: 1.45; }
.refs li { margin-bottom: 0.4rem; overflow-wrap: anywhere; }
</style>
