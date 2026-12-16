import type { Campo } from './esquema';

/**
 * Campos comunes a todos los traslados (cada tipo puede ocultarlos o renombrarlos).
 * Se pintan por parejas: origen junto a quien solicita, destino junto a quien acepta.
 */
export const CAMPOS_TRASLADO: Campo[] = [
  { tipo: 'texto', key: 'origen', label: 'Origen', placeholder: 'Centro, unidad, cama', frase: 'de {v}' },
  { tipo: 'texto', key: 'solicitante', label: 'Solicita', frase: 'solicita {v}' },
  { tipo: 'texto', key: 'destino', label: 'Destino', placeholder: 'Centro y unidad', frase: 'a {v}' },
  { tipo: 'texto', key: 'responsable', label: 'Acepta', frase: 'acepta {v}' },
  { tipo: 'area', key: 'motivo', label: 'Motivo / enfermedad actual', frase: '{v}', full: true, nueva: true },
];

/** Parejas que comparten fila; si el tipo oculta uno, el otro ocupa la fila entera. */
export const PAREJAS: [string, string][] = [
  ['origen', 'solicitante'],
  ['destino', 'responsable'],
  ['lugar', 'hora'],
  ['destino', 'receptor'],
];

/** Orden de las frases de origen y destino en la primera oración del traslado. */
export const ORDEN_ORIGEN_DESTINO = ['origen', 'solicitante', 'destino', 'responsable'];

export const RECUERDA_CONFIRMAR_DESTINO = 'Confirmar el destino con el médico de origen.';
export const RECUERDA_VALIDAR_FICHA = 'Validar la ficha al terminar.';

/** Campos comunes de la alerta hospitalaria (la hora de inicio la define cada código). */
export const CAMPOS_ALERTA_LUGAR: Campo[] = [
  { tipo: 'texto', key: 'lugar', label: 'Lugar / contexto', placeholder: 'Vía pública, domicilio…', frase: '{v}' },
];

export const CAMPOS_ALERTA_DESTINO: Campo[] = [
  { tipo: 'texto', key: 'destino', label: 'Hospital de destino', frase: 'a {v}' },
  { tipo: 'texto', key: 'receptor', label: 'Recibe', placeholder: 'Unidad o responsable', frase: 'recibe {v}' },
  { tipo: 'numero', key: 'eta', label: 'Llegada estimada', unidad: 'min', min: 0, max: 240, frase: 'llegada en {v} min' },
];
