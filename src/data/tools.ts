export interface Tool {
  href: string;
  label: string;
  tag: string;
  desc: string;
  /** Path SVG (stroke) 24×24 */
  icon: string;
  keywords?: string;
}

export const TOOLS: Tool[] = [
  { href: '/pcr',                 label: 'Cronómetro PCR',   tag: 'Reanimación', desc: 'Ciclos, fármacos, acta y dosis pediátricas', keywords: 'rcp parada adrenalina amiodarona desfibrilacion erc', icon: 'M22 12h-4l-3 9L9 3l-3 9H2' },
  { href: '/escalas/perfusiones', label: 'Perfusiones',      tag: 'Cálculo',     desc: 'Dosis ↔ ml/h',                               keywords: 'bomba dilucion', icon: 'M8 2h8M9 2v4l-4 9a3 3 0 0 0 2.7 4.3h8.6A3 3 0 0 0 19 15l-4-9V2M7 13h10' },
  { href: '/farmacos',            label: 'Fármacos',         tag: 'Vademécum',   desc: 'Indicaciones, dosis y diluciones',           keywords: 'vademecum medicamentos', icon: 'M10 2v4M14 2v4M9 6h6a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2ZM7 12h10' },
  { href: '/triaje',              label: 'Triaje START',     tag: 'IMV',         desc: 'Clasificación y recuento de víctimas',       keywords: 'start triage imv catastrofe', icon: 'M4 4h16M4 4v16M8 8h12M8 13h12M8 18h12' },
  { href: '/ventilacion',         label: 'Ventilación',      tag: 'Parámetros',  desc: 'VMI y VMNI · parámetros iniciales',          keywords: 'respirador cpap bipap vmni', icon: 'M3 12h4l2 6 4-14 2 8h6' },
  { href: '/bibliografia',        label: 'Bibliografía',     tag: 'Fuentes',     desc: 'Referencias de los contenidos',               keywords: 'fuentes referencias', icon: 'M4 5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2zM4 19a2 2 0 0 0 2 2h12' },
];
