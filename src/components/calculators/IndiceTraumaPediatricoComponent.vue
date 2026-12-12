<template>
  <CalcShell
    title="Índice de Trauma Pediátrico"
    subtitle="ITP (Tepas). Seis parámetros, rango −6 a +12."
    tag="Trauma pediátrico"
    trigger-label="Índice Trauma Pediátrico (ITP)"
    :standalone="standalone"
    @reset="reset"
  >
    <OptionGroup
      v-for="p in parametros"
      :key="p.key"
      v-model="scores[p.key]"
      :label="p.label"
      :options="p.opciones"
      :badge="scores[p.key] !== null ? fmt(scores[p.key]!) : null"
      signed
    />

    <template #result>
      <ResultPanel
        :value="complete ? fmt(total) : null"
        label="ITP"
        :interpretation="interp.label"
        :detail="interp.detail"
        :severity="interp.sev"
      />
    </template>

    <template #info>
      <h3>Interpretación</h3>
      <ul>
        <li>&gt; 8: lesión leve · buen pronóstico</li>
        <li>≤ 8: trauma potencialmente grave → hospital con trauma pediátrico</li>
        <li>0–5: mortalidad elevada · &lt; 0: muy elevada</li>
      </ul>
    </template>
  </CalcShell>
</template>

<script setup lang="ts">
import { computed, reactive } from 'vue';
import CalcShell from '../calc/CalcShell.vue';
import OptionGroup from '../calc/OptionGroup.vue';
import ResultPanel from '../calc/ResultPanel.vue';

defineProps<{ standalone?: boolean }>();

type Key = 'peso' | 'via' | 'pulsos' | 'conciencia' | 'fracturas' | 'heridas';
const o = (points: number, label: string, sub?: string) => ({
  value: points,
  points,
  label,
  sub,
  tone: (points === 2 ? 'ok' : points === 1 ? 'warn' : 'bad') as 'ok' | 'warn' | 'bad',
});

const parametros: { key: Key; label: string; opciones: ReturnType<typeof o>[] }[] = [
  { key: 'peso', label: 'Peso', opciones: [o(2, '> 20 kg'), o(1, '10–20 kg'), o(-1, '< 10 kg')] },
  {
    key: 'via',
    label: 'Vía aérea',
    opciones: [o(2, 'Normal'), o(1, 'Sostenible', 'Cánula, O₂, maniobras'), o(-1, 'Insostenible', 'IOT, cricotomía')],
  },
  {
    key: 'pulsos',
    label: 'Pulsos / TAS',
    opciones: [
      o(2, 'Pulso radial palpable', 'TAS > 90 mmHg'),
      o(1, 'Solo pulso femoral', 'TAS 50–90 mmHg'),
      o(-1, 'Sin pulsos palpables', 'TAS < 50 mmHg'),
    ],
  },
  {
    key: 'conciencia',
    label: 'Sistema nervioso central',
    opciones: [o(2, 'Alerta'), o(1, 'Obnubilado', 'Pérdida transitoria de consciencia'), o(-1, 'Coma', 'Descerebración / decorticación')],
  },
  { key: 'fracturas', label: 'Fracturas', opciones: [o(2, 'No'), o(1, 'Única y cerrada'), o(-1, 'Múltiples y/o abiertas')] },
  {
    key: 'heridas',
    label: 'Heridas',
    opciones: [o(2, 'No'), o(1, 'Menores', 'Contusión, abrasión, < 7 cm'), o(-1, 'Mayores o penetrantes')],
  },
];

const init = (): Record<Key, number | null> => ({
  peso: null, via: null, pulsos: null, conciencia: null, fracturas: null, heridas: null,
});
const scores = reactive(init());

const fmt = (n: number) => (n > 0 ? `+${n}` : String(n));
const complete = computed(() => Object.values(scores).every((v) => v !== null));
const total = computed(() => Object.values(scores).reduce<number>((a, b) => a + (b ?? 0), 0));

const interp = computed(() => {
  if (!complete.value) {
    const n = Object.values(scores).filter((v) => v !== null).length;
    return { label: `Faltan ${6 - n} parámetros`, detail: '', sev: 'neutral' as const };
  }
  const t = total.value;
  if (t > 8) return { label: 'Lesión leve', detail: 'Buen pronóstico', sev: 'mild' as const };
  if (t >= 6) return { label: 'Potencialmente grave', detail: 'Traslado a centro de trauma pediátrico', sev: 'moderate' as const };
  if (t >= 0) return { label: 'Lesión grave', detail: 'Mortalidad elevada · centro de trauma pediátrico', sev: 'severe' as const };
  return { label: 'Crítico', detail: 'Mortalidad muy elevada', sev: 'severe' as const };
});


function reset() {
  Object.assign(scores, init());
}
</script>
