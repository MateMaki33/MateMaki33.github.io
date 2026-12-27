<template>
  <article class="fm" :style="{ '--c': color }">
    <!-- Cabecera + veredicto: siempre a la vista -->
    <header class="fm-head">
      <div class="fm-top">
        <h2 ref="titulo" class="fm-title" tabindex="-1">{{ motivo.label }}</h2>
        <nav v-if="motivo.enlaces?.length" class="fm-links" aria-label="Relacionado">
          <a v-for="e in motivo.enlaces" :key="e.href" :href="e.href">{{ e.label }}</a>
        </nav>
      </div>
      <p class="fm-clave">{{ motivo.clave }}</p>
      <div class="fm-veredicto" :class="`v-${veredicto.tono}`" role="status">
        <strong>{{ veredicto.titulo }}</strong>
        <span>{{ veredicto.detalle }}</span>
        <button v-if="marcadas" type="button" class="fm-mini" @click="limpiar">Reiniciar</button>
      </div>
    </header>

    <div class="fm-grid">
      <!-- 1 · Alarmas -->
      <div class="fm-col">
        <section v-for="b in bloques" :key="b.id" class="fm-alarmas" :class="`n-${b.id}`" :aria-labelledby="`fm-${b.id}`">
          <div class="fm-h">
            <h3 :id="`fm-${b.id}`">{{ b.titulo }}</h3>
            <button v-if="pendientesDe(b.id)" type="button" class="fm-mini" @click="negarResto(b.id)">Resto ausente</button>
          </div>
          <ul class="fm-lista">
            <li v-for="(t, i) in b.items" :key="t" :class="{ si: resp[clave(b.id, i)] === 'si', no: resp[clave(b.id, i)] === 'no' }">
              <span :id="`fm-${b.id}-${i}`" class="fm-txt">{{ t }}</span>
              <span class="fm-sn" role="group" :aria-labelledby="`fm-${b.id}-${i}`">
                <button type="button" class="b-si" :aria-pressed="resp[clave(b.id, i)] === 'si'" @click="marca(b.id, i, 'si')">Presente</button>
                <button type="button" class="b-no" :aria-pressed="resp[clave(b.id, i)] === 'no'" @click="marca(b.id, i, 'no')">Ausente</button>
              </span>
            </li>
          </ul>
        </section>
      </div>

      <!-- 2 · Pensar -->
      <div class="fm-col">
        <section>
          <div class="fm-h"><h3>Qué descartar</h3></div>
          <dl class="fm-desc">
            <div v-for="[q, p] in motivo.descartar" :key="q"><dt>{{ q }}</dt><dd>{{ p }}</dd></div>
          </dl>
        </section>
        <section>
          <div class="fm-h"><h3>Pregunta</h3></div>
          <ol class="fm-preg"><li v-for="p in motivo.preguntas" :key="p">{{ p }}</li></ol>
        </section>
        <section>
          <div class="fm-h"><h3>Baja el umbral si</h3></div>
          <div class="fm-chips">
            <button v-for="r in motivo.riesgo" :key="r" type="button" :aria-pressed="riesgo.has(r)" @click="alternaRiesgo(r)">{{ r }}</button>
          </div>
        </section>
      </div>

      <!-- 3 · Decir -->
      <div class="fm-col fm-col--consejo">
        <section>
          <div class="fm-h"><h3>Consejo</h3></div>
          <ul class="fm-cons"><li v-for="c in motivo.consejo" :key="c">{{ c }}</li></ul>
        </section>
        <section class="fm-evitar">
          <div class="fm-h"><h3>Evitar</h3></div>
          <ul class="fm-cons"><li v-for="c in motivo.evitar" :key="c">{{ c }}</li></ul>
        </section>
        <section class="fm-rell">
          <div class="fm-h"><h3>Volver a llamar si</h3></div>
          <ul class="fm-cons"><li v-for="c in motivo.rellamar" :key="c">{{ c }}</li></ul>
        </section>
        <button type="button" class="fm-copiar" @click="copiar">{{ copiado || 'Copiar resumen para la ficha' }}</button>
      </div>
    </div>

    <footer class="fm-fuentes">
      <span>Fuentes:</span>
      <a v-for="f in motivo.fuentes" :key="f" :href="FUENTES[f].url" target="_blank" rel="noopener noreferrer">{{ FUENTES[f].titulo }}</a>
      <p>Los umbrales y consejos parten de estas fuentes; el diagnóstico diferencial y el reparto por nivel son orientativos. Prevalecen tu criterio y el protocolo del servicio.</p>
    </footer>
  </article>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { FUENTES } from '../../data/consejo/fuentes';
import type { Motivo } from '../../data/consejo/tipos';
import { evaluar, resumen, type Nivel, type Respuesta } from '../../utils/consejo/valorar';

const props = defineProps<{ motivo: Motivo; color: string }>();

const bloques = computed(() => [
  { id: 'emergencia' as const, titulo: 'Emergencia: enviar recurso', items: props.motivo.emergencia },
  { id: 'presencial' as const, titulo: 'Que le vean hoy', items: props.motivo.presencial },
]);

