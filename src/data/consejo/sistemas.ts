import type { Sistema } from './tipos';

/** Apartado "Consejo sanitario" (menú, portada y buscador). */
export const CONSEJO = {
  href: '/consejo',
  label: 'Consejo',
  titulo: 'Consejo sanitario telefónico',
  desc: 'Signos de alarma y consejos por motivo de consulta',
  keywords: 'triaje telefonico consejo signos de alarma motivo consulta urgencias domicilio',
};

export const SISTEMAS: Sistema[] = [
  { id: 'neuro', label: 'Neurológico', corto: 'Neuro', color: '#a78bfa', piezas: ['neuro_cerebro', 'neuro_cerebelo', 'neuro_medula', 'neuro_nervios'], camara: { y: 1.5, alto: 0.62, giro: -38 }, ancla: [0.02, 1.62, 0.04], lado: 'izq' },
  { id: 'cardio', label: 'Cardiovascular', corto: 'Cardio', color: '#f87171', piezas: ['cardio_corazon', 'cardio_coronarias', 'cardio_arterias', 'cardio_venas'], camara: { y: 1.26, alto: 0.78, giro: 20 }, ancla: [0.03, 1.29, 0.04], lado: 'der' },
  { id: 'respiratorio', label: 'Respiratorio', corto: 'Respira', color: '#56ccf2', piezas: ['resp_pulmones', 'resp_via'], camara: { y: 1.32, alto: 0.6, giro: -28 }, ancla: [-0.09, 1.32, 0.03], lado: 'izq' },
  { id: 'digestivo', label: 'Digestivo', corto: 'Digestivo', color: '#fb923c', piezas: ['dig_higado', 'dig_vesicula', 'dig_estomago', 'dig_pancreas', 'dig_delgado', 'dig_colon', 'dig_bazo'], camara: { y: 1.08, alto: 0.66, giro: 24 }, ancla: [0.06, 1.04, 0.03], lado: 'der' },
  { id: 'urogenital', label: 'Urinario y ginecológico', corto: 'Uro · Gine', color: '#fde047', piezas: ['uro_rinones', 'uro_via'], camara: { y: 1.0, alto: 0.58, giro: 152 }, ancla: [-0.01, 0.9, 0.0], lado: 'izq' },
  { id: 'musculo', label: 'Musculoesquelético', corto: 'Músculo', color: '#e8dcc4', piezas: ['musc_huesos', 'musc_columna'], camara: { y: 0.85, alto: 1.85, giro: -32 }, ancla: [-0.13, 0.5, 0.0], lado: 'izq' },
  { id: 'orl', label: 'Ojos, oído, nariz y boca', corto: 'ORL · Ojos', color: '#f472b6', piezas: ['orl_garganta', 'resp_via'], camara: { y: 1.55, alto: 0.44, giro: 52 }, ancla: [0.01, 1.54, 0.08], lado: 'der' },
  { id: 'piel', label: 'Piel, alergia y heridas', corto: 'Piel', color: '#2dd4bf', piezas: ['piel'], camara: { y: 0.95, alto: 1.7, giro: 34 }, ancla: [0.31, 1.03, -0.04], lado: 'der' },
  { id: 'toxicos', label: 'Tóxicos y exposición a agentes', corto: 'Tóxicos', color: '#a3e635', piezas: ['dig_estomago', 'dig_higado', 'uro_rinones', 'resp_via', 'resp_pulmones'], camara: { y: 1.24, alto: 0.8, giro: 20 }, ancla: [-0.06, 1.15, 0.05], lado: 'izq' },
  { id: 'psiquiatrico', label: 'Salud mental', corto: 'Psiquiátrico', color: '#e879f9', piezas: ['neuro_cerebro'], camara: { y: 1.55, alto: 0.5, giro: 30 }, ancla: [0.04, 1.66, 0.02], lado: 'der' },
  { id: 'general', label: 'Malestar general, fiebre y azúcar', corto: 'General', color: '#93c5fd', piezas: ['neuro_cerebro', 'cardio_corazon', 'dig_pancreas', 'dig_higado', 'uro_rinones', 'cardio_arterias'], camara: { y: 0.87, alto: 1.95, giro: 14 }, ancla: [0.14, 0.42, 0.0], lado: 'der' },
];
