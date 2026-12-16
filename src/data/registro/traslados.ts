import { marca, type Campo, type Condicion, type Recuerda } from './esquema';

/**
 * Tipos de traslado interhospitalario.
 * Para añadir o cambiar un tipo, edita solo este fichero.
 *  - preguntar: campos propios, que SÍ pasan al texto final.
 *  - recuerda: avisos de consulta, que NUNCA pasan al texto final.
 */
export interface TipoTraslado {
  id: string;
  label: string;
  /** Primera frase del texto final (por defecto, la etiqueta). */
  texto?: string;
  comunes?: {
    /** Campos comunes que no aplican a este tipo. */
    ocultar?: string[];
    /** Cambios de etiqueta o frase de campos comunes. */
    cambiar?: Record<string, { label?: string; frase?: string; placeholder?: string }>;
  };
  preguntar: Campo[];
  recuerda: Recuerda[];
  /** Quita el recordatorio común "Confirmar el destino con el médico de origen". */
  sinConfirmarDestino?: boolean;
  /** Muestra la calculadora del test de Malinas. */
  malinas?: boolean;
  estado?: {
    /** El bloque "Estado del paciente" solo se muestra si se cumple. */
    mostrarSi?: Condicion;
    /** Oculta el selector Adulto / Pediátrico. */
    ocultarPoblacion?: boolean;
    ocultarGlasgow?: boolean;
    /** Tiempo de vida en lugar de edad (neonato). */
    edadComoVida?: boolean;
  };
}