// Nada se guarda: al cambiar de motivo o cerrar, se pierde.
const resp = reactive<Record<string, Respuesta>>({});
const riesgo = reactive(new Set<string>());
const titulo = ref<HTMLElement | null>(null);
const clave = (n: Nivel, i: number) => `${n}-${i}`;
const marcadas = computed(() => Object.keys(resp).length + riesgo.size);

function marca(n: Nivel, i: number, v: Respuesta) {
  const k = clave(n, i);
  if (resp[k] === v) delete resp[k];
  else resp[k] = v;
}
const itemsDe = (n: Nivel) => props.motivo[n];
const pendientesDe = (n: Nivel) => itemsDe(n).filter((_, i) => !resp[clave(n, i)]).length;
function negarResto(n: Nivel) {
  itemsDe(n).forEach((_, i) => { if (!resp[clave(n, i)]) resp[clave(n, i)] = 'no'; });
}
function alternaRiesgo(r: string) { riesgo.has(r) ? riesgo.delete(r) : riesgo.add(r); }
function limpiar() {
  for (const k of Object.keys(resp)) delete resp[k];
  riesgo.clear();
}

const veredicto = computed(() => evaluar(props.motivo, resp, [...riesgo]));

const copiado = ref('');
async function copiar() {
  try {
    await navigator.clipboard.writeText(resumen(props.motivo, resp, [...riesgo]));
    copiado.value = 'Copiado';
  } catch {
    copiado.value = 'No se pudo copiar';
  }
  setTimeout(() => (copiado.value = ''), 1800);
}

defineExpose({ enfocar: () => titulo.value?.focus({ preventScroll: true }) });
</script>

<style scoped>
.fm { display: flex; flex-direction: column; gap: 0.7rem; min-height: 0; }
.fm ul, .fm ol { list-style: none; margin: 0; padding: 0; }
.fm li { margin: 0; padding: 0; line-height: 1.35; }
.fm li::before { content: none; }

