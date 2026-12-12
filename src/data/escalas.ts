export type EscalaGrupo = 'Neuro' | 'Trauma' | 'Sepsis / gravedad' | 'Quemados' | 'Pediatría' | 'Fármacos';

export interface Escala {
  id: string;
  label: string;
  grupo: EscalaGrupo;
  /** Una línea: qué calcula. Se muestra en portada y en el buscador. */
  desc: string;
  /** Términos extra para el buscador global. */
  keywords?: string;
}

const escalas: Escala[] = [
  { id: 'glasgow',        label: 'Glasgow (GCS)',          grupo: 'Neuro',             desc: 'Adulto y lactante · GCS-P',                 keywords: 'coma tce consciencia pupilas' },
  { id: 'madrid-direct',  label: 'Madrid-DIRECT',          grupo: 'Neuro',             desc: 'Oclusión de gran vaso · destino ictus',      keywords: 'ictus trombectomia lvo' },
  { id: 'trauma-score',   label: 'Trauma Score (RTS)',     grupo: 'Trauma',            desc: 'RTS ponderado y T-RTS',                      keywords: 'rts politrauma' },
  { id: 'indice-shock',   label: 'Índice de Shock',        grupo: 'Trauma',            desc: 'FC/TAS · SIPA pediátrico',                   keywords: 'shock hemorragia transfusion sipa' },
  { id: 'qsofa',          label: 'qSOFA',                  grupo: 'Sepsis / gravedad', desc: 'Cribado de sepsis (Sepsis-3)',               keywords: 'sepsis infeccion' },
  { id: 'news2',          label: 'NEWS2',                  grupo: 'Sepsis / gravedad', desc: 'Alerta precoz de deterioro',                 keywords: 'news early warning sepsis deterioro' },
  { id: 'parkland',       label: 'Fluidos del quemado',    grupo: 'Quemados',          desc: 'Parkland · ABLS · ritmo ml/h',               keywords: 'parkland abls fluidoterapia quemado' },
  { id: 'scq-pediatrica', label: '% SCQ (Lund-Browder)',   grupo: 'Quemados',          desc: 'Superficie quemada por edad',                keywords: 'superficie corporal quemada lund browder regla 9 wallace' },
  { id: 'pediatria',      label: 'Peso y dosis pediátricas', grupo: 'Pediatría',       desc: 'Peso RCUK · dosis · tubo · mascarilla',      keywords: 'niño pediatrico apls rcuk erc dosis tubo tet adrenalina' },
  { id: 'itp',            label: 'Índice Trauma Pediátrico', grupo: 'Pediatría',       desc: 'ITP (−6 a +12)',                             keywords: 'itp tepas niño' },
  { id: 'codigo-ppt',     label: 'Código PPT',             grupo: 'Pediatría',         desc: 'Activación trauma pediátrico P0–P3',         keywords: 'ppt trauma pediatrico activacion' },
  { id: 'perfusiones',    label: 'Perfusiones',            grupo: 'Fármacos',          desc: 'Dosis ↔ ml/h con cualquier dilución',        keywords: 'bomba perfusion ml/h dilucion mcg/kg/min noradrenalina' },
];

export const GRUPOS: EscalaGrupo[] = ['Neuro', 'Trauma', 'Sepsis / gravedad', 'Quemados', 'Pediatría', 'Fármacos'];

export default escalas;
