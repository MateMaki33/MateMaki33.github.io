/**
 * Esquema declarativo de campos del registro de alertas y traslados.
 *
 * Cada tipo de traslado y cada código se describen solo con datos
 * (ver traslados.ts y alertas.ts). La interfaz (components/registro) pinta
 * estos campos y utils/registro/texto.ts los convierte en el párrafo final.
 *
 * Plantillas de `frase`: `{v}` se sustituye por el valor. Las frases de un
 * bloque se unen con comas en una misma oración; `nueva` abre otra oración y
 * `union: ' '` pega la frase a la anterior con un espacio en lugar de coma.
 */

/** Valor de un check: presente = marcado; el texto es el detalle libre. */
export type Marcas = Record<string, string>;
export type Valor = string | number | boolean | null | Marcas | undefined;
export type Valores = Record<string, Valor>;

/** Condición para mostrar un campo o un recordatorio. */
export type Condicion =
  | { key: string; es: Valor | Valor[] }
  | { key: string; incluye: string };

export interface Opcion {
  value: string;
  label: string;
  /** Texto en el párrafo final (por defecto, la etiqueta). */
  texto?: string;
  sub?: string;
  /** Si se indica, al marcar el check aparece un detalle libre con este placeholder. */
  detalle?: string;
  /** Con detalle escrito, el texto final usa solo el detalle (p. ej. "Otros"). */
  soloDetalle?: boolean;
}

interface CampoBase {
  key: string;
  label: string;
  placeholder?: string;
  frase?: string;
  cuando?: Condicion;
  /** Ocupa todo el ancho del formulario. */
  full?: boolean;
  /** Empieza una oración nueva en el texto final. */
  nueva?: boolean;
  /** Une la frase a la anterior con este separador en lugar de ", ". */
  union?: string;
}

export type Campo =
  | (CampoBase & { tipo: 'texto' | 'area' })
  /** `desconocida`: añade el botón "Desconocida" y es la frase que se usa al marcarlo. */
  | (CampoBase & { tipo: 'hora'; desconocida?: string })
  | (CampoBase & { tipo: 'numero'; unidad?: string; min?: number; max?: number; step?: number })
  | (CampoBase & { tipo: 'marca'; si: string })
  | (CampoBase & { tipo: 'opciones'; opciones: Opcion[] })
  | (CampoBase & { tipo: 'checks'; opciones: Opcion[]; separador?: string });

/** Valor guardado en un campo hora cuando se marca "Desconocida". */
export const HORA_DESCONOCIDA = 'desconocida';

/** Recordatorio de consulta: nunca pasa al texto final. */
export type Recuerda = string | { texto: string; cuando: Condicion };

/**
 * Marca de un toque: marcada (true) escribe `si` en el texto; sin marcar no
 * escribe nada. Con `si` vacío solo sirve para mostrar los campos que dependen de ella.
 */
export const marca = (key: string, label: string, si: string, extra: Partial<CampoBase> = {}): Campo => ({
  tipo: 'marca', key, label, si, ...extra,
});
