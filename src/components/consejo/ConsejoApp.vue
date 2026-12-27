<template>
  <div class="ca" :class="{ 'ca--ficha': motivo, 'ca--sis': sistema && !motivo }">
    <h1 class="sr">Consejo sanitario telefónico</h1>

    <!-- Modelo -->
    <section class="ca-cuerpo" aria-label="Modelo del cuerpo por sistemas">
      <CuerpoEscena :sistema="sistemaId" :foco="motivo?.foco ?? SIN_FOCO" :camara="camara" @elegir="irSistema" />
      <button v-if="sistemaId" type="button" class="ca-volver" @click="ir('todo')">Ver todo el cuerpo</button>
      <p class="ca-credito">Modelo: <a href="https://www.z-anatomy.com" target="_blank" rel="noopener noreferrer">Z-Anatomy</a> (CC BY-SA 4.0) y Blender Studio</p>
    </section>

    <!-- Panel -->
    <section class="ca-panel" aria-label="Motivos de consulta">
      <div class="ca-bar">
        <div class="ca-buscar">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          <input
            ref="campo"
            v-model="q"
            type="search"
            placeholder="Qué le pasa: vómitos, desmayo, pecho…"
            aria-label="Buscar motivo de consulta"
            autocomplete="off"
            spellcheck="false"
            @keydown.enter.prevent="hallados[activo] && ir(hallados[activo].id)"
            @keydown.down.prevent="activo = Math.min(activo + 1, hallados.length - 1)"
            @keydown.up.prevent="activo = Math.max(activo - 1, 0)"
            @keydown.esc="q = ''"
          />
        </div>
        <div class="ca-sistemas" role="group" aria-label="Sistemas">
          <button
            v-for="s in SISTEMAS"
            :key="s.id"
            type="button"
            :style="{ '--c': s.color }"
            :aria-pressed="sistemaId === s.id"
            @click="irSistema(s.id)"
          >{{ s.corto }}</button>
        </div>
      </div>

      <div ref="cuerpo" class="ca-cont">
        <Transition name="ca" mode="out-in">
          <!-- Búsqueda -->
          <div v-if="q.trim()" key="q">
            <p v-if="!hallados.length" class="ca-vacio">Nada con «{{ q }}». Prueba con el síntoma en una palabra o elige un sistema.</p>
            <ul class="ca-lista">
              <li v-for="(m, i) in hallados" :key="m.id">
                <button type="button" class="ca-item" :class="{ on: i === activo }" :style="{ '--c': colorDe(m) }" @click="ir(m.id)" @pointermove="activo = i">
                  <b>{{ m.label }}</b><span>{{ m.clave }}</span>
                </button>
              </li>
            </ul>
          </div>

          <!-- Ficha -->
          <FichaMotivo v-else-if="motivo" ref="ficha" :key="motivo.id" :motivo="motivo" :color="colorDe(motivo)" />

          <!-- Un sistema -->
          <div v-else-if="sistema" :key="sistema.id" :style="{ '--c': sistema.color }">
            <h2 class="ca-h">{{ sistema.label }}</h2>
            <ul class="ca-lista">
              <li v-for="m in deSistema(sistema.id)" :key="m.id">
                <button type="button" class="ca-item" @click="ir(m.id)"><b>{{ m.label }}</b><span>{{ m.clave }}</span></button>
              </li>
            </ul>
          </div>

          <!-- Todo -->
          <div v-else key="todo" class="ca-todo">
            <h2 class="ca-h">Lo que más entra</h2>
            <div class="ca-frec">
              <button v-for="id in FRECUENTES" :key="id" type="button" :style="{ '--c': colorDe(porId[id]) }" @click="ir(id)">{{ porId[id].label }}</button>
            </div>
            <h2 class="ca-h">Todos los motivos</h2>
            <div class="ca-indice">
              <div v-for="s in SISTEMAS" :key="s.id" :style="{ '--c': s.color }">
                <h3><i aria-hidden="true"></i>{{ s.label }}</h3>
                <button v-for="m in deSistema(s.id)" :key="m.id" type="button" @click="ir(m.id)">{{ m.label }}</button>
              </div>
            </div>
          </div>
        </Transition>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { navigate } from 'astro:transitions/client';
import CuerpoEscena from './CuerpoEscena.vue';
import FichaMotivo from './FichaMotivo.vue';
import { FRECUENTES, MOTIVOS, SISTEMAS, type Motivo, type Pieza, type SistemaId } from '../../data/consejo';

const SIN_FOCO: Pieza[] = [];
const porId = Object.fromEntries(MOTIVOS.map((m) => [m.id, m])) as Record<string, Motivo>;
const deSistema = (id: SistemaId) => MOTIVOS.filter((m) => m.sistema === id);
const colorDe = (m: Motivo) => SISTEMAS.find((s) => s.id === m.sistema)!.color;

