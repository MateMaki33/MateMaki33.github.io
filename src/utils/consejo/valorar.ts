import type { Motivo } from '../../data/consejo/tipos';

export type Nivel = 'emergencia' | 'presencial';
export type Respuesta = 'si' | 'no';
export type Respuestas = Record<string, Respuesta>;
export interface Veredicto { tono: 'neutro' | 'rojo' | 'ambar' | 'verde'; titulo: string; detalle: string }

const con = (m: Motivo, n: Nivel, r: Respuestas, v: Respuesta) => m[n].filter((_, i) => r[`${n}-${i}`] === v);
const sinResponder = (m: Motivo, r: Respuestas) =>
  (['emergencia', 'presencial'] as const).reduce((s, n) => s + m[n].filter((_, i) => !r[`${n}-${i}`]).length, 0);
const plural = (n: number, a: string, b: string) => `${n} ${n === 1 ? a : b}`;

/** Nunca da el visto bueno al domicilio mientras quede una alarma sin preguntar. */
export function evaluar(m: Motivo, r: Respuestas, riesgo: string[]): Veredicto {
  const rojas = con(m, 'emergencia', r, 'si');
  const ambar = con(m, 'presencial', r, 'si');
  const faltan = sinResponder(m, r);
  const pend = faltan ? `Quedan ${plural(faltan, 'alarma', 'alarmas')} por preguntar.` : '';
  if (rojas.length) return { tono: 'rojo', titulo: 'Emergencia: enviar recurso', detalle: rojas.join(' · ') };
  if (ambar.length) return { tono: 'ambar', titulo: 'Necesita que le vean hoy', detalle: [ambar.join(' · '), pend].filter(Boolean).join(' — ') };
  if (faltan) {
    const total = m.emergencia.length + m.presencial.length;
    return {
      tono: 'neutro',
      titulo: faltan === total ? 'Descarta las alarmas' : `Quedan ${faltan} de ${total}`,
      detalle: riesgo.length ? `Umbral bajo: ${riesgo.join(', ')}` : 'Marca presente o ausente según preguntas.',
    };
  }
  if (riesgo.length) return { tono: 'ambar', titulo: 'Sin alarmas, pero paciente de riesgo', detalle: `${riesgo.join(', ')}. Valora que le vean o programa una rellamada.` };
  return { tono: 'verde', titulo: 'Sin alarmas: consejo y revaluar', detalle: 'Da el consejo y confirma que sabe cuándo volver a llamar.' };
}

const min = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const frase = (s: string) => s.replace(/\.$/, '');

/** Texto telegráfico para la ficha. Lo no preguntado consta como tal. */
export function resumen(m: Motivo, r: Respuestas, riesgo: string[]): string {
  const si = [...con(m, 'emergencia', r, 'si'), ...con(m, 'presencial', r, 'si')];
  const no = [...con(m, 'emergencia', r, 'no'), ...con(m, 'presencial', r, 'no')];
  const pend = (['emergencia', 'presencial'] as const).flatMap((n) => m[n].filter((_, i) => !r[`${n}-${i}`]));
  const v = evaluar(m, r, riesgo);
  const out = [`Motivo: ${m.label}.`];
  if (si.length) out.push(`Alarmas presentes: ${si.map(min).join('; ')}.`);
  if (no.length) out.push(`Alarmas descartadas: ${no.map(min).join('; ')}.`);
  if (pend.length) out.push(`Sin preguntar: ${pend.map(min).join('; ')}.`);
  if (riesgo.length) out.push(`Factores de riesgo: ${riesgo.map(min).join(', ')}.`);
  if (v.tono === 'rojo') out.push('Valoración: signos de alarma, precisa recurso.');
  else if (si.length) out.push('Valoración: precisa atención presencial hoy.');
  else if (!pend.length) {
    out.push(riesgo.length ? 'Valoración: sin signos de alarma, con factores de riesgo.' : 'Valoración: sin signos de alarma.');
    out.push(`Consejo: ${m.consejo.map((c) => frase(min(c))).join('; ')}.`);
    out.push(`Se indica volver a llamar si: ${m.rellamar.map((c) => frase(min(c))).join('; ')}.`);
  }
  return out.join('\n');
}
