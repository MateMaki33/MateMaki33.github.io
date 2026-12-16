/**
 * Test de Malinas (0 a 10). Cada apartado puntúa 0 / 1 / 2.
 * La bolsa no se pregunta aquí: se toma del campo "bolsa" de la gestante.
 */
export interface ItemMalinas {
  key: string;
  label: string;
  /** Texto en el párrafo final, antes de la respuesta. */
  texto: string;
  opciones: { value: number; label: string }[];
}

export const MALINAS_ITEMS: ItemMalinas[] = [
  {
    key: 'malParidad', label: 'Paridad', texto: 'paridad',
    opciones: [{ value: 0, label: '1' }, { value: 1, label: '2' }, { value: 2, label: '3 o más' }],
  },
  {
    key: 'malDuracion', label: 'Duración del parto', texto: 'duración del parto',
    opciones: [{ value: 0, label: 'menos de 3 h' }, { value: 1, label: '3 a 5 h' }, { value: 2, label: '6 h o más' }],
  },
  {
    key: 'malContracciones', label: 'Duración de las contracciones', texto: 'contracciones de',
    opciones: [{ value: 0, label: 'menos de 1 min' }, { value: 1, label: '1 min' }, { value: 2, label: 'más de 1 min' }],
  },
  {
    key: 'malIntervalo', label: 'Intervalo entre contracciones', texto: 'intervalo entre contracciones',
    opciones: [{ value: 0, label: 'más de 5 min' }, { value: 1, label: '3 a 5 min' }, { value: 2, label: 'menos de 3 min' }],
  },
];

/** Campo de la gestante del que sale el apartado "bolsa" y sus puntos. */
export const MALINAS_BOLSA = {
  key: 'bolsa',
  puntos: { integra: 0, menos1h: 1, mas1h: 2 } as Record<string, number>,
};
