/** Esquema del consejo sanitario telefónico: datos separados de la vista. */

export type SistemaId =
  | 'neuro' | 'cardio' | 'respiratorio' | 'digestivo' | 'urogenital'
  | 'musculo' | 'orl' | 'piel' | 'general';

/** Nombres de las mallas de public/modelos/cuerpo.glb */
export type Pieza =
  | 'piel'
  | 'neuro_cerebro' | 'neuro_cerebelo' | 'neuro_medula' | 'neuro_nervios'
  | 'cardio_corazon' | 'cardio_coronarias' | 'cardio_arterias' | 'cardio_venas'
  | 'resp_pulmones' | 'resp_via'
  | 'dig_higado' | 'dig_vesicula' | 'dig_estomago' | 'dig_pancreas' | 'dig_delgado' | 'dig_colon' | 'dig_bazo'
  | 'uro_rinones' | 'uro_via'
  | 'orl_garganta'
  | 'musc_huesos' | 'musc_columna';

/** Zona a encuadrar, en metros del modelo (y = altura). Giro en grados: 0 = de frente, 180 = espalda. */
export interface Camara {
  y: number;
  alto: number;
  giro?: number;
  x?: number;
}

export interface Sistema {
  id: SistemaId;
  label: string;
  corto: string;
  color: string;
  piezas: Pieza[];
  camara: Camara;
  /** Punto del cuerpo al que apunta la etiqueta en la vista general [x, y, z] y lado en el que se coloca. */
  ancla: [number, number, number];
  lado: 'izq' | 'der';
}

export interface Motivo {
  id: string;
  sistema: SistemaId;
  label: string;
  /** Sinónimos y palabras que usa quien llama. */
  buscar: string;
  /** La idea que no se puede escapar, en una frase. */
  clave: string;
  foco: Pieza[];
  camara?: Camara;
  /** Rojo: emergencia, enviar recurso. */
  emergencia: string[];
  /** Ámbar: valoración presencial urgente. */
  presencial: string[];
  /** Diagnósticos que hay que tener en la cabeza: [qué, pista]. */
  descartar: [string, string][];
  preguntas: string[];
  /** Perfiles en los que se baja el umbral de derivación. */
  riesgo: string[];
  consejo: string[];
  evitar: string[];
  rellamar: string[];
  enlaces?: { label: string; href: string }[];
  fuentes: string[];
}
