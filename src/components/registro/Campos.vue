<template>
  <div class="cp">
    <template v-for="c in lista" :key="c.key">
      <!-- Marcas: las seguidas van juntas en una fila de botones; sin marcar no escriben nada -->
      <div v-if="c.tipo === 'marca' && grupos.has(c.key)" class="cp-f cp-full cp-chips cp-marcas">
        <button
          v-for="m in grupos.get(c.key)"
          :key="m.key"
          type="button"
          class="chip"
          :class="{ on: valores[m.key] === true }"
          :aria-pressed="valores[m.key] === true"
          @click="alternar(m.key, true)"
        >{{ m.label }}</button>
      </div>
      <template v-else-if="c.tipo === 'marca'" />

      <!-- Opciones de un toque (tocar de nuevo desmarca) -->
      <div v-else-if="c.tipo === 'opciones'" class="cp-f" :class="{ 'cp-full': c.full }">
        <span class="cp-l" :id="id(c)">{{ c.label }}</span>
        <div class="cp-chips" role="radiogroup" :aria-labelledby="id(c)">
          <button
            v-for="o in c.opciones"
            :key="o.value"
            type="button"
            role="radio"
            class="chip"
            :class="{ on: valores[c.key] === o.value }"
            :aria-checked="valores[c.key] === o.value"
            :title="o.sub"
            @click="alternar(c.key, o.value)"
          >{{ o.label }}</button>
        </div>
      </div>

      <!-- Checks como chips; detalle libre si la opción lo pide -->
      <div v-else-if="c.tipo === 'checks'" class="cp-f cp-full">
        <span class="cp-l" :id="id(c)">{{ c.label }}</span>
        <div class="cp-chips" role="group" :aria-labelledby="id(c)">
          <button
            v-for="o in c.opciones"
            :key="o.value"
            type="button"
            class="chip"
            :class="{ on: marcado(c.key, o.value) }"
            :aria-pressed="marcado(c.key, o.value)"
            :title="o.label"
            @click="marcar(c.key, o.value)"
          >{{ o.label }}</button>
        </div>
        <template v-for="o in c.opciones" :key="`d-${o.value}`">
          <input
            v-if="o.detalle && marcado(c.key, o.value)"
            class="cp-in"
            type="text"
            autocomplete="off"
            enterkeyhint="next"
            :aria-label="`${o.label}: ${o.detalle}`"
            :placeholder="`${o.label}: ${o.detalle.toLowerCase()}`"
            :value="detalle(c.key, o.value)"
            @input="setDetalle(c.key, o.value, ($event.target as HTMLInputElement).value)"
          />
        </template>
      </div>

      <!-- Número: teclado numérico y aviso suave fuera de rango -->
      <div v-else-if="c.tipo === 'numero'" class="cp-f cp-n" :class="{ 'cp-full': c.full, warn: fuera(c) }">
        <label class="cp-l" :for="id(c)">{{ c.label }}</label>
        <div class="cp-num">
          <input
            :id="id(c)"
            class="cp-in"
            type="text"
            :inputmode="(c.min ?? 0) < 0 ? 'text' : 'decimal'"
            autocomplete="off"
            enterkeyhint="next"
            :aria-invalid="fuera(c) || undefined"
            :aria-describedby="fuera(c) ? `${id(c)}-w` : undefined"
            :value="numero(c.key) ?? ''"
            @input="setNumero(c.key, ($event.target as HTMLInputElement).value)"
          />
          <span v-if="c.unidad" class="cp-unit">{{ c.unidad }}</span>
        </div>
        <span v-if="fuera(c)" :id="`${id(c)}-w`" class="cp-warn">Comprobar ({{ c.min }}–{{ c.max }})</span>
      </div>

      <!-- Hora, con "Desconocida" -->
      <div v-else-if="c.tipo === 'hora'" class="cp-f" :class="{ 'cp-full': c.full }">
        <label class="cp-l" :for="id(c)">{{ c.label }}</label>
        <div class="cp-hora">
          <input
            :id="id(c)"
            class="cp-in"
            type="time"
            autocomplete="off"
            :disabled="desconocida(c.key)"
            :value="desconocida(c.key) ? '' : texto(c.key)"
            @input="set(c.key, ($event.target as HTMLInputElement).value)"
          />
          <button
            v-if="c.desconocida"
            type="button"
            class="chip"
            :class="{ on: desconocida(c.key) }"
            :aria-pressed="desconocida(c.key)"
            @click="set(c.key, desconocida(c.key) ? null : HORA_DESCONOCIDA)"
          >Desconocida</button>
        </div>
      </div>

      <!-- Texto corto / largo -->
      <div v-else class="cp-f" :class="{ 'cp-full': c.full || c.tipo === 'area' }">
        <label class="cp-l" :for="id(c)">{{ c.label }}</label>
        <textarea
          v-if="c.tipo === 'area'"
          :id="id(c)"
          class="cp-in cp-area"
          rows="2"
          autocomplete="off"
          :placeholder="c.placeholder"
          :value="texto(c.key)"
          @input="set(c.key, ($event.target as HTMLTextAreaElement).value)"
        ></textarea>
        <input
          v-else
          :id="id(c)"
          class="cp-in"
          type="text"
          autocomplete="off"
          enterkeyhint="next"
          :placeholder="c.placeholder"
          :value="texto(c.key)"
          @input="set(c.key, ($event.target as HTMLInputElement).value)"
        />
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, useId } from 'vue';
import { HORA_DESCONOCIDA, type Campo, type Marcas, type Valor, type Valores } from '../../data/registro/esquema';
import { esMarcas, visibles } from '../../utils/registro/campos';

