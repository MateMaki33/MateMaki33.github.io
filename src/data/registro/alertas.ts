import { marca, type Campo, type Recuerda } from './esquema';
import codigos from '../codigos';
import ictusJson from '../../collections/ictus.json';
import infartoJson from '../../collections/infarto.json';
import traumaJson from '../../collections/trauma.json';
import quemadosJson from '../../collections/quemados.json';
import ecmoJson from '../../collections/ecmo_rcp.json';
import crisisJson from '../../collections/crisis.json';
import donanteJson from '../../collections/donante.json';

/**
 * Alertas hospitalarias (códigos).
 * No se registran criterios de activación ni de inclusión: si llaman, en teoría
 * los cumple. Solo datos clínicos propios del código; los recordatorios salen
 * de src/collections/*.json, única fuente.
 */
export interface CodigoAlerta {
  id: string;
  label: string;
  accent?: string;
  /** Campo de hora de inicio propio del código. */
  hora: { label: string; frase: string; desconocida: string };
  preguntar: Campo[];
  /** Escalas que se calculan en el formulario (Madrid-DIRECT con sus ítems; el resto, de las constantes). */
  escalas?: Escala[];
  recuerda: Recuerda[];
}

export type Escala = 'madrid' | 'qsofa' | 'rts' | 'shock';

/**
 * Ítems de exploración del Madrid-DIRECT, de ictus.json (Plan de atención al
 * ictus de la Comunidad de Madrid, anexo III): cada uno vale 0 o 1.
 */
export const MADRID_ITEMS = ictusJson.codigo_ictus.evaluacion_inicial.escala_madrid_direct.items.slice(0, 5).map((it, i) => {
  const corto = it.nombre.replace('Sistema motor - ', '');
  const deficit = (it.puntos as { valor: number; descripcion: string }[]).find((p) => p.valor === 1)?.descripcion ?? it.nombre;
  return { value: String(i), label: corto, title: deficit };
});

/**
 * «Respuesta a órdenes» y «Reconocimiento déficit» se excluyen entre sí: hay que
 * obedecer órdenes para contestar a las preguntas de reconocimiento.
 */
export const MADRID_EXCLUYENTES: Record<string, string> = { '3': '4', '4': '3' };

// ── Utilidades de selección ──────────────────────────────────────────
const sinPunto = (s: string) => s.trim().replace(/[.:]+$/, '');
const lista = (titulo: string, items: string[]) => `${titulo}: ${items.map(sinPunto).join('; ')}.`;
const buscar = (items: string[], inicio: string) => items.find((t) => t.startsWith(inicio));
const seccionEcmo = (titulo: string) => ecmoJson.secciones.find((s) => s.titulo.startsWith(titulo))?.puntos ?? [];
const hay = (r: (string | undefined)[]): string[] => r.filter((x): x is string => !!x);

const meta = (id: string) => {
  const c = codigos.find((x) => x.id === id);
  return { id, label: c?.label ?? id, accent: c?.accent };
};

// ── Datos de origen ──────────────────────────────────────────────────
const ictus = ictusJson.codigo_ictus;
const infarto = infartoJson.codigo_infarto;
const trauma = traumaJson.codigo_trauma;
const quemados = quemadosJson.QUEMADOS;
const crisis = crisisJson.codigo_crisis;
const donante = donanteJson.codigo_donante;
const ecmoActivacion = seccionEcmo('Activación');

