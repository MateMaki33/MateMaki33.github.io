<template>
  <div class="ce" :class="{ 'ce--sis': sistema }" @contextmenu.prevent>
    <canvas ref="canvas" class="ce-canvas" aria-hidden="true"></canvas>

    <!-- Etiquetas de la vista general, con línea al órgano -->
    <div v-if="!sistema" class="ce-tags" :class="{ 'ce-tags--on': listo || fallo }">
      <svg class="ce-lineas" aria-hidden="true">
        <g v-for="s in SISTEMAS" :key="s.id" :style="{ color: s.color, opacity: sobre && sobre !== s.id ? 0.2 : 1 }">
          <polyline :ref="(el) => (lineas[s.id] = el as SVGPolylineElement)" fill="none" stroke="currentColor" stroke-width="1" opacity="0.6" />
          <circle :ref="(el) => (puntos[s.id] = el as SVGCircleElement)" r="3" fill="currentColor" />
        </g>
      </svg>
      <div v-for="lado in (['izq', 'der'] as const)" :key="lado" class="ce-col" :class="`ce-col--${lado}`">
        <button
          v-for="s in columna(lado)"
          :key="s.id"
          :ref="(el) => (botones[s.id] = el as HTMLButtonElement)"
          type="button"
          class="ce-tag"
          :class="{ on: sobre === s.id }"
          :style="{ '--c': s.color }"
          @click="emit('elegir', s.id)"
          @pointerenter="marcar(s.id)"
          @pointerleave="marcar(null)"
          @focus="marcar(s.id)"
          @blur="marcar(null)"
        >{{ s.corto }}</button>
      </div>
    </div>

    <p v-if="!listo && !fallo" class="ce-carga" role="status">
      <span class="ce-barra"><i :style="{ transform: `scaleX(${progreso})` }"></i></span>
      Cargando modelo
    </p>
    <p v-if="fallo" class="ce-carga">Este dispositivo no puede mostrar el modelo 3D. Usa los botones o el buscador.</p>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue';
import { SISTEMAS } from '../../data/consejo/sistemas';
import type { Camara, Pieza, SistemaId } from '../../data/consejo/tipos';
import type { Escena } from '../../utils/consejo/escena';

const props = defineProps<{ sistema: SistemaId | null; foco: Pieza[]; camara: Camara | null }>();
const emit = defineEmits<{ (e: 'elegir', id: SistemaId): void }>();

const canvas = ref<HTMLCanvasElement | null>(null);
const listo = ref(false);
const fallo = ref(false);
const progreso = ref(0);
const sobre = ref<SistemaId | null>(null);
const escena = shallowRef<Escena | null>(null);
const lineas: Record<string, SVGPolylineElement | null> = {};
const puntos: Record<string, SVGCircleElement | null> = {};
const botones: Record<string, HTMLButtonElement | null> = {};
let desmontado = false;

// De arriba abajo según la altura del órgano, para que las líneas no se crucen
const columna = (lado: 'izq' | 'der') => SISTEMAS.filter((x) => x.lado === lado).sort((a, b) => b.ancla[1] - a.ancla[1]);

function marcar(id: SistemaId | null) {
  sobre.value = id;
  escena.value?.resaltar(id);
}

function anclas(p: Record<string, { x: number; y: number }>) {
  for (const s of SISTEMAS) {
    const b = botones[s.id];
    const a = p[s.id];
    if (!b || !a) continue;
    // offsetLeft es relativo a la columna, que está posicionada
    const col = b.offsetParent as HTMLElement;
    const y = col.offsetTop + b.offsetTop + b.offsetHeight / 2;
    const x = col.offsetLeft + b.offsetLeft + (s.lado === 'izq' ? b.offsetWidth : 0);
    const codo = s.lado === 'izq' ? x + 14 : x - 14;
    lineas[s.id]?.setAttribute('points', `${x},${y} ${codo},${y} ${a.x.toFixed(1)},${a.y.toFixed(1)}`);
    puntos[s.id]?.setAttribute('cx', a.x.toFixed(1));
    puntos[s.id]?.setAttribute('cy', a.y.toFixed(1));
  }
}

const verAhora = () => escena.value?.ver({ sistema: props.sistema, foco: props.foco, camara: props.camara });
watch(() => [props.sistema, props.foco, props.camara], () => { sobre.value = null; verAhora(); });

onMounted(async () => {
  try {
    const { crearEscena } = await import('../../utils/consejo/escena');
    if (desmontado || !canvas.value) return;
    const e = await crearEscena({
      canvas: canvas.value,
      url: '/modelos/cuerpo.glb',
      sistemas: SISTEMAS,
      reducido: matchMedia('(prefers-reduced-motion: reduce)').matches,
      onProgreso: (v) => (progreso.value = v),
      onHover: (id) => (sobre.value = id),
      onElegir: (id) => emit('elegir', id),
      onAnclas: anclas,
    });
    if (desmontado) return e.destruir();
    escena.value = e;
    listo.value = true;
    verAhora();
  } catch (err) {
    console.warn('Modelo 3D no disponible', err);
    fallo.value = true;
  }
});
onBeforeUnmount(() => {
  desmontado = true;
  escena.value?.destruir();
});
</script>

<style scoped>
.ce { position: relative; width: 100%; height: 100%; min-height: 0; overflow: hidden; }
.ce-canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; touch-action: pan-y; cursor: grab; }
.ce--sis .ce-canvas:active { cursor: grabbing; }

.ce-tags { position: absolute; inset: 0; pointer-events: none; opacity: 0; transition: opacity 0.5s ease 0.5s; }
.ce-tags--on { opacity: 1; }
.ce-lineas { position: absolute; inset: 0; width: 100%; height: 100%; }
.ce-lineas g { transition: opacity 0.2s ease; }
.ce-col {
  position: absolute;
  top: 6%;
  bottom: 8%;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
.ce-col--izq { left: 0; align-items: flex-start; }
.ce-col--der { right: 0; align-items: flex-end; }
.ce-tag {
  pointer-events: auto;
  min-height: 44px;
  padding: 0 0.85rem;
  border: 1px solid color-mix(in srgb, var(--c) 45%, transparent);
  border-radius: 9px;
  background: rgba(5, 16, 30, 0.82);
  color: var(--color-text);
  font-family: var(--font-display);
  font-size: 1rem;
  font-weight: 600;
  letter-spacing: 0.03em;
  cursor: pointer;
  transition: background 0.18s ease, border-color 0.18s ease;
}
.ce-tag:hover, .ce-tag.on { background: color-mix(in srgb, var(--c) 24%, #05101e); border-color: var(--c); }

.ce-carga {
  position: absolute;
  left: 50%;
  bottom: 12%;
  transform: translateX(-50%);
  width: 14rem;
  margin: 0;
  text-align: center;
  font-size: 0.82rem;
  color: rgba(228, 239, 248, 0.7);
}
.ce-barra { display: block; height: 2px; margin-bottom: 0.5rem; background: rgba(45, 156, 219, 0.2); }
.ce-barra i { display: block; height: 100%; background: var(--color-subtitle); transform-origin: left; transition: transform 0.2s ease; }

@media (max-width: 560px) {
  .ce-tag { font-size: 0.88rem; padding: 0 0.6rem; min-height: 40px; }
}
</style>
