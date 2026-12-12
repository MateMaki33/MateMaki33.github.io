/**
 * Datos pediátricos de emergencia con su fuente.
 *
 * Fuentes (consultadas en diciembre de 2026):
 *  - ERC: European Resuscitation Council Guidelines 2025 Paediatric Life Support
 *    (Djakow J et al. Resuscitation 2025;215 Suppl 1:110767), en la versión
 *    adaptada por Resuscitation Council UK (publicada 27/10/2025).
 *  - RCUK: Paediatric emergency drug chart (Guidelines 2025), incluido en
 *    "Paediatric emergency algorithms & resources", feb. 2026, versión 6.
 *  - GALAXIA: Guía de actuación en anafilaxia GALAXIA 2022.
 *  - SEUP-EE: SEUP, algoritmo de estatus epiléptico, enero 2025.
 *  - SEUP-SA: SEUP, Sedoanalgesia en Urgencias pediátricas, 4.ª ed. 2024
 *    (tablas 7 y 9) y hoja de dosificación SEUP-SEFH (presentaciones).
 *  - HUVR: Manual de atención inicial al paciente pediátrico con traumatismo
 *    grave, H. U. Virgen del Rocío 2024 (tabla de SRI de la app).
 *  - Teleflex: tallas orientativas de mascarilla laríngea por peso (fabricante).
 */

export const FUENTES: Record<string, string> = {
  ERC: 'ERC 2025 · Soporte Vital Pediátrico',
  RCUK: 'RCUK · Paediatric emergency drug chart 2025 (feb. 2026)',
  GALAXIA: 'GALAXIA 2022 · Anafilaxia',
  'SEUP-EE': 'SEUP · Estatus epiléptico (ene. 2025)',
  'SEUP-SA': 'SEUP · Sedoanalgesia, 4.ª ed. (2024)',
  HUVR: 'H. U. Virgen del Rocío · Manual trauma pediátrico (2024)',
  Teleflex: 'Fabricante (Teleflex) · orientativo',
};

/**
 * Tabla RCUK 2025 (feb. 2026, V6). Pesos medios sobre masa magra del
 * percentil 50 (niños y niñas). Tubos según neonato a término.
 * tetSin = sin balón (ID mm) · tetCon = con balón (ID mm) · julios = desfibrilación manual.
 */
export interface FilaRcuk {
  edad: string;
  /** Edad mínima de la fila, en meses */
  desdeMeses: number;
  kg: number;
  tetSin: string | null;
  tetCon: string | null;
  julios: number;
}

export const RCUK_TABLA: FilaRcuk[] = [
  { edad: '< 1 mes', desdeMeses: 0, kg: 3.5, tetSin: '3,0', tetCon: null, julios: 20 },
  { edad: '1 mes', desdeMeses: 1, kg: 4, tetSin: '3,0–3,5', tetCon: '3,0', julios: 20 },
  { edad: '3 meses', desdeMeses: 3, kg: 5, tetSin: '3,5', tetCon: '3,0', julios: 20 },
  { edad: '6 meses', desdeMeses: 6, kg: 7, tetSin: '3,5', tetCon: '3,0', julios: 30 },
  { edad: '1 año', desdeMeses: 12, kg: 10, tetSin: '4,0', tetCon: '3,5', julios: 40 },
  { edad: '2 años', desdeMeses: 24, kg: 12, tetSin: '4,5', tetCon: '4,0', julios: 50 },
  { edad: '3 años', desdeMeses: 36, kg: 14, tetSin: '4,5–5,0', tetCon: '4,0–4,5', julios: 60 },
  { edad: '4 años', desdeMeses: 48, kg: 16, tetSin: '5,0', tetCon: '4,5', julios: 70 },
  { edad: '5 años', desdeMeses: 60, kg: 18, tetSin: '5,0–5,5', tetCon: '4,5–5,0', julios: 80 },
  { edad: '6 años', desdeMeses: 72, kg: 20, tetSin: '5,5', tetCon: '5,0', julios: 80 },
  { edad: '7 años', desdeMeses: 84, kg: 23, tetSin: '5,5–6,0', tetCon: '5,0–5,5', julios: 100 },
  { edad: '8 años', desdeMeses: 96, kg: 26, tetSin: null, tetCon: '6,0–6,5', julios: 110 },
  { edad: '10 años', desdeMeses: 120, kg: 30, tetSin: null, tetCon: '7,0', julios: 120 },
  { edad: '12 años', desdeMeses: 144, kg: 38, tetSin: null, tetCon: '7,0–7,5', julios: 150 },
  { edad: '14 años', desdeMeses: 168, kg: 50, tetSin: null, tetCon: '7,0–8,0', julios: 150 },
];

/** Fila RCUK para una edad (la fila de edad inmediatamente inferior). */
export function filaPorEdad(totalMeses: number): FilaRcuk {
  let f = RCUK_TABLA[0];
  for (const r of RCUK_TABLA) if (totalMeses >= r.desdeMeses) f = r;
  return f;
}

/** Fila RCUK para un peso real (la de peso inmediatamente inferior). */
export function filaPorPeso(kg: number): FilaRcuk {
  let f = RCUK_TABLA[0];
  for (const r of RCUK_TABLA) if (kg >= r.kg) f = r;
  return f;
}

/** Dosis de adrenalina IM en anafilaxia por tramos de edad (GALAXIA 2022 / RCUK). */
export function adrenalinaImPorEdad(totalMeses: number): string {
  if (totalMeses < 6) return '0,1–0,15 mg';
  if (totalMeses < 72) return '0,15 mg';
  if (totalMeses < 156) return '0,3 mg';
  return '0,5 mg';
}

/** Talla orientativa de mascarilla laríngea por peso (fabricante). */
export function mascarillaLaringea(kg: number): string {
  return kg < 5 ? '1' : kg < 10 ? '1,5' : kg < 20 ? '2' : kg < 30 ? '2,5' : kg < 50 ? '3' : kg < 70 ? '4' : '5';
}
