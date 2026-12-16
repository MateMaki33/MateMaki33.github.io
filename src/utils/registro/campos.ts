import type { Campo, Condicion, Marcas, Recuerda, Valor, Valores } from '../../data/registro/esquema';
import { CAMPOS_TRASLADO, PAREJAS, RECUERDA_CONFIRMAR_DESTINO, RECUERDA_VALIDAR_FICHA } from '../../data/registro/comunes';
import type { TipoTraslado } from '../../data/registro/traslados';

/** Un valor cuenta como respondido si no está vacío. */
export const tieneValor = (v: Valor): boolean => {
  if (v === null || v === undefined) return false;
  if (typeof v === 'string') return v.trim() !== '';
  if (typeof v === 'number') return Number.isFinite(v);
  if (typeof v === 'object') return Object.keys(v).length > 0;
  return true; // boolean: un "no" elegido también cuenta
};

export const esMarcas = (v: Valor): v is Marcas => typeof v === 'object' && v !== null;

export function cumple(c: Condicion | undefined, valores: Valores): boolean {
  if (!c) return true;
  const v = valores[c.key];
  if ('incluye' in c) return esMarcas(v) && c.incluye in v;
  const actual = v === undefined ? null : v;
  return Array.isArray(c.es) ? c.es.includes(actual) : c.es === actual;
}

export const visibles = (campos: Campo[], valores: Valores) => campos.filter((c) => cumple(c.cuando, valores));

export const recuerdaVisibles = (items: Recuerda[], valores: Valores): string[] =>
  items.flatMap((r) => (typeof r === 'string' ? [r] : cumple(r.cuando, valores) ? [r.texto] : []));

/** Si de una pareja (origen / solicita…) solo queda un campo, ocupa la fila entera. */
export function emparejar(campos: Campo[]): Campo[] {
  const keys = new Set(campos.map((c) => c.key));
  return campos.map((c) => {
    const suyas = PAREJAS.filter((p) => p.includes(c.key));
    const solo = suyas.length > 0 && !suyas.some(([a, b]) => keys.has(a) && keys.has(b));
    return solo ? { ...c, full: true } : c;
  });
}

/** Campos comunes del traslado, con lo que oculta o renombra el tipo elegido. */
export function camposComunesTraslado(tipo: TipoTraslado | undefined): Campo[] {
  const ocultar = tipo?.comunes?.ocultar ?? [];
  const cambiar = tipo?.comunes?.cambiar ?? {};
  return emparejar(
    CAMPOS_TRASLADO
      .filter((c) => !ocultar.includes(c.key))
      .map((c) => (cambiar[c.key] ? ({ ...c, ...cambiar[c.key] } as Campo) : c)),
  );
}

export function recuerdaTraslado(tipo: TipoTraslado | undefined, esp: Valores): string[] {
  const comun = tipo?.sinConfirmarDestino ? [RECUERDA_VALIDAR_FICHA] : [RECUERDA_CONFIRMAR_DESTINO, RECUERDA_VALIDAR_FICHA];
  return [...recuerdaVisibles(tipo?.recuerda ?? [], esp), ...comun];
}

/** ¿Se muestra el bloque "Estado del paciente" para este tipo? */
export const muestraEstado = (tipo: TipoTraslado | undefined, esp: Valores) =>
  cumple(tipo?.estado?.mostrarSi, esp);