/**
 * Pinta una lista de campos del esquema, en formato compacto, y escribe en
 * `valores` (objeto reactivo que pertenece al formulario).
 */
const props = defineProps<{ campos: Campo[]; valores: Valores }>();

/* eslint-disable vue/no-mutating-props -- `valores` es el estado reactivo compartido del formulario */

const uid = useId();
const id = (c: Campo) => `cp-${uid}-${c.key}`;
const lista = computed(() => visibles(props.campos, props.valores));

/** Marcas seguidas agrupadas: clave de la primera → todas las del grupo. */
const grupos = computed(() => {
  const m = new Map<string, Campo[]>();
  let actual: Campo[] | null = null;
  for (const c of lista.value) {
    if (c.tipo !== 'marca') { actual = null; continue; }
    if (actual) actual.push(c);
    else m.set(c.key, (actual = [c]));
  }
  return m;
});

const texto = (k: string) => (typeof props.valores[k] === 'string' ? (props.valores[k] as string) : '');
const numero = (k: string) => (typeof props.valores[k] === 'number' ? String(props.valores[k]).replace('.', ',') : null);
const desconocida = (k: string) => props.valores[k] === HORA_DESCONOCIDA;

function set(k: string, v: Valor) {
  props.valores[k] = v === '' ? null : v;
}

function setNumero(k: string, raw: string) {
  const t = raw.trim().replace(',', '.');
  if (t === '' || t === '-') return set(k, null);
  const n = Number(t);
  if (Number.isFinite(n)) set(k, n);
}

function fuera(c: Campo) {
  if (c.tipo !== 'numero') return false;
  const v = props.valores[c.key];
  if (typeof v !== 'number') return false;
  return (c.min !== undefined && v < c.min) || (c.max !== undefined && v > c.max);
}

const alternar = (k: string, v: Valor) => set(k, props.valores[k] === v ? null : v);

const marcas = (k: string): Marcas => (esMarcas(props.valores[k]) ? (props.valores[k] as Marcas) : {});
const marcado = (k: string, o: string) => o in marcas(k);
const detalle = (k: string, o: string) => marcas(k)[o] ?? '';

function marcar(k: string, o: string) {
  const m = { ...marcas(k) };
  if (o in m) delete m[o];
  else m[o] = '';
  set(k, Object.keys(m).length ? m : null);
}

const setDetalle = (k: string, o: string, v: string) => set(k, { ...marcas(k), [o]: v });
</script>

<style scoped>
/* Rejilla de 4: los números ocupan 1 hueco, el resto 2 (dos por fila), los "full" la fila entera. */
.cp { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0.45rem 0.5rem; }
.cp-f { display: flex; flex-direction: column; gap: 0.2rem; min-width: 0; grid-column: span 2; }
.cp-n { grid-column: span 1; }
.cp-full { grid-column: 1 / -1; }

.cp-l {
  font-family: var(--font-display);
  font-weight: 600;
  font-size: 0.72rem;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--color-subtitle);
  padding: 0;
  line-height: 1.2;
}
.cp-in {
  height: 2.25rem;
  padding: 0.3rem 0.55rem;
  font-size: max(1rem, 1em); /* ≥ 16 px: evita el zoom de iOS al enfocar */
  border-radius: 7px;
}
.cp-area {
  height: auto;
  min-height: 2.25rem;
  resize: vertical;
  line-height: 1.35;
  border: 1px solid rgba(45, 156, 219, 0.3);
  background: rgba(5, 16, 30, 0.9);
  color: var(--color-text);
  font-family: var(--font-family);
  width: 100%;
}
.cp-area:focus { outline: none; border-color: var(--color-primary); box-shadow: 0 0 0 3px rgba(45, 156, 219, 0.18); }

.cp-num { position: relative; }
.cp-num .cp-in { padding-right: 2.6rem; font-family: var(--font-mono); }
.cp-unit {
  position: absolute;
  right: 0.45rem;
  top: 50%;
  transform: translateY(-50%);
  font-size: 0.68rem;
  color: rgba(228, 239, 248, 0.4);
  pointer-events: none;
}
.warn .cp-in { border-color: #f59e0b; }
.cp-warn { font-size: 0.68rem; color: #fbbf24; }

.cp-hora { display: flex; gap: 0.3rem; }
.cp-hora .cp-in { flex: 1; min-width: 6.5rem; }
.cp-hora { flex-wrap: wrap; }
.cp-hora .cp-in:disabled { opacity: 0.4; }

.cp-chips { display: flex; flex-wrap: wrap; gap: 0.25rem; }
.cp-chips .chip { text-align: left; }
.cp-marcas { flex-direction: row; }
</style>
