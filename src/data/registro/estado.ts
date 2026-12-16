import type { Campo, Opcion } from './esquema';

/**
 * Bloque común "Estado del paciente", en versión rápida para la llamada.
 * Los rangos min/max son solo de verosimilitud: fuera de ellos el campo
 * avisa "comprobar", sin bloquear. No son criterios clínicos.
 */

// ── Datos básicos (sin nombre ni identificadores) ────────────────────
export type UnidadEdad = 'años' | 'meses' | 'días' | 'horas';

export const UNIDADES_EDAD: UnidadEdad[] = ['años', 'meses', 'días'];
/** Neonato: tiempo de vida en lugar de edad. */
export const UNIDADES_VIDA: UnidadEdad[] = ['días', 'horas'];

export const RANGO_EDAD: Record<UnidadEdad, number> = { años: 110, meses: 24, días: 60, horas: 72 };
export const SINGULAR: Record<UnidadEdad, string> = { años: 'año', meses: 'mes', días: 'día', horas: 'hora' };

export const SEXOS: Opcion[] = [
  { value: 'varon', label: 'V', sub: 'Varón' },
  { value: 'mujer', label: 'M', sub: 'Mujer' },
];

export const POBLACION: Opcion[] = [
  { value: 'adulto', label: 'Adulto' },
  { value: 'pediatrico', label: 'Pediátrico' },
];

export const PESO = { min: 0.3, max: 250 };

export const CAMPOS_ANTECEDENTES: Campo[] = [
  { tipo: 'texto', key: 'antecedentes', label: 'Antecedentes', frase: 'AP: {v}' },
  { tipo: 'texto', key: 'alergias', label: 'Alergias', frase: 'alergias {v}', nueva: true },
];

// ── Constantes (TAS/TAD se agrupan como "TA s/d" en el texto) ────────
export const CAMPOS_CONSTANTES: Campo[] = [
  { tipo: 'numero', key: 'tas', label: 'TAS', unidad: 'mmHg', min: 40, max: 260 },
  { tipo: 'numero', key: 'tad', label: 'TAD', unidad: 'mmHg', min: 20, max: 160 },
  { tipo: 'numero', key: 'fc', label: 'FC', unidad: 'lpm', min: 20, max: 250, frase: 'FC {v}' },
  { tipo: 'numero', key: 'fr', label: 'FR', unidad: 'rpm', min: 4, max: 80, frase: 'FR {v}' },
  { tipo: 'numero', key: 'sat', label: 'SatO2', unidad: '%', min: 50, max: 100, frase: 'SatO2 {v}%' },
  { tipo: 'numero', key: 'temp', label: 'Tª', unidad: '°C', min: 30, max: 43, frase: 'Tª {v}' },
  { tipo: 'numero', key: 'gluc', label: 'Glucemia', unidad: 'mg/dl', min: 20, max: 600, frase: 'glucemia {v}' },
  { tipo: 'numero', key: 'etco2', label: 'EtCO2', unidad: 'mmHg', min: 5, max: 100, frase: 'EtCO2 {v}' },
  // Se registra el total que comunican, sin desglosar por componentes.
  { tipo: 'numero', key: 'gcs', label: 'Glasgow', min: 3, max: 15, frase: 'Glasgow {v}' },
];

// ── Soportes y medidas: un toque cada uno, texto fijo ────────────────
const s = (value: string, label: string, texto = label.toLowerCase()): Opcion => ({ value, label, texto });

export const CAMPO_SOPORTES: Campo = {
  tipo: 'checks', key: 'soportes', label: 'Soportes y medidas', frase: 'lleva {v}', nueva: true,
  opciones: [
    s('iot', 'IOT', 'IOT'),
    s('supraglotico', 'Supraglótico'),
    s('traqueo', 'Traqueostomía'),
    s('o2', 'O2', 'O2'),
    s('vmni', 'VMNI', 'VMNI'),
    s('vmi', 'VMI', 'VMI'),
    s('cardiocompresor', 'Cardiocompresor'),
    s('marcapasos', 'Marcapasos'),
    s('vvp', 'VVP', 'VVP'),
    s('vvc', 'VVC', 'VVC'),
    s('io', 'Vía IO', 'vía IO'),
    s('arterial', 'Catéter arterial'),
    s('bombas', 'Bombas'),
    s('collarin', 'Collarín'),
    s('colchon', 'Colchón de vacío'),
    s('tablero', 'Tablero'),
    s('cuchara', 'Camilla de cuchara'),
    s('ferulas', 'Férulas'),
    s('pelvico', 'Cinturón pélvico'),
    s('sng', 'SNG', 'SNG'),
    s('sv', 'Sonda vesical'),
    s('drenaje', 'Drenaje torácico'),
    s('contMecanica', 'Contención mecánica'),
    s('contFarma', 'Contención farmacológica'),
  ],
};

export const CAMPOS_CLINICA: Campo[] = [
  { tipo: 'texto', key: 'soportesDetalle', label: 'Detalle de soportes', placeholder: 'Calibre, localización, parámetros…', frase: '({v})', union: ' ', full: true },
  { tipo: 'area', key: 'situacion', label: 'Situación clínica', placeholder: 'Neurológico, respiratorio, hemodinámico…', frase: '{v}', nueva: true },
  { tipo: 'area', key: 'medicacion', label: 'Medicación y perfusiones', frase: 'tto.: {v}', nueva: true },
];
