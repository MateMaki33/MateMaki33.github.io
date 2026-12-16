/**
 * Generación del párrafo final del registro, solo con reglas y plantillas fijas.
 * Funciones puras: no dependen de la interfaz ni guardan nada.
 *
 * Reglas: un campo vacío o una marca sin marcar no aparece; el texto libre va tal cual, con los saltos de línea
 * convertidos en espacios. Los "Recuerda" nunca entran aquí.
 */
import { HORA_DESCONOCIDA, type Campo, type Valores } from '../../data/registro/esquema';
import { CAMPOS_ALERTA_DESTINO, CAMPOS_ALERTA_LUGAR, ORDEN_ORIGEN_DESTINO } from '../../data/registro/comunes';
import {
  CAMPO_SOPORTES, CAMPOS_ANTECEDENTES, CAMPOS_CLINICA, CAMPOS_CONSTANTES, SINGULAR, type UnidadEdad,
} from '../../data/registro/estado';
import type { TipoTraslado } from '../../data/registro/traslados';
import type { CodigoAlerta } from '../../data/registro/alertas';
import { camposComunesTraslado, esMarcas, muestraEstado, tieneValor, visibles } from './campos';
import { calcularMalinas } from './malinas';
import { calcularEscalas } from './escalas';

// ── Formato ──────────────────────────────────────────────────────────
const limpia = (s: string) => s.replace(/\s*[\r\n]+\s*/g, ' ').replace(/\s{2,}/g, ' ').trim();
const sinFinal = (s: string) => s.replace(/[\s.,;:]+$/, '');
const num = (n: number) => String(n).replace('.', ',');

/** Cierra una oración: mayúscula inicial (salvo siglas tipo "qSOFA") y punto final. */
function cierra(s: string): string {
  const t = sinFinal(s.trim());
  if (!t) return '';
  const cap = /^[a-záéíóúñ][A-Z]/.test(t) ? t : t.charAt(0).toUpperCase() + t.slice(1);
  return `${cap}.`;
}

function textoValor(campo: Campo, valores: Valores): string | null {
  const v = valores[campo.key];
  switch (campo.tipo) {
    case 'texto':
    case 'area':
      return typeof v === 'string' ? sinFinal(limpia(v)) || null : null;
    case 'numero':
      return typeof v === 'number' && Number.isFinite(v) ? num(v) : null;
    case 'hora':
      if (v === HORA_DESCONOCIDA) return null;
      return typeof v === 'string' && v ? v : null;
    case 'marca':
      return (v === true && campo.si) || null;
    case 'opciones': {
      const o = campo.opciones.find((x) => x.value === v);
      return o ? (o.texto ?? o.label) || null : null;
    }
    case 'checks': {
      if (!esMarcas(v)) return null;
      const items = campo.opciones.filter((o) => o.value in v).map((o) => {
        const base = o.texto ?? o.label;
        const det = sinFinal(limpia(v[o.value] ?? ''));
        if (o.soloDetalle && det) return det;
        return det ? `${base} ${det}` : base;
      });
      return items.length ? items.join(campo.separador ?? ', ') : null;
    }
  }
}

function fraseCampo(campo: Campo, valores: Valores): string | null {
  const v = valores[campo.key];
  if (!tieneValor(v)) return null;
  if (campo.tipo === 'hora' && v === HORA_DESCONOCIDA) return campo.desconocida ?? null;
  const t = textoValor(campo, valores);
  if (!t) return null;
  if (campo.tipo === 'marca') return t;
  const plantilla = campo.frase ?? (campo.tipo === 'opciones' ? '{v}' : `${campo.label.toLowerCase()}: {v}`);
  return plantilla.replace('{v}', t);
}

/**
 * Convierte una lista de campos en oraciones: las frases se unen con comas,
 * `nueva` abre otra oración y `union` pega la frase a la anterior.
 * `inicio` son frases ya formadas que abren la primera oración.
 */
function bloques(campos: Campo[], valores: Valores, inicio: string[] = []): string[] {
  const oraciones: string[][] = [];
  let actual: string[] = [...inicio];
  for (const c of visibles(campos, valores)) {
    if (c.nueva && actual.length) {
      oraciones.push(actual);
      actual = [];
    }
    const f = fraseCampo(c, valores);
    if (!f) continue;
    if (c.union && actual.length) actual[actual.length - 1] += c.union + f;
    else actual.push(f);
  }
  if (actual.length) oraciones.push(actual);
  return oraciones.map((p) => cierra(p.join(', ')));
}

// ── Estado del paciente ──────────────────────────────────────────────
export interface OpcionesEstado {
  /** Mostrar el Glasgow (el neonato no lo usa). */
  glasgow: boolean;
  /** Tiempo de vida en lugar de edad (neonato). */
  vida: boolean;
  /** 'adulto' | 'pediatrico' si el formulario lo pregunta. */
  poblacion?: string | null;
}