// La vista vive en el hash: /consejo#vomitos, /consejo#neuro. Atrás funciona y se puede enlazar.
const hash = ref('');
const motivo = computed(() => porId[hash.value] ?? null);
const sistemaId = computed<SistemaId | null>(() => motivo.value?.sistema ?? SISTEMAS.find((s) => s.id === hash.value)?.id ?? null);
const sistema = computed(() => SISTEMAS.find((s) => s.id === sistemaId.value) ?? null);
const camara = computed(() => motivo.value?.camara ?? null);

const q = ref('');
const activo = ref(0);
const campo = ref<HTMLInputElement | null>(null);
const cuerpo = ref<HTMLElement | null>(null);
const ficha = ref<InstanceType<typeof FichaMotivo> | null>(null);

const leer = () => { hash.value = decodeURIComponent(location.hash.slice(1)); };
function ir(id: string) {
  q.value = '';
  if (hash.value === id) return;
  hash.value = id;
  navigate(`${location.pathname}#${id}`);
}
function irSistema(id: SistemaId) { ir(id); }

watch(hash, async () => {
  await nextTick();
  cuerpo.value?.scrollTo({ top: 0 });
  // En móvil la página entera se desplaza: volver arriba para ver el modelo y las alarmas
  if (matchMedia('(max-width: 999px)').matches) scrollTo({ top: 0, behavior: 'instant' });
  if (motivo.value) setTimeout(() => ficha.value?.enfocar(), 260);
});

const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const indice = MOTIVOS.map((m) => ({
  m,
  nombre: norm(m.label),
  alias: norm(m.buscar),
  resto: norm(m.descartar.map((d) => d[0]).join(' ')),
}));
const hallados = computed(() => {
  const t = norm(q.value.trim()).split(/\s+/).filter(Boolean);
  if (!t.length) return [];
  // Vale el inicio de palabra en el nombre, luego los sinónimos y por último lo que hay que descartar
  const puntos = (x: (typeof indice)[number], w: string) => {
    const r = new RegExp(`(^|[^a-z0-9])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`);
    return r.test(x.nombre) ? 6 : r.test(x.alias) ? 4 : r.test(x.resto) ? 1 : 0;
  };
  return indice
    .map((x) => { const p = t.map((w) => puntos(x, w)); return { m: x.m, p: p.includes(0) ? 0 : p.reduce((a, b) => a + b, 0) }; })
    .filter((x) => x.p > 0)
    .sort((a, b) => b.p - a.p)
    .slice(0, 12)
    .map((x) => x.m);
});
watch(q, () => (activo.value = 0));

onMounted(() => {
  leer();
  addEventListener('hashchange', leer);
  addEventListener('popstate', leer);
  if (!hash.value && matchMedia('(min-width: 1000px) and (pointer: fine)').matches) campo.value?.focus();
});
onBeforeUnmount(() => {
  removeEventListener('hashchange', leer);
  removeEventListener('popstate', leer);
});
</script>

<style scoped>
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
.ca {
  width: 100%;
  max-width: 1720px;
  margin: 0 auto;
  display: grid;
  grid-template-columns: minmax(380px, 1fr) minmax(0, 1.25fr);
  gap: 1.25rem;
  height: calc(100dvh - var(--nav-height) - 1.5rem);
  transition: grid-template-columns 0.7s cubic-bezier(0.22, 1, 0.36, 1);
}
.ca--ficha { grid-template-columns: minmax(230px, 0.26fr) minmax(0, 1fr); }

/* ── Modelo ── */
.ca-cuerpo { position: relative; min-width: 0; min-height: 0; }
.ca-volver {
  position: absolute; left: 0; top: 0; min-height: 40px; padding: 0 0.85rem;
  border: 1px solid var(--color-card-border); border-radius: 9px; background: rgba(5, 16, 30, 0.82);
  color: var(--color-text); font-family: var(--font-display); font-size: 0.95rem; font-weight: 600; cursor: pointer;
}
.ca-volver:hover { border-color: var(--color-primary); }
.ca-credito { position: absolute; left: 0; bottom: 0; margin: 0; font-size: 0.7rem; color: rgba(228, 239, 248, 0.5); pointer-events: none; }
.ca-credito a { pointer-events: auto; color: inherit; text-decoration: underline; }