/* ── Cabecera ── */
.fm-head { display: flex; flex-direction: column; gap: 0.4rem; }
.fm-top { display: flex; align-items: center; gap: 0.5rem 1rem; flex-wrap: wrap; }
.fm-title { margin: 0; font-size: 1.7rem; font-weight: 700; line-height: 1.05; letter-spacing: 0.01em; outline: none; }
.fm-links { display: flex; gap: 0.4rem; flex-wrap: wrap; margin-left: auto; }
.fm-links a {
  display: inline-flex; align-items: center; min-height: 34px; padding: 0 0.7rem;
  border: 1px solid var(--color-card-border); border-radius: 7px;
  font-size: 0.84rem; font-weight: 500;
}
.fm-links a:hover { border-color: var(--color-primary); }
.fm-clave { margin: 0; font-size: 1.02rem; line-height: 1.4; color: #fff; max-width: 78ch; }

.fm-veredicto {
  display: flex; align-items: center; flex-wrap: wrap; gap: 0.1rem 0.8rem;
  min-height: 46px; padding: 0.4rem 0.9rem; border-radius: 9px;
  background: rgba(45, 156, 219, 0.1); color: var(--color-text);
  transition: background 0.25s ease;
}
.fm-veredicto strong { color: inherit; font-family: var(--font-display); font-size: 1.12rem; font-weight: 700; letter-spacing: 0.02em; }
.fm-veredicto span { font-size: 0.9rem; opacity: 0.9; }
.fm-veredicto .fm-mini { margin-left: auto; }
.v-rojo { background: #b91c1c; color: #fff; }
.v-ambar { background: #b45309; color: #fff; }
.v-verde { background: #047857; color: #fff; }
.v-rojo .fm-mini, .v-ambar .fm-mini, .v-verde .fm-mini { color: #fff; border-color: rgba(255, 255, 255, 0.5); }

/* ── Tres columnas ── */
.fm-grid { display: grid; grid-template-columns: 1.25fr 1fr 1fr; gap: 0 1.25rem; align-items: start; }
.fm-col { display: flex; flex-direction: column; gap: 0.85rem; min-width: 0; }
.fm-h { display: flex; align-items: center; justify-content: space-between; min-height: 30px; margin-bottom: 0.2rem; }
.fm-h h3 { margin: 0; font-size: 1.02rem; font-weight: 700; letter-spacing: 0.02em; color: var(--h, var(--color-subtitle)); }
.fm-mini {
  min-height: 30px; padding: 0 0.6rem; border-radius: 6px; cursor: pointer;
  border: 1px solid rgba(228, 239, 248, 0.28); background: transparent; color: rgba(228, 239, 248, 0.85);
  font-family: var(--font-family); font-size: 0.8rem;
}
.fm-mini:hover { background: rgba(228, 239, 248, 0.1); }

/* ── Alarmas ── */
.n-emergencia { --h: #fca5a5; --k: #ef4444; }
.n-presencial { --h: #fcd34d; --k: #f59e0b; }
.fm-lista li {
  display: flex; align-items: center; gap: 0.6rem;
  padding: 0.22rem 0; border-bottom: 1px solid rgba(228, 239, 248, 0.08);
  font-size: 0.93rem;
}
.fm-txt { flex: 1; transition: opacity 0.2s ease; }
.fm-lista li.no .fm-txt { opacity: 0.5; }
.fm-lista li.si .fm-txt { color: var(--h); font-weight: 600; }
.fm-sn { display: flex; flex-shrink: 0; gap: 3px; }
.fm-sn button {
  width: 66px; height: 32px; padding: 0; border-radius: 6px; cursor: pointer;
  border: 1px solid rgba(228, 239, 248, 0.2); background: rgba(228, 239, 248, 0.04);
  color: rgba(228, 239, 248, 0.85); font-family: var(--font-family); font-size: 0.8rem; font-weight: 500;
}
.fm-sn button:hover { border-color: rgba(228, 239, 248, 0.5); }
.fm-sn .b-si[aria-pressed='true'] { background: var(--k); border-color: var(--k); color: #1a0505; font-weight: 700; }
.fm-sn .b-no[aria-pressed='true'] { background: rgba(228, 239, 248, 0.22); color: #fff; }

/* ── Descartar / preguntar ── */
.fm-desc { margin: 0; }
.fm-desc div { padding: 0.24rem 0; border-bottom: 1px solid rgba(228, 239, 248, 0.08); line-height: 1.3; }
.fm-desc dt { font-size: 0.93rem; font-weight: 600; }
.fm-desc dd { margin: 0; font-size: 0.85rem; color: rgba(228, 239, 248, 0.72); }
.fm-preg { counter-reset: p; }
.fm-preg li { counter-increment: p; display: flex; gap: 0.5rem; padding: 0.16rem 0; font-size: 0.92rem; }
.fm-preg li::before { content: counter(p); position: static; min-width: 0.9rem; font-size: 0.85rem; font-weight: 500; font-family: var(--font-mono); color: var(--color-subtitle); }
.fm-chips { display: flex; flex-wrap: wrap; gap: 0.35rem; }
.fm-chips button {
  min-height: 32px; padding: 0.2rem 0.65rem; border-radius: 7px; cursor: pointer; text-align: left;
  border: 1px solid rgba(228, 239, 248, 0.2); background: transparent; color: rgba(228, 239, 248, 0.88);
  font-family: var(--font-family); font-size: 0.84rem; line-height: 1.2;
}
.fm-chips button:hover { border-color: rgba(228, 239, 248, 0.5); }
.fm-chips button[aria-pressed='true'] { background: #fbbf24; border-color: #fbbf24; color: #1c1303; font-weight: 600; }

/* ── Consejo ── */
.fm-col--consejo { --h: #6ee7b7; }
.fm-cons li { position: relative; padding: 0.16rem 0 0.16rem 1rem; font-size: 0.93rem; }
.fm-cons li::before { content: ''; position: absolute; left: 0.1rem; top: 0.66em; width: 5px; height: 5px; border-radius: 50%; background: var(--h); }
.fm-evitar { --h: #cbd5e1; }
.fm-rell { --h: #fcd34d; }
.fm-copiar {
  min-height: 44px; border-radius: 9px; cursor: pointer;
  border: 1px solid rgba(16, 185, 129, 0.6); background: rgba(16, 185, 129, 0.14); color: #d1fae5;
  font-family: var(--font-display); font-size: 1rem; font-weight: 600; letter-spacing: 0.02em;
}
.fm-copiar:hover { background: rgba(16, 185, 129, 0.28); }

.fm-fuentes { display: flex; flex-wrap: wrap; gap: 0.2rem 0.9rem; padding-top: 0.6rem; border-top: 1px solid rgba(228, 239, 248, 0.1); font-size: 0.78rem; color: rgba(228, 239, 248, 0.65); }
.fm-fuentes p { flex-basis: 100%; margin: 0.1rem 0 0; font-size: 0.78rem; }

@media (max-width: 1279px) {
  .fm-grid { grid-template-columns: 1fr 1fr; gap: 0.85rem 1.25rem; }
  .fm-col--consejo { grid-column: 1 / -1; display: grid; grid-template-columns: 1fr 1fr; gap: 0.85rem 1.25rem; }
  .fm-col--consejo section:first-child { grid-row: span 2; }
  .fm-copiar { grid-column: 1 / -1; }
}
@media (max-width: 720px) {
  .fm-grid, .fm-col--consejo { grid-template-columns: 1fr; }
  .fm-col--consejo section:first-child { grid-row: auto; }
  .fm-title { font-size: 1.5rem; }
  .fm-links { margin-left: 0; }
  .fm-veredicto { position: sticky; top: calc(var(--nav-height) + env(safe-area-inset-top) + 0.4rem); z-index: 5; }
  .fm-veredicto:not(.v-rojo, .v-ambar, .v-verde) { background: #0d2b45; }
  .fm-sn button { width: 70px; height: 42px; font-size: 0.85rem; }
  .fm-lista li { font-size: 0.98rem; }
  .fm-chips button { min-height: 40px; }
  .fm-mini { min-height: 38px; }
}
/* La cabecera no debe encerrar al veredicto fijo en móvil */
@media (max-width: 720px) { .fm-head { display: contents; } }
</style>
