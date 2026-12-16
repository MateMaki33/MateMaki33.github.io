import type { Valores } from '../../data/registro/esquema';
import { MALINAS_BOLSA, MALINAS_ITEMS } from '../../data/registro/malinas';

export interface ResultadoMalinas {
  /** Algún apartado propio del test (no la bolsa) tiene respuesta. */
  tocado: boolean;
  /** Total 0–10 solo si están los cinco apartados (bolsa incluida). */
  total: number | null;
  /** Apartados respondidos, sin la bolsa, para el texto final. */
  respondidos: { texto: string; respuesta: string; puntos: number }[];
  /** Puntos parciales sumados hasta ahora (para mostrar en la calculadora). */
  parcial: number;
  bolsa: number | null;
}

export function calcularMalinas(esp: Valores): ResultadoMalinas {
  const respondidos = MALINAS_ITEMS.flatMap((item) => {
    const opt = item.opciones.find((o) => o.value === esp[item.key]);
    return opt ? [{ texto: item.texto, respuesta: opt.label, puntos: opt.value }] : [];
  });
  const b = esp[MALINAS_BOLSA.key];
  const bolsa = typeof b === 'string' && b in MALINAS_BOLSA.puntos ? MALINAS_BOLSA.puntos[b] : null;
  const parcial = respondidos.reduce((s, r) => s + r.puntos, 0) + (bolsa ?? 0);
  const completo = respondidos.length === MALINAS_ITEMS.length && bolsa !== null;
  return { tocado: respondidos.length > 0, total: completo ? parcial : null, respondidos, parcial, bolsa };
}
