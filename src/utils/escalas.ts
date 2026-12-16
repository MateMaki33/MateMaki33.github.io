/**
 * Cálculo de escalas, compartido por las calculadoras y el registro de alertas.
 * Funciones puras: devuelven null si faltan datos.
 */

// ── Madrid-DIRECT ────────────────────────────────────────────────────
/** Penalización por TAS: −1 (180–189), −2 (190–199), −3 (200–209), −4 (≥ 210). */
export function madridDirectPenTas(tas: number | null): number {
  const t = tas ?? 0;
  if (t >= 210) return 4;
  if (t >= 200) return 3;
  if (t >= 190) return 2;
  if (t >= 180) return 1;
  return 0;
}

/** Penalización por edad: −1 por cada año a partir de los 85. */
export const madridDirectPenEdad = (edad: number | null): number =>
  edad && edad > 85 ? Math.floor(edad - 85) : 0;

/** Puntos de exploración (0–5) menos las penalizaciones por TAS y edad. */
export const madridDirect = (puntosExploracion: number, tas: number | null, edad: number | null): number =>
  puntosExploracion - madridDirectPenTas(tas) - madridDirectPenEdad(edad);

// ── qSOFA ────────────────────────────────────────────────────────────
export interface QsofaDatos { fr: number | null; tas: number | null; gcs: number | null }

/** FR ≥ 22, TAS ≤ 100 y Glasgow < 15: un punto cada uno. Null si falta algún dato. */
export function qsofa({ fr, tas, gcs }: QsofaDatos): number | null {
  if (fr === null || tas === null || gcs === null) return null;
  return +(fr >= 22) + +(tas <= 100) + +(gcs < 15);
}

// ── Trauma Score revisado (RTS) ──────────────────────────────────────
export const rtsCodigoGcs = (v: number) => (v >= 13 ? 4 : v >= 9 ? 3 : v >= 6 ? 2 : v >= 4 ? 1 : 0);
export const rtsCodigoTas = (v: number) => (v > 89 ? 4 : v >= 76 ? 3 : v >= 50 ? 2 : v >= 1 ? 1 : 0);
export const rtsCodigoFr = (v: number) => (v > 29 ? 3 : v >= 10 ? 4 : v >= 6 ? 2 : v >= 1 ? 1 : 0);

export interface Rts { rts: number; trts: number }

/** RTS ponderado (0–7,84) y T-RTS de triaje (0–12). Null si falta GCS, TAS o FR. */
export function rts(gcs: number | null, tas: number | null, fr: number | null): Rts | null {
  if (gcs === null || tas === null || fr === null) return null;
  const g = rtsCodigoGcs(gcs), t = rtsCodigoTas(tas), f = rtsCodigoFr(fr);
  return { rts: 0.9368 * g + 0.7326 * t + 0.2908 * f, trts: g + t + f };
}

// ── Índice de shock ──────────────────────────────────────────────────
/** FC / TAS. Null si falta alguno o la TAS es 0. */
export const indiceShock = (fc: number | null, tas: number | null): number | null =>
  fc && tas ? fc / tas : null;
