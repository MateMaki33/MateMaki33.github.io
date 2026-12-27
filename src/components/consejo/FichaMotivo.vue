<template>
  <article class="fm">
    <header class="fm-head">
      <h2 ref="titulo" class="fm-title" tabindex="-1">{{ motivo.label }}</h2>
      <nav v-if="enlaces" class="fm-links" aria-label="Relacionado">
        <a v-for="e in enlaces" :key="e.href" :href="e.href">{{ e.label }}</a>
      </nav>
      <p class="fm-clave">{{ motivo.clave }}</p>
    </header>

    <div class="fm-alarmas">
      <section class="fm-rojo">
        <h3>Signos de alarma</h3>
        <ul><li v-for="t in motivo.rojo" :key="t">{{ t }}</li></ul>
      </section>
      <section class="fm-amarillo">
        <h3>Precaución</h3>
        <ul><li v-for="t in motivo.amarillo" :key="t">{{ t }}</li></ul>
      </section>
    </div>

    <div class="fm-resto">
      <section class="fm-consejo">
        <h3>Consejos</h3>
        <ul><li v-for="t in motivo.consejo" :key="t">{{ t }}</li></ul>
      </section>
      <div>
        <section>
          <h3>Evitar</h3>
          <ul><li v-for="t in motivo.evitar" :key="t">{{ t }}</li></ul>
        </section>
        <section>
          <h3>Volver a llamar si</h3>
          <ul><li v-for="t in motivo.rellamar" :key="t">{{ t }}</li></ul>
        </section>
      </div>
      <section>
        <h3>Qué descartar</h3>
        <dl>
          <div v-for="[que, pista] in motivo.descartar" :key="que"><dt>{{ que }}</dt><dd>{{ pista }}</dd></div>
        </dl>
      </section>
      <div>
        <section>
          <h3>Preguntas útiles</h3>
          <ul><li v-for="t in motivo.preguntas" :key="t">{{ t }}</li></ul>
        </section>
        <section>
          <h3>Más riesgo si</h3>
          <p>{{ motivo.riesgo.join(' · ') }}</p>
        </section>
      </div>
    </div>

    <footer class="fm-fuentes">
      <span>Fuentes:</span>
      <a v-for="f in motivo.fuentes" :key="f" :href="FUENTES[f].url" target="_blank" rel="noopener noreferrer">{{ FUENTES[f].titulo }}</a>
      <p>Material de consulta. El reparto en rojo y amarillo es orientativo; la decisión es tuya, según tu criterio y el protocolo del servicio.</p>
    </footer>
  </article>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { ENLACES } from '../../data/consejo/enlaces';
import { FUENTES } from '../../data/consejo/fuentes';
import type { Motivo } from '../../data/consejo/tipos';

const props = defineProps<{ motivo: Motivo }>();
const enlaces = computed(() => ENLACES[props.motivo.id]);

const titulo = ref<HTMLElement | null>(null);
defineExpose({ enfocar: () => titulo.value?.focus({ preventScroll: true }) });
</script>

<style scoped>
.fm { container: ficha / inline-size; display: flex; flex-direction: column; gap: 0.9rem; }
.fm ul { list-style: none; margin: 0; padding: 0; }
.fm li { position: relative; margin: 0; padding: 0.14rem 0 0.14rem 0.95rem; font-size: 0.94rem; line-height: 1.35; }
.fm li::before { content: ''; position: absolute; left: 0; top: 0.68em; width: 5px; height: 5px; border-radius: 50%; background: var(--h); }
.fm h3 { margin: 0 0 0.25rem; font-size: 1.05rem; font-weight: 700; letter-spacing: 0.02em; color: var(--h); }
.fm section { --h: var(--color-subtitle); min-width: 0; }

.fm-head { display: flex; flex-wrap: wrap; align-items: center; gap: 0.4rem 1rem; }
.fm-title { margin: 0; font-size: 1.7rem; font-weight: 700; line-height: 1.05; outline: none; }
.fm-links { display: flex; flex-wrap: wrap; gap: 0.4rem; margin-left: auto; }
.fm-links a {
  display: inline-flex; align-items: center; min-height: 34px; padding: 0 0.7rem;
  border: 1px solid var(--color-card-border); border-radius: 7px; font-size: 0.84rem; font-weight: 500;
}
.fm-links a:hover { border-color: var(--color-primary); }
.fm-clave { flex-basis: 100%; margin: 0; font-size: 1.05rem; line-height: 1.4; color: #fff; }

/* ── Lo primero que se ve ── */
.fm-alarmas { display: grid; gap: 0.75rem; }
.fm-alarmas section { padding: 0.75rem 1rem 0.85rem; border-radius: 12px; color: #fff; }
.fm-alarmas h3 { font-size: 1.3rem; }
.fm-alarmas li { font-size: 1.02rem; font-weight: 500; }
.fm .fm-rojo { --h: #fecaca; background: #8f1d1d; }
.fm .fm-amarillo { --h: #422006; background: #facc15; color: #1c1303; }

.fm-resto { display: grid; gap: 0.9rem 1.5rem; }
.fm-resto > div { display: flex; flex-direction: column; gap: 0.9rem; min-width: 0; }
.fm-resto p { margin: 0; font-size: 0.94rem; line-height: 1.45; }
.fm .fm-consejo { --h: #6ee7b7; }
.fm dl { margin: 0; }
.fm dl div { padding: 0.18rem 0; line-height: 1.3; }
.fm dt { font-size: 0.94rem; font-weight: 600; }
.fm dd { margin: 0; font-size: 0.86rem; color: rgba(228, 239, 248, 0.75); }

.fm-fuentes { display: flex; flex-wrap: wrap; gap: 0.2rem 0.9rem; padding-top: 0.6rem; border-top: 1px solid rgba(228, 239, 248, 0.1); font-size: 0.78rem; color: rgba(228, 239, 248, 0.65); }
.fm-fuentes p { flex-basis: 100%; margin: 0.1rem 0 0; font-size: 0.78rem; }

@container ficha (inline-size > 620px) {
  .fm-alarmas, .fm-resto { grid-template-columns: 1fr 1fr; }
}
@container ficha (inline-size > 1050px) {
  .fm-resto { grid-template-columns: repeat(4, 1fr); }
}
</style>