const alertas: CodigoAlerta[] = [
  {
    ...meta('ictus'),
    escalas: ['madrid'],
    hora: {
      label: 'Inicio de síntomas / última vez visto bien',
      frase: 'inicio síntomas / LKW {v}',
      desconocida: 'hora de inicio desconocida',
    },
    preguntar: [
      { tipo: 'texto', key: 'anticoagulante', label: 'Anticoagulante y hora de la última dosis', frase: 'anticoagulado: {v}', full: true },
    ],
    recuerda: hay([
      buscar(ictus.manejo_prehospitalario, 'Hora de inicio'),
      ...ictus.evaluacion_inicial.escala_madrid_direct.interpretacion_puntuacion.map((x) => `Madrid-DIRECT ${x.rango}: ${x.accion}.`),
    ]),
  },
  {
    ...meta('infarto'),
    hora: { label: 'Inicio del dolor', frase: 'inicio dolor {v}', desconocida: 'hora de inicio desconocida' },
    preguntar: [
      {
        tipo: 'opciones', key: 'killip', label: 'Clase Killip', frase: 'Killip {v}', full: true, nueva: true,
        opciones: infarto.killip.map((k) => ({ value: k.clase, label: k.clase, texto: k.clase, sub: k.desc })),
      },
      { tipo: 'texto', key: 'antiagregacion', label: 'Tratamiento antiagregante o anticoagulante previo', frase: 'tto. previo: {v}', full: true },
      marca('fibrinolisis', 'Fibrinólisis', 'fibrinolisado'),
      { tipo: 'hora', key: 'horaFibrinolisis', label: 'Hora de la fibrinólisis', frase: 'a las {v}', union: ' ', cuando: { key: 'fibrinolisis', es: true } },
    ],
    recuerda: [...infarto.estrategias_de_reperfusion_madrid.items.map((t) => `${sinPunto(t)}.`)],
  },
  {
    ...meta('sepsis'),
    escalas: ['qsofa'],
    hora: { label: 'Inicio de síntomas', frase: 'inicio síntomas {v}', desconocida: 'hora de inicio desconocida' },
    preguntar: [
      { tipo: 'texto', key: 'foco', label: 'Sospecha del foco', frase: 'foco {v}', nueva: true },
      { tipo: 'numero', key: 'lactato', label: 'Lactato', unidad: 'mmol/l', min: 0, max: 30, step: 0.1, frase: 'lactato {v}' },
    ],
    recuerda: [],
  },
  {
    ...meta('trauma'),
    escalas: ['rts', 'shock'],
    hora: { label: 'Hora del incidente', frase: 'incidente {v}', desconocida: 'hora desconocida' },
    preguntar: [],
    recuerda: [lista('Hospitales de activación', trauma.hospitales_activacion), traumaJson.valoracion_primaria.indice_shock],
  },
  {
    ...meta('quemados'),
    hora: { label: 'Hora de la quemadura', frase: 'quemadura {v}', desconocida: 'hora desconocida' },
    preguntar: [
      {
        tipo: 'opciones', key: 'agente', label: 'Agente causal', frase: 'quemadura {v}', full: true,
        opciones: quemados.Anamnesis.Agente_causal.map((a) => ({ value: a, label: a, texto: a.toLowerCase() })),
      },
      { tipo: 'numero', key: 'scq', label: 'Superficie corporal quemada', unidad: '%', min: 0, max: 100, frase: 'SCQ {v}%' },
    ],
    recuerda: [lista('Hospitales', quemados.Hospitales)],
  },
  {
    ...meta('ecmo-rcp'),
    hora: { label: 'Hora de la PCR', frase: 'PCR {v}', desconocida: 'hora de PCR desconocida' },
    preguntar: [
      {
        tipo: 'opciones', key: 'ritmo', label: 'Ritmo inicial', frase: 'ritmo {v}', full: true,
        opciones: [
          { value: 'fv', label: 'FV / TVSP' },
          { value: 'aesp', label: 'AESP' },
          { value: 'asistolia', label: 'Asistolia', texto: 'asistolia' },
        ],
      },
      { tipo: 'numero', key: 'descargas', label: 'Nº de desfibrilaciones', min: 0, max: 30, frase: '{v} descargas' },
      { tipo: 'texto', key: 'causa', label: 'Causa sospechada', frase: 'causa probable: {v}', full: true },
    ],
    recuerda: hay([buscar(ecmoActivacion, 'No se iniciará')]),
  },
  {
    ...meta('crisis'),
    hora: { label: 'Inicio de la crisis', frase: 'inicio crisis {v}', desconocida: 'hora de inicio desconocida' },
    preguntar: [],
    recuerda: [
      lista('Hospitales pediátricos', crisis.traslado.hospitales_pediatricos),
      lista('Hospitales', crisis.traslado.hospitales),
    ],
  },
  {
    ...meta('donante'),
    hora: { label: 'Hora de la parada', frase: 'parada {v}', desconocida: 'hora de parada desconocida' },
    preguntar: [
      { tipo: 'hora', key: 'horaSva', label: 'Hora de inicio del SVA', frase: 'inicio SVA {v}' },
    ],
    recuerda: hay([
      buscar(donante.traslado, 'No iniciar traslado'),
      `Hospital de referencia: ${donante.hospital_referencia}.`,
      buscar(donante.traslado, 'Mantener RCP'),
    ]),
  },
];

export default alertas;
