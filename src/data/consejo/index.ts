import { MOTIVOS_A } from './motivos-a';
import { MOTIVOS_B } from './motivos-b';
import { MOTIVOS_C } from './motivos-c';
import type { Motivo } from './tipos';

export * from './tipos';
export { SISTEMAS, CONSEJO } from './sistemas';
export { FUENTES } from './fuentes';

export const MOTIVOS: Motivo[] = [...MOTIVOS_A, ...MOTIVOS_B, ...MOTIVOS_C];

/** Los que más entran por teléfono: acceso directo en la vista general. */
export const FRECUENTES = [
  'vomitos', 'sincope', 'dolor-abdominal', 'dolor-toracico', 'disnea', 'mareo',
  'fiebre-adulto', 'fiebre-nino', 'cefalea', 'diarrea', 'caida-anciano', 'ansiedad',
];
