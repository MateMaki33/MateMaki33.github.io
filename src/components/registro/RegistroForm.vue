<template>
  <section class="rg" aria-labelledby="rg-title">
    <!-- Barra: modo y tipo / código -->
    <header class="rg-bar">
      <h1 id="rg-title" class="rg-title">Registro</h1>
      <div class="rg-seg" role="radiogroup" aria-label="Modo">
        <button
          v-for="m in MODOS"
          :key="m.value"
          type="button"
          role="radio"
          class="chip"
          :class="{ on: modo === m.value }"
          :aria-checked="modo === m.value"
          @click="cambiarModo(m.value)"
        >{{ m.label }}</button>
      </div>
      <select
        class="rg-select"
        :aria-label="modo === 'traslado' ? 'Tipo de traslado' : 'Código'"
        @change="seleccionar(($event.target as HTMLSelectElement).value)"
      >
        <option value="" disabled :selected="!seleccionado">{{ modo === 'traslado' ? 'Tipo de traslado…' : 'Código…' }}</option>
        <option v-for="o in opciones" :key="o.value" :value="o.value" :selected="o.value === (modo === 'traslado' ? tipoId : codigoId)">{{ o.label }}</option>
      </select>
      <span class="rg-privacy">No se guarda nada</span>
    </header>

    <div class="rg-grid">
      <!-- ═══ Llamada ═══ -->
      <section class="rg-col" aria-labelledby="rg-h-llamada">
        <h2 id="rg-h-llamada" class="rg-h">{{ modo === 'traslado' ? 'Traslado' : 'Alerta' }}</h2>
        <p v-if="!seleccionado" class="rg-empty">Elige arriba el {{ modo === 'traslado' ? 'tipo de traslado' : 'código' }}.</p>

        <template v-else-if="modo === 'traslado' && tipo">
          <Campos v-if="camposComunes.length" :campos="camposComunes" :valores="comun" />
          <div v-if="tipo.preguntar.length || tipo.malinas" class="rg-esp">
            <h3 class="rg-h3">{{ tipo.label }}</h3>
            <Campos :campos="tipo.preguntar" :valores="esp" />
            <MalinasCalc v-if="tipo.malinas" :esp="esp" :campos="tipo.preguntar" />
          </div>
        </template>

        <template v-else-if="modo === 'alerta' && codigo">
          <Campos :campos="camposAlerta" :valores="comun" />
          <div v-if="codigo.preguntar.length || codigo.escalas?.length" class="rg-esp">
            <h3 class="rg-h3">Código {{ codigo.label }}</h3>
            <Campos v-if="codigo.preguntar.length" :campos="codigo.preguntar" :valores="esp" />
            <EscalasAlerta v-if="codigo.escalas?.length" :codigo="codigo" :esp="esp" :estado="estado" />
          </div>
        </template>
      </section>

      <!-- ═══ Paciente ═══ -->
      <section class="rg-col" aria-labelledby="rg-h-paciente">
        <h2 id="rg-h-paciente" class="rg-h">Paciente</h2>
        <EstadoRapido
          v-if="seleccionado && mostrarEstado"
          :estado="estado"
          :glasgow="!tipo?.estado?.ocultarGlasgow || modo === 'alerta'"
          :vida="modo === 'traslado' && !!tipo?.estado?.edadComoVida"
          :poblacion="modo === 'traslado' && !tipo?.estado?.ocultarPoblacion"
        />
        <p v-else-if="seleccionado" class="rg-empty">Marca “Paciente” en lo que hay que recoger para registrar su estado.</p>
      </section>

      <!-- ═══ Situación, soportes y medicación ═══ -->
      <section class="rg-col rg-col--clin" aria-labelledby="rg-h-clinica">
        <h2 id="rg-h-clinica" class="rg-h">Situación y soportes</h2>
        <Campos v-if="seleccionado && mostrarEstado" :campos="CAMPOS_SITUACION" :valores="estado" />
      </section>

      <!-- ═══ Texto final y recordatorios ═══ -->
      <aside class="rg-col rg-out" aria-label="Texto para la ficha">
        <div class="rg-result" :class="{ 'is-expanded': ampliado }">
          <div class="rg-result-head">
            <h2 class="rg-h">Texto para la ficha</h2>
            <button type="button" class="rg-expand" :aria-expanded="ampliado" @click="ampliado = !ampliado">
              {{ ampliado ? 'Reducir' : 'Ampliar' }}
            </button>
          </div>
          <p ref="parrafo" class="rg-texto" :class="{ 'is-empty': !texto }">
            {{ texto || 'El texto aparece aquí mientras rellenas.' }}
          </p>
          <div class="rg-actions">
            <button type="button" class="rg-btn rg-btn--copy" :class="{ done: aviso === 'ok', fail: aviso === 'error' }" :disabled="!texto" @click="copiar">
              {{ aviso === 'ok' ? '✓ Copiado' : 'Copiar' }}
            </button>
            <button type="button" class="rg-btn" @click="pedirLimpiar">Limpiar todo</button>
          </div>
          <p class="rg-status" role="status">{{ mensajeAviso }}</p>
        </div>
        <Recuerda :items="recuerda" />
      </aside>
    </div>

    <dialog ref="dlg" class="rg-dialog" closedby="any" aria-labelledby="rg-dlg-t" @close="alCerrarDialogo">
      <h1 id="rg-dlg-t" class="rg-dialog-title">¿Limpiar todo?</h1>
      <p>Se borran todos los datos del formulario. No se puede deshacer.</p>
      <form method="dialog" class="rg-dialog-actions">
        <button value="limpiar" class="btn-glow rg-danger">Limpiar</button>
        <button value="cancelar" class="btn-ghost" autofocus>Cancelar</button>
      </form>
    </dialog>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import Campos from './Campos.vue';
