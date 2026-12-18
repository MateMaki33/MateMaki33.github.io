/**
 * Escalas de las alertas, calculadas con lo ya registrado: Madrid-DIRECT con
 * sus ítems de exploración; qSOFA, RTS e índice de shock solo de las constantes.
 * El cálculo es el de src/utils/escalas.ts, el mismo que usan las calculadoras.
 */
import { MADRID_ITEMS, type CodigoAlerta, type Escala } from '../../data/registro/alertas';
import type { Valores } from '../../data/registro/esquema';
import { indiceShock, madridDirect, madridDirectPenEdad, madridDirectPenTas, qsofa, rts } from '../escalas';
import { esMarcas } from './campos';

export interface ResultadoEscala {
  id: Escala;
  label: string;
  /** Valor ya formateado, o null si faltan datos. */
  valor: string | null;
  /** Qué falta, o de dónde sale el valor. */
  nota: string;
  /** Frase para el texto (null si no hay valor). */
  frase: string | null;
}

const n = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const dec = (v: number, d = 2) => v.toFixed(d).replace('.', ',');
const faltan = (pares: [string, unknown][]) => pares.filter(([, v]) => n(v) === null).map(([k]) => k);

function madrid(esp: Valores, estado: Valores): ResultadoEscala {
  const label = 'Madrid-DIRECT';
  const md = esp.md;
  if (!esMarcas(md)) return { id: 'madrid', label, valor: null, nota: 'Marca los déficits o “Ninguno”', frase: null };
  const exploracion = MADRID_ITEMS.filter((it) => it.value in md).length;
  const tas = n(estado.tas);
  // Edad en meses o días: menor de 85 años, no penaliza.
  const enAnios = (estado.edadUnidad ?? 'años') === 'años';
  const edad = enAnios ? n(estado.edad) : n(estado.edad) === null ? null : 0;
  // Sin TAS y edad no hay puntuación: las penalizaciones forman parte de la escala.
  const falta = faltan([['TAS', tas], ['edad', edad]]);
  if (falta.length) {
    return { id: 'madrid', label, valor: null, nota: `Exploración ${exploracion} · falta ${falta.join(' y ')} para puntuar`, frase: null };
  }
  const penTas = madridDirectPenTas(tas);
  const penEdad = madridDirectPenEdad(edad);
  const total = madridDirect(exploracion, tas, edad);
  const destino = total >= 2 ? 'hospital de guardia para trombectomía' : 'unidad de ictus más cercana';
  return {
    id: 'madrid', label, valor: String(total),
    nota: `Exploración ${exploracion} · TAS −${penTas} · edad −${penEdad} → ${destino}`,
    frase: `Madrid-DIRECT ${total} (exploración ${exploracion}, TAS −${penTas}, edad −${penEdad})`,
  };
}

export function calcularEscalas(codigo: CodigoAlerta, esp: Valores, estado: Valores): ResultadoEscala[] {
  const { fr, tas, fc, gcs } = estado;
  return (codigo.escalas ?? []).map((id): ResultadoEscala => {
    if (id === 'madrid') return madrid(esp, estado);
    if (id === 'qsofa') {
      const v = qsofa({ fr: n(fr), tas: n(tas), gcs: n(gcs) });
      return v === null
        ? { id, label: 'qSOFA', valor: null, nota: `Falta: ${faltan([['FR', fr], ['TAS', tas], ['Glasgow', gcs]]).join(', ')}`, frase: null }
        : { id, label: 'qSOFA', valor: String(v), nota: 'De FR, TAS y Glasgow', frase: `qSOFA ${v}` };
    }
    if (id === 'rts') {
      const r = rts(n(gcs), n(tas), n(fr));
      return r === null
        ? { id, label: 'RTS', valor: null, nota: `Falta: ${faltan([['Glasgow', gcs], ['TAS', tas], ['FR', fr]]).join(', ')}`, frase: null }
        : { id, label: 'RTS', valor: dec(r.rts), nota: `T-RTS ${r.trts}/12`, frase: `RTS ${dec(r.rts)}` };
    }
    const s = indiceShock(n(fc), n(tas));
    return s === null
      ? { id, label: 'Índice de shock', valor: null, nota: `Falta: ${faltan([['FC', fc], ['TAS', tas]]).join(', ')}`, frase: null }
      : { id, label: 'Índice de shock', valor: dec(s), nota: 'FC / TAS', frase: `índice de shock ${dec(s)}` };
  });
}