const traslados: TipoTraslado[] = [
  {
    id: 'idoneo',
    label: 'Centro idóneo, paciente no crítico',
    preguntar: [
      {
        tipo: 'opciones', key: 'cama', label: '¿Cama buscada por el emisor o derivado a urgencias?', full: true,
        opciones: [
          { value: 'emisor', label: 'Cama buscada por el emisor', texto: 'cama buscada por el hospital emisor' },
          { value: 'urgencias', label: 'Derivado a urgencias', texto: 'derivado a urgencias' },
        ],
      },
    ],
    recuerda: [
      'Traslado en SVB.',
      'Confirmar con el especialista de destino, salvo que entre por urgencias como un primario.',
    ],
  },

  {
    id: 'gestante',
    label: 'Gestante de riesgo',
    malinas: true,
    preguntar: [
      { tipo: 'numero', key: 'eg', label: 'Edad gestacional', unidad: 'sem', min: 4, max: 43, frase: 'EG {v} sem' },
      { tipo: 'numero', key: 'pfe', label: 'Peso fetal estimado', unidad: 'g', min: 100, max: 6000, frase: 'PFE {v} g' },
      {
        tipo: 'opciones', key: 'embarazo', label: 'Tipo de embarazo', full: true,
        opciones: [
          { value: 'unico', label: 'Feto único', texto: 'feto único' },
          { value: 'gemelar', label: 'Gemelar', texto: 'gemelar' },
          { value: 'otro', label: 'Otro', texto: '' },
        ],
      },
      { tipo: 'texto', key: 'embarazoOtro', label: 'Otro tipo de embarazo', frase: 'embarazo {v}', cuando: { key: 'embarazo', es: 'otro' } },
      { tipo: 'numero', key: 'g', label: 'Gestaciones', min: 0, max: 20, frase: 'G{v}', nueva: true },
      { tipo: 'numero', key: 'p', label: 'Partos', min: 0, max: 20, frase: 'P{v}', union: ' ' },
      { tipo: 'numero', key: 'c', label: 'Cesáreas', min: 0, max: 20, frase: 'C{v}', union: ' ' },
      { tipo: 'numero', key: 'a', label: 'Abortos', min: 0, max: 20, frase: 'A{v}', union: ' ' },
      {
        tipo: 'opciones', key: 'bolsa', label: 'Bolsa', full: true, nueva: true,
        opciones: [
          { value: 'integra', label: 'Íntegra', texto: 'bolsa íntegra' },
          { value: 'menos1h', label: 'Rota < 1 h', texto: 'bolsa rota < 1 h' },
          { value: 'mas1h', label: 'Rota > 1 h', texto: 'bolsa rota > 1 h' },
        ],
      },
      { tipo: 'texto', key: 'posicion', label: 'Exploración: posición del feto o fetos', frase: 'posición {v}', full: true },
      marca('dinamica', 'Dinámica de parto', 'dinámica de parto'),
      marca('maduracion', 'Maduración', 'maduración', { nueva: true }),
      { tipo: 'texto', key: 'maduracionDosis', label: 'Dosis de maduración', frase: '({v})', union: ' ', cuando: { key: 'maduracion', es: true } },
      marca('tocolitico', 'Tocolítico', 'tocolítico'),
      { tipo: 'texto', key: 'tocoFarmaco', label: 'Fármaco tocolítico', frase: '{v}', union: ' ', cuando: { key: 'tocolitico', es: true } },
      { tipo: 'texto', key: 'tocoRitmo', label: 'Ritmo', frase: 'a {v}', union: ' ', cuando: { key: 'tocolitico', es: true } },
      marca('camaEmisor', 'Emisor ya ha buscado cama', 'emisor ya ha buscado cama', { nueva: true }),
    ],
    recuerda: [
      { texto: 'El emisor no ha buscado cama: iniciar la búsqueda.', cuando: { key: 'camaEmisor', es: null } },
      { texto: 'El emisor ya tiene cama: confirmar con el hospital de destino.', cuando: { key: 'camaEmisor', es: true } },
      'El tocolítico puede ir con dial-a-flow, no necesita bomba de infusión.',
      'El Malinas por sí solo no basta para decidir.',
    ],
  },

  {
    id: 'neonato',
    label: 'Neonato',
    comunes: { cambiar: { motivo: { label: 'Diagnóstico principal', frase: '{v}' } } },
    estado: { ocultarPoblacion: true, ocultarGlasgow: true, edadComoVida: true },
    preguntar: [
      {
        tipo: 'checks', key: 'inotropicos', label: 'Soporte inotrópico', frase: 'inotrópicos: {v}', full: true,
        opciones: [
          { value: 'dopamina', label: 'Dopamina', texto: 'dopamina', detalle: 'Dosis' },
          { value: 'dobutamina', label: 'Dobutamina', texto: 'dobutamina', detalle: 'Dosis' },
          { value: 'adrenalina', label: 'Adrenalina', texto: 'adrenalina', detalle: 'Dosis' },
          { value: 'otro', label: 'Otro', texto: 'otro', detalle: 'Fármaco y dosis', soloDetalle: true },
        ],
      },
      marca('hipotermia', 'Hipotermia terapéutica', 'hipotermia terapéutica'),
      { tipo: 'area', key: 'complicaciones', label: 'Complicaciones', frase: 'complicaciones: {v}', full: true },
    ],
    recuerda: [
      'Llamar a la neonatóloga de guardia, que indica el nivel asistencial que necesita.',
      'Después, llamar al hospital que corresponda según la tabla de derivación de transporte neonatal.',
    ],
  },

  {
    id: 'salud-mental',
    label: 'Salud mental',
    comunes: { cambiar: { responsable: { label: 'Psiquiatra que acepta', frase: 'acepta {v}' } } },
    preguntar: [
      {
        tipo: 'opciones', key: 'colabora', label: '¿Colabora?', full: true,
        opciones: [
          { value: 'si', label: 'Sí', texto: 'colaborador' },
          { value: 'parcial', label: 'Parcialmente', texto: 'colabora parcialmente' },
          { value: 'no', label: 'No', texto: 'no colabora' },
        ],
      },
      {
        tipo: 'opciones', key: 'agresividad', label: 'Agresividad', full: true,
        opciones: [
          { value: 'no', label: 'No', texto: 'sin agresividad' },
          { value: 'auto', label: 'Auto', texto: 'autoagresividad' },
          { value: 'hetero', label: 'Hetero', texto: 'heteroagresividad' },
          { value: 'ambas', label: 'Ambas', texto: 'auto y heteroagresividad' },
        ],
      },
      marca('psiqOrigen', 'Psiquiatra de guardia en origen', 'psiquiatra de guardia en origen'),
      marca('contMecanica', 'Contención mecánica', 'contención mecánica'),
      marca('contFarma', 'Contención farmacológica', 'contención farmacológica'),
      { tipo: 'texto', key: 'contFarmaDetalle', label: 'Fármaco y dosis', frase: '({v})', union: ' ', cuando: { key: 'contFarma', es: true }, full: true },
      marca('forzoso', 'Orden de traslado forzoso', 'orden de traslado forzoso'),
    ],
    recuerda: [
      'Con psiquiatría de guardia en origen y paciente colaborador, total o parcial: proponer SVB.',
      'Si no colabora, o si no hay psiquiatría de guardia en origen: SVB o SVA según estado y agresividad.',
      'Confirmar con el psiquiatra de guardia de destino y registrar su nombre.',
    ],
  },

  {
    id: 'vuelta',
    label: 'Vuelta a hospital emisor',
    comunes: { cambiar: { destino: { label: 'Vuelve a (hospital y unidad)' } } },
    preguntar: [
      { tipo: 'texto', key: 'procedimiento', label: 'Procedimiento realizado', frase: '{v}', full: true },
      // Solo abre los campos de hemodinámica; no aporta texto propio.
      marca('hemodinamica', 'Hemodinámica', ''),
      { tipo: 'texto', key: 'stent', label: 'Stent', placeholder: 'p. ej. un stent en DA', frase: '{v}', cuando: { key: 'hemodinamica', es: true } },
      {
        tipo: 'opciones', key: 'acceso', label: 'Acceso', cuando: { key: 'hemodinamica', es: true },
        opciones: [
          { value: 'radial', label: 'Radial', texto: 'acceso radial' },
          { value: 'femoral', label: 'Femoral', texto: 'acceso femoral' },
        ],
      },
      { tipo: 'texto', key: 'perfusiones', label: 'Perfusiones continuas', frase: 'perfusiones {v}', full: true },
      marca('ci24', 'Código infarto < 24 h', 'código infarto < 24 h'),
    ],
    recuerda: [
      'Prioridad 2, normalmente en SVB.',
      'Tras código infarto, dentro de las primeras 24 horas: SVA con médico, prioridad 2.',
    ],
  },

  {
    id: 'otras-comunidades',
    label: 'Apoyo a otras comunidades',
    sinConfirmarDestino: true,
    comunes: { ocultar: ['responsable'] },
    preguntar: [
      {
        tipo: 'opciones', key: 'medio', label: 'Medio de llegada', full: true, frase: 'llegada en {v}',
        opciones: [
          { value: 'heli', label: 'Helicóptero', texto: 'helicóptero' },
          { value: 'ejecutiva', label: 'Avión · terminal ejecutiva', texto: 'avión, terminal ejecutiva' },
          { value: 'comercial', label: 'Avión · terminal comercial', texto: 'avión, terminal comercial' },
          { value: 'cuatrovientos', label: 'Aeródromo de Cuatro Vientos', texto: 'aeródromo de Cuatro Vientos' },
        ],
      },
      { tipo: 'texto', key: 'lugarLlegada', label: 'Lugar de llegada', frase: 'en {v}' },
      { tipo: 'hora', key: 'horaLlegada', label: 'Hora de llegada', frase: 'a las {v}' },
      { tipo: 'texto', key: 'vuelo', label: 'Datos del vuelo', frase: 'vuelo {v}', full: true, cuando: { key: 'medio', es: ['ejecutiva', 'comercial'] } },
      marca('equipo', 'Acompaña equipo sanitario', 'acompaña equipo sanitario'),
    ],
    recuerda: [
      'La comunidad que envía gestiona todo: no hay que confirmar con el hospital.',
      'Proponer SVB, en el que sube el equipo que acompaña; SVA solo de forma excepcional, si los pilotos van pasados de tiempo.',
      'Informar a ECO y/o Jefe de Guardia.',
      'En la ficha: pestaña "Apoyo a la gestión de traslado intercomunitario" y origen "OTROS".',
      { texto: 'Helicóptero: después hay que devolver a la dotación al helipuerto.', cuando: { key: 'medio', es: 'heli' } },
      { texto: 'Helicóptero: si el SESCAM pide un traslado a la Clínica Ruber Internacional, hay que hacerlo: es paciente de la sanidad pública.', cuando: { key: 'medio', es: 'heli' } },
      { texto: 'Terminal ejecutiva: pedir al recurso los datos de dotación y vehículo, enviarlos al aeropuerto por correo y avisar por teléfono.', cuando: { key: 'medio', es: 'ejecutiva' } },
      { texto: 'Terminal comercial: se envía el recurso a llegadas, sin más gestión.', cuando: { key: 'medio', es: 'comercial' } },
      { texto: 'Cuatro Vientos: comunicar por teléfono la entrada a pista.', cuando: { key: 'medio', es: 'cuatrovientos' } },
    ],
  },

  {
    id: 'domicilio',
    label: 'Hospitalización a domicilio',
    sinConfirmarDestino: true,
    comunes: {
      ocultar: ['solicitante'],
      cambiar: {
        origen: { label: 'Domicilio', placeholder: 'Dirección completa', frase: 'desde domicilio en {v}' },
        destino: { label: 'Hospital que lo reclama' },
        responsable: { label: 'Médico que lo reclama', frase: 'reclamado por {v}' },
      },
    },
    preguntar: [],
    recuerda: [
      'No hace falta confirmar destino: lo solicita el propio hospital.',
      'Va a urgencias de ese hospital.',
      'SVB en la mayoría de casos; puede precisar SVA.',
      'En la ficha: origen "OTROS" y dirección en comentarios.',
      'Recurso y prioridad se proponen manualmente.',
    ],
  },

  {
    id: 'trasplantes',
    label: 'Trasplantes',
    sinConfirmarDestino: true,
    comunes: { ocultar: ['origen', 'solicitante', 'destino', 'responsable', 'motivo'] },
    estado: { mostrarSi: { key: 'recoger', incluye: 'paciente' } },
    preguntar: [
      {
        tipo: 'checks', key: 'recoger', label: '¿Qué hay que recoger?', frase: 'recogida de {v}', full: true,
        opciones: [
          { value: 'organo', label: 'Órgano', texto: 'órgano' },
          { value: 'tejido', label: 'Tejido', texto: 'tejido' },
          { value: 'equipo', label: 'Equipo', texto: 'equipo' },
          { value: 'ecmo', label: 'ECMO móvil', texto: 'ECMO móvil' },
          { value: 'paciente', label: 'Paciente', texto: 'paciente' },
        ],
      },
      { tipo: 'texto', key: 'lugarRecogida', label: 'Lugar de recogida', frase: 'en {v}', union: ' ' },
      { tipo: 'hora', key: 'horaRecogida', label: 'Hora de recogida', frase: 'a las {v}', union: ' ' },
      { tipo: 'numero', key: 'personas', label: 'Nº de personas', min: 0, max: 20, frase: '{v} personas', nueva: true },
      marca('maleta', 'Maleta', 'maleta'),
      marca('nevera', 'Nevera', 'nevera'),
      marca('aeropuerto', 'Aeropuerto', ''),
      { tipo: 'texto', key: 'vuelo', label: 'Nº de vuelo', frase: 'vuelo {v}', cuando: { key: 'aeropuerto', es: true }, nueva: true },
      { tipo: 'texto', key: 'compania', label: 'Compañía', frase: '{v}', cuando: { key: 'aeropuerto', es: true } },
      { tipo: 'texto', key: 'procedencia', label: 'Procedencia o destino del vuelo', frase: 'procedencia o destino {v}', cuando: { key: 'aeropuerto', es: true }, full: true },
      { tipo: 'texto', key: 'destinoTx', label: 'Destino', frase: 'destino {v}', nueva: true },
      { tipo: 'texto', key: 'entrega', label: 'A quién se entrega', frase: 'se entrega a {v}' },
    ],
    recuerda: [
      'Proponer SERV. ESPECIAL, prioridad 0, 1 o 2 según la hora indicada.',
      'En la ficha, seleccionar "TRASPLANTES"; si es aeropuerto, "OTROS" y especificarlo en comentarios.',
      'Destino confirmado sin llamada.',
      'No se trasladan muestras sanguíneas, tejidos o muestras que no sean para implantar, ni tejidos para implante electivo.',
      'Excepción: biopsias intratrasplante urgentes, con valoración individual.',
    ],
  },

  {
    id: 'csur-ecmo',
    label: 'CSUR-ECMO pediátrico',
    preguntar: [
      {
        tipo: 'opciones', key: 'solicitaEcmo', label: '¿Quién solicita?', full: true, frase: 'solicita {v}',
        opciones: [
          { value: 'hudo', label: 'Equipo ECMO pediátrico H. U. Doce de Octubre', texto: 'ECMO pediátrico del H. U. Doce de Octubre' },
          { value: 'otra', label: 'Hospital de otra comunidad', texto: 'hospital de otra comunidad' },
        ],
      },
    ],
    recuerda: [
      'Informar a ECO y Jefe de Guardia; desde ese momento ECO asume la gestión.',
      'Si llama un hospital de otra comunidad, ponerlo en conferencia con el teléfono único CSUR-ECMO, que facilita ECO; la petición debe quedar grabada.',
      'SVA sin médico embarcado: en la asistencial van intensivista, perfusionista y enfermera del servicio; el resto, en coche de apoyo.',
    ],
  },
];

export default traslados;