import EstadoRapido from './EstadoRapido.vue';
import MalinasCalc from './MalinasCalc.vue';
import EscalasAlerta from './EscalasAlerta.vue';
import Recuerda from './Recuerda.vue';
import type { Valores } from '../../data/registro/esquema';
import traslados from '../../data/registro/traslados';
import alertas from '../../data/registro/alertas';
import { CAMPOS_ALERTA_DESTINO, CAMPOS_ALERTA_LUGAR } from '../../data/registro/comunes';
import { CAMPO_SOPORTES, CAMPOS_CLINICA } from '../../data/registro/estado';
import { camposComunesTraslado, emparejar, muestraEstado, recuerdaTraslado, recuerdaVisibles } from '../../utils/registro/campos';
import { campoHoraAlerta, textoAlerta, textoTraslado } from '../../utils/registro/texto';

/*
 * Todo el estado vive solo en memoria (Vue): sin localStorage, URL ni logs.
 * comun  → datos comunes, se conservan al cambiar de tipo o código.
 * esp    → datos propios del tipo o código, se descartan al cambiarlo.
 * estado → datos del paciente, comunes.
 */
type Modo = 'traslado' | 'alerta';
const MODOS: { value: Modo; label: string }[] = [
  { value: 'traslado', label: 'Traslado' },
  { value: 'alerta', label: 'Alerta / código' },
];

const modo = ref<Modo>('traslado');
const tipoId = ref<string | null>(null);
const codigoId = ref<string | null>(null);
const comun = reactive<Valores>({});
const esp = reactive<Valores>({});
const estado = reactive<Valores>({});

// Situación primero, después soportes con su detalle y la medicación (orden de la llamada).
const [CAMPO_DETALLE, CAMPO_SITUACION, CAMPO_MEDICACION] = CAMPOS_CLINICA;
const CAMPOS_SITUACION = [CAMPO_SITUACION, CAMPO_SOPORTES, CAMPO_DETALLE, CAMPO_MEDICACION];