/* ── Panel ── */
.ca-panel { display: flex; flex-direction: column; gap: 0.7rem; min-width: 0; min-height: 0; }
.ca-bar { display: flex; flex-direction: column; gap: 0.5rem; }
.ca-buscar { position: relative; }
.ca-buscar svg { position: absolute; left: 0.9rem; top: 50%; transform: translateY(-50%); color: var(--color-subtitle); pointer-events: none; }
.ca-buscar input { padding-left: 2.6rem; font-size: 1.05rem; }
.ca-sistemas { display: flex; gap: 0.3rem; overflow-x: auto; scrollbar-width: none; }
.ca-sistemas button {
  flex: 1 0 auto; min-height: 38px; padding: 0 0.7rem; cursor: pointer; white-space: nowrap;
  border: 1px solid transparent; border-radius: 8px; background: rgba(45, 156, 219, 0.07);
  color: rgba(228, 239, 248, 0.85); font-family: var(--font-display); font-size: 0.95rem; font-weight: 600;
  transition: background 0.18s ease, color 0.18s ease;
}
.ca-sistemas button:hover { border-color: color-mix(in srgb, var(--c) 60%, transparent); }
.ca-sistemas button[aria-pressed='true'] { background: var(--c); color: #04101d; }
.ca-cont { flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding-right: 0.4rem; }
.ca-h { margin: 0 0 0.5rem; font-size: 1.25rem; font-weight: 700; }
.ca-vacio { font-size: 0.95rem; color: rgba(228, 239, 248, 0.75); }

.ca-lista { margin: 0; padding: 0; }
.ca-lista li { margin: 0; padding: 0; }
.ca-lista li::before { content: none; }
.ca-item {
  width: 100%; display: grid; grid-template-columns: 13.5rem 1fr; gap: 0.15rem 1rem; align-items: baseline;
  padding: 0.7rem 0.75rem; cursor: pointer; text-align: left;
  border: 0; border-bottom: 1px solid rgba(228, 239, 248, 0.09); background: transparent; color: var(--color-text);
  font-family: var(--font-family); transition: background 0.15s ease;
}
.ca-item b { font-family: var(--font-display); font-size: 1.12rem; font-weight: 600; color: var(--c); }
.ca-item span { font-size: 0.9rem; line-height: 1.4; color: rgba(228, 239, 248, 0.8); }
.ca-item:hover, .ca-item.on { background: color-mix(in srgb, var(--c) 13%, transparent); }

.ca-frec { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 0.45rem; margin-bottom: 1.4rem; }
.ca-frec button {
  min-height: 52px; padding: 0.3rem 0.85rem; cursor: pointer; text-align: left;
  border: 1px solid color-mix(in srgb, var(--c) 38%, transparent); border-radius: 10px;
  background: color-mix(in srgb, var(--c) 9%, var(--color-card-bg)); color: var(--color-text);
  font-family: var(--font-display); font-size: 1.08rem; font-weight: 600; line-height: 1.15;
  transition: background 0.15s ease, border-color 0.15s ease;
}
.ca-frec button:hover { background: color-mix(in srgb, var(--c) 24%, var(--color-card-bg)); border-color: var(--c); }
.ca-indice { columns: 3 13rem; column-gap: 1.5rem; }
.ca-indice > div { break-inside: avoid; margin-bottom: 1rem; }
.ca-indice h3 { display: flex; align-items: center; gap: 0.45rem; margin: 0 0 0.15rem; font-size: 0.98rem; font-weight: 600; color: var(--color-text); line-height: 1.2; }
.ca-indice i { width: 8px; height: 8px; border-radius: 50%; background: var(--c); flex-shrink: 0; }
.ca-indice button {
  display: block; width: 100%; min-height: 32px; padding: 0.15rem 0 0.15rem 0.95rem; cursor: pointer; text-align: left;
  border: 0; background: none; color: rgba(228, 239, 248, 0.8); font-family: var(--font-family); font-size: 0.92rem; line-height: 1.25;
}
.ca-indice button:hover { color: var(--c); }

.ca-enter-active { transition: opacity 0.28s ease, transform 0.42s cubic-bezier(0.22, 1, 0.36, 1); }
.ca-leave-active { transition: opacity 0.1s ease; }
.ca-enter-from { opacity: 0; transform: translateX(22px); }
.ca-leave-to { opacity: 0; }

/* ── Tableta y móvil: modelo arriba, la página se desplaza ── */
@media (max-width: 999px) {
  .ca { display: flex; flex-direction: column; height: auto; gap: 0.75rem; }
  .ca-panel { display: contents; }
  .ca-bar { order: 0; }
  .ca-cuerpo { order: 1; height: min(56dvh, 520px); transition: height 0.6s cubic-bezier(0.22, 1, 0.36, 1); }
  .ca--sis .ca-cuerpo { height: 36dvh; }
  .ca--ficha .ca-cuerpo { height: 22dvh; }
  .ca-cont { order: 2; overflow: visible; padding: 0; }
  .ca-credito { font-size: 0.62rem; }
  .ca--ficha .ca-credito { display: none; }
  .ca-item { grid-template-columns: 1fr; }
  .ca-indice button { min-height: 42px; font-size: 1rem; }
}
</style>