function frasePaciente(e: Valores, o: OpcionesEstado): string | null {
  const unidad = (e.edadUnidad as UnidadEdad) || (o.vida ? 'días' : 'años');
  const edad = typeof e.edad === 'number' && Number.isFinite(e.edad)
    ? `${num(e.edad)} ${e.edad === 1 ? SINGULAR[unidad] : unidad}`
    : null;
  const sexo = e.sexo === 'varon' ? 'varón' : e.sexo === 'mujer' ? 'mujer' : null;
  const peso = typeof e.peso === 'number' && Number.isFinite(e.peso) ? `${num(e.peso)} kg` : null;

  if (o.vida) {
    if (!sexo && !edad && !peso) return null;
    // El tipo ya dice "Neonato": aquí solo sexo, tiempo de vida y peso.
    return cierra([sexo, edad && `${edad} de vida`, peso].filter(Boolean).join(', '));
  }

  let cabeza: string | null = null;
  if (o.poblacion === 'pediatrico') {
    cabeza = 'paciente pediátrico' + (sexo ? `, ${sexo}` : '') + (edad ? ` de ${edad}` : '');
  } else if (sexo) cabeza = edad ? `${sexo} de ${edad}` : sexo;
  else if (edad) cabeza = `paciente de ${edad}`;
  else if (o.poblacion === 'adulto') cabeza = 'paciente adulto';

  const partes = [cabeza, peso].filter(Boolean);
  return partes.length ? cierra(partes.join(', ')) : null;
}

/** Constantes y Glasgow en una sola oración. */
function oracionConstantes(e: Valores, o: OpcionesEstado): string | null {
  const { tas, tad } = e;
  const hayS = typeof tas === 'number', hayD = typeof tad === 'number';
  const ta = hayS && hayD ? `TA ${num(tas)}/${num(tad)}` : hayS ? `TAS ${num(tas)}` : hayD ? `TAD ${num(tad as number)}` : null;
  const otras = CAMPOS_CONSTANTES
    .filter((c) => c.key !== 'tas' && c.key !== 'tad' && (o.glasgow || c.key !== 'gcs'))
    .map((c) => fraseCampo(c, e));
  const partes = [ta, ...otras].filter(Boolean);
  return partes.length ? cierra(partes.join(', ')) : null;
}

const [CAMPO_DETALLE, CAMPO_SITUACION, CAMPO_MEDICACION] = CAMPOS_CLINICA;

/** Bloque del paciente: datos, AP y alergias, [extra], constantes, situación, soportes, medicación. */
function oracionesEstado(e: Valores, o: OpcionesEstado, trasAntecedentes: string[] = [], trasConstantes: string[] = []): string[] {
  return [
    frasePaciente(e, o),
    ...bloques(CAMPOS_ANTECEDENTES, e),
    ...trasAntecedentes,
    oracionConstantes(e, o),
    ...trasConstantes,
    ...bloques([CAMPO_SITUACION], e),
    ...bloques([CAMPO_SOPORTES, CAMPO_DETALLE], e),
    ...bloques([CAMPO_MEDICACION], e),
  ].filter((x): x is string => !!x);
}

function fraseMalinas(esp: Valores): string | null {
  const r = calcularMalinas(esp);
  if (!r.tocado) return null;
  // Solo el resultado; si faltan ítems, la suma parcial marcada como tal.
  return cierra(r.total !== null ? `Malinas ${r.total}` : `Malinas incompleto (${r.parcial})`);
}

const une = (oraciones: (string | null | undefined)[]) => oraciones.filter(Boolean).join(' ');

// ── Traslado interhospitalario ───────────────────────────────────────
export function textoTraslado(tipo: TipoTraslado, comun: Valores, esp: Valores, estado: Valores): string {
  const comunes = visibles(camposComunesTraslado(tipo), comun);
  const origenDestino = ORDEN_ORIGEN_DESTINO
    .map((k) => comunes.find((c) => c.key === k))
    .filter((c): c is Campo => !!c);
  const motivo = comunes.filter((c) => c.key === 'motivo');
  const poblacion = tipo.estado?.ocultarPoblacion ? null : (estado.poblacion as string | null);

  return une([
    cierra(tipo.texto ?? tipo.label),
    ...bloques(origenDestino, comun),
    ...bloques(motivo, comun),
    ...bloques(tipo.preguntar, esp),
    tipo.malinas ? fraseMalinas(esp) : null,
    ...(muestraEstado(tipo, esp)
      ? oracionesEstado(estado, { glasgow: !tipo.estado?.ocultarGlasgow, vida: !!tipo.estado?.edadComoVida, poblacion })
      : []),
  ]);
}

// ── Alerta hospitalaria ──────────────────────────────────────────────
export const campoHoraAlerta = (codigo: CodigoAlerta): Campo => ({
  tipo: 'hora', key: 'hora', label: codigo.hora.label, frase: codigo.hora.frase, desconocida: codigo.hora.desconocida,
});

export function textoAlerta(codigo: CodigoAlerta, comun: Valores, esp: Valores, estado: Valores): string {
  const horaYDatos = [...bloques([campoHoraAlerta(codigo)], comun), ...bloques(codigo.preguntar, esp)];
  const escalas = calcularEscalas(codigo, esp, estado).map((r) => r.frase).filter((f): f is string => !!f);
  return une([
    cierra(`Código ${codigo.label}`),
    ...bloques(CAMPOS_ALERTA_LUGAR, comun),
    ...oracionesEstado(estado, { glasgow: true, vida: false }, horaYDatos, escalas.length ? [cierra(escalas.join(', '))] : []),
    ...bloques(CAMPOS_ALERTA_DESTINO, comun),
  ]);
}