const opciones = computed(() =>
  (modo.value === 'traslado' ? traslados : alertas).map((x) => ({ value: x.id, label: x.label })),
);
const tipo = computed(() => traslados.find((t) => t.id === tipoId.value));
const codigo = computed(() => alertas.find((c) => c.id === codigoId.value));
const seleccionado = computed(() => (modo.value === 'traslado' ? !!tipo.value : !!codigo.value));

const camposComunes = computed(() => camposComunesTraslado(tipo.value));
const camposAlerta = computed(() =>
  codigo.value ? emparejar([...CAMPOS_ALERTA_LUGAR, campoHoraAlerta(codigo.value), ...CAMPOS_ALERTA_DESTINO]) : [],
);
const mostrarEstado = computed(() => modo.value === 'alerta' || muestraEstado(tipo.value, esp));

const recuerda = computed(() => {
  if (modo.value === 'traslado') return tipo.value ? recuerdaTraslado(tipo.value, esp) : [];
  return codigo.value ? recuerdaVisibles(codigo.value.recuerda, esp) : [];
});

const texto = computed(() => {
  if (modo.value === 'traslado' && tipo.value) return textoTraslado(tipo.value, comun, esp, estado);
  if (modo.value === 'alerta' && codigo.value) return textoAlerta(codigo.value, comun, esp, estado);
  return '';
});

const vaciar = (o: Record<string, unknown>) => Object.keys(o).forEach((k) => delete o[k]);

/** Cambiar de tipo o código conserva lo común y descarta lo específico. */
function seleccionar(id: string) {
  const actual = modo.value === 'traslado' ? tipoId : codigoId;
  if (actual.value === id) return;
  vaciar(esp);
  actual.value = id;
}

function cambiarModo(m: Modo) {
  if (m === modo.value) return;
  vaciar(esp);
  modo.value = m;
}

// ── Copiar ───────────────────────────────────────────────────────────
const parrafo = ref<HTMLParagraphElement | null>(null);
const ampliado = ref(false);
const aviso = ref<'' | 'ok' | 'error'>('');
const mensajeAviso = computed(() =>
  aviso.value === 'ok' ? 'Texto copiado' : aviso.value === 'error' ? 'No se pudo copiar: el texto queda seleccionado para copiarlo a mano' : '',
);
let temporizador: ReturnType<typeof setTimeout> | undefined;

function avisar(e: 'ok' | 'error') {
  clearTimeout(temporizador); // clics repetidos: reinicia, sin acumular temporizadores
  aviso.value = e;
  temporizador = setTimeout(() => (aviso.value = ''), e === 'ok' ? 2000 : 5000);
}

async function copiar() {
  if (!texto.value) return;
  try {
    await navigator.clipboard.writeText(texto.value);
    avisar('ok');
  } catch {
    // Sin acceso al portapapeles: se selecciona el texto para copiarlo a mano.
    const sel = window.getSelection();
    if (sel && parrafo.value) {
      const r = document.createRange();
      r.selectNodeContents(parrafo.value);
      sel.removeAllRanges();
      sel.addRange(r);
    }
    avisar('error');
  }
}

// ── Limpiar todo (con confirmación) ──────────────────────────────────
const dlg = ref<HTMLDialogElement | null>(null);
const pedirLimpiar = () => dlg.value?.showModal();

// Cerrar tocando fuera donde no hay `closedby` (Safari): se mira la posición del
// puntero, no el target, porque el propio <dialog> es target de su relleno.
onMounted(() => {
  const d = dlg.value;
  if (!d || 'closedBy' in HTMLDialogElement.prototype) return;
  const fuera = (e: PointerEvent) => {
    const r = d.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  let pulsadoFuera = false;
  d.addEventListener('pointerdown', (e) => { pulsadoFuera = fuera(e); });
  d.addEventListener('pointerup', (e) => { if (pulsadoFuera && fuera(e)) d.close(); });
});

function alCerrarDialogo() {
  const d = dlg.value;
  if (!d) return;
  if (d.returnValue === 'limpiar') limpiar();
  d.returnValue = ''; // Esc o tocar fuera no fijan valor: evita que quede uno antiguo
}

function limpiar() {
  vaciar(comun);
  vaciar(esp);
  vaciar(estado);
  tipoId.value = null;
  codigoId.value = null;
  window.scrollTo({ top: 0 });
}
</script>

<style scoped>
.rg {
  width: 100%;
  max-width: 1480px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}

/* ── Barra superior ── */
.rg-bar { display: flex; align-items: center; gap: 0.6rem; flex-wrap: wrap; }
.rg-title {
  margin: 0;
  font-size: 1.05rem;
  letter-spacing: 0.12em;
  text-align: left;
}
.rg-seg { display: flex; gap: 0.25rem; }
.rg-seg .chip { min-height: 2.25rem; padding: 0.2rem 0.85rem; font-family: var(--font-display); font-weight: 600; letter-spacing: 0.04em; }
.rg-select { width: auto; min-width: 15rem; height: 2.25rem; padding: 0.2rem 0.6rem; font-size: max(1rem, 1em); border-radius: 7px; }
.rg-privacy { margin-left: auto; font-size: 0.72rem; color: rgba(228, 239, 248, 0.45); }

/* ── Tres columnas que caben en pantalla ── */
.rg-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  grid-template-areas: "llamada paciente clinica salida";
  gap: 0.75rem;
  align-items: start;
}
.rg-col:nth-child(1) { grid-area: llamada; }
.rg-col:nth-child(2) { grid-area: paciente; }
.rg-col:nth-child(3) { grid-area: clinica; }
.rg-col:nth-child(4) { grid-area: salida; }
/* Pantallas medianas: situación debajo de paciente */
@media (min-width: 1000px) and (max-width: 1299px) {
  .rg-grid {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr) minmax(0, 0.9fr);
    grid-template-areas: "llamada paciente salida" "llamada clinica salida";
    grid-template-rows: auto 1fr;
  }
}
.rg-col {
  background: var(--color-card-bg);
  border: 1px solid var(--color-card-border);
  border-radius: 10px;
  padding: 0.6rem 0.75rem 0.75rem;
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
  min-width: 0;
}
.rg-h {
  margin: 0;
  padding: 0;
  border: none;
  font-family: var(--font-display);
  font-size: 0.8rem;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: rgba(228, 239, 248, 0.6);
  text-align: left;
}
.rg-h3 { margin: 0; font-size: 0.78rem; letter-spacing: 0.08em; text-transform: uppercase; color: #6ee7b7; text-align: left; }
.rg-esp {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
  border-top: 1px solid rgba(52, 211, 153, 0.3);
  padding-top: 0.5rem;
}
.rg-empty { margin: 0; font-size: 0.85rem; color: rgba(228, 239, 248, 0.45); font-style: italic; }

/* En escritorio, cada columna se desplaza por dentro si hiciera falta; la página no. */
@media (min-width: 1000px) {
  .rg-grid { height: calc(100dvh - var(--nav-height) - 5.5rem); align-items: stretch; }
  .rg-col { overflow-y: auto; overscroll-behavior: contain; }
}

/* ── Resultado ── */
.rg-out { gap: 0.6rem; }
.rg-result { display: flex; flex-direction: column; gap: 0.45rem; }
.rg-result-head { display: flex; align-items: center; justify-content: space-between; }
.rg-expand {
  display: none;
  border: none;
  background: transparent;
  color: rgba(228, 239, 248, 0.6);
  font-family: var(--font-display);
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  cursor: pointer;
  padding: 0.2rem 0;
}
.rg-texto {
  margin: 0;
  font-size: 0.92rem;
  line-height: 1.5;
  color: var(--color-text);
  background: rgba(5, 16, 30, 0.6);
  border: 1px solid rgba(45, 156, 219, 0.3);
  border-radius: 8px;
  padding: 0.55rem 0.65rem;
  min-height: 6rem;
  user-select: text;
}
.rg-texto.is-empty { color: rgba(228, 239, 248, 0.4); font-style: italic; }
.rg-actions { display: flex; gap: 0.4rem; }
.rg-btn {
  flex: 1;
  min-height: 2.5rem;
  border-radius: 8px;
  border: 1px solid rgba(45, 156, 219, 0.3);
  background: rgba(45, 156, 219, 0.06);
  color: rgba(228, 239, 248, 0.8);
  font-family: var(--font-display);
  font-weight: 600;
  font-size: 0.85rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  cursor: pointer;
}
.rg-btn:hover:not(:disabled) { border-color: var(--color-primary); color: #fff; }
.rg-btn:disabled { opacity: 0.45; cursor: default; }
.rg-btn--copy { background: rgba(45, 156, 219, 0.2); border-color: rgba(45, 156, 219, 0.6); color: var(--color-btn-text); }
.rg-btn--copy.done { background: rgba(16, 185, 129, 0.2); border-color: #10b981; color: #6ee7b7; }
.rg-btn--copy.fail { border-color: #f59e0b; }
.rg-status { margin: 0; min-height: 1em; font-size: 0.72rem; color: rgba(228, 239, 248, 0.6); }

/* ── Confirmación ── */
.rg-dialog { max-width: min(92vw, 420px); padding: 1.5rem; }
/* Sin esto, el gesto de scroll sobre el fondo o dentro del diálogo mueve la página de detrás */
.rg-dialog:modal { overscroll-behavior: contain; }
.rg-dialog::backdrop { overflow: hidden; overscroll-behavior: contain; }
.rg-dialog-title { margin: 0 0 0.75rem; font-size: 1.2rem; text-align: left; border: none; padding: 0; }
.rg-dialog p { margin: 0 0 1.25rem; color: rgba(228, 239, 248, 0.8); }
.rg-dialog-actions { display: flex; gap: 0.6rem; justify-content: flex-end; }
.rg-danger { border-color: rgba(239, 68, 68, 0.6); background: rgba(239, 68, 68, 0.14); }
.rg-danger:hover { background: rgba(239, 68, 68, 0.3); border-color: #ef4444; box-shadow: none; }

/* ── Móvil / tablet: una columna; el texto queda fijo abajo ── */
@media (max-width: 999px) {
  .rg-grid { grid-template-columns: 1fr; grid-template-areas: "llamada" "paciente" "clinica" "salida"; }
  .rg-select { flex: 1; min-width: 0; }
  .rg-privacy { display: none; }
  .rg-out {
    position: sticky;
    bottom: calc(var(--bottom-bar, 0px) + env(safe-area-inset-bottom) + 0.4rem);
    z-index: 5;
    background: rgba(10, 26, 46, 0.97);
    backdrop-filter: blur(12px);
  }
  .rg-out :deep(.rc) { display: none; }
  .rg-expand { display: inline-block; }
  .rg-texto { max-height: 4.6em; min-height: 0; overflow-y: auto; font-size: 0.86rem; }
  .rg-result.is-expanded .rg-texto { max-height: 50dvh; }
}
</style>

<style>
/* Botón-chip compartido por todo el registro (un toque por opción). */
.rg .chip {
  min-height: 2rem;
  padding: 0.2rem 0.6rem;
  border-radius: 7px;
  border: 1px solid rgba(45, 156, 219, 0.25);
  background: rgba(5, 16, 30, 0.7);
  color: rgba(228, 239, 248, 0.78);
  font-family: var(--font-family);
  font-size: 0.85rem;
  line-height: 1.15;
  cursor: pointer;
  touch-action: manipulation;
  transition: background 0.12s, border-color 0.12s, color 0.12s;
}
.rg .chip:hover { border-color: rgba(45, 156, 219, 0.55); color: #fff; }
.rg .chip.on {
  background: rgba(45, 156, 219, 0.25);
  border-color: var(--color-primary);
  color: #fff;
  box-shadow: inset 0 0 0 1px var(--color-primary);
}
</style>
