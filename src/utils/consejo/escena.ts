/**
 * Escena 3D del consejo sanitario. Se carga bajo demanda (three.js va en su propio trozo).
 * Todo el movimiento usa muelles amortiguados: cualquier cambio de sistema a mitad
 * de giro se encadena sin saltos.
 */
import {
  AdditiveBlending, AmbientLight, Box3, Color, DirectionalLight, DoubleSide, FrontSide, Group, HemisphereLight, Mesh,
  MeshStandardMaterial, PerspectiveCamera, Raycaster, Scene, ShaderMaterial, SRGBColorSpace, ACESFilmicToneMapping,
  Vector2, Vector3, WebGLRenderer,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import type { Camara, Pieza, Sistema, SistemaId } from '../../data/consejo/tipos';

/** Color propio de cada órgano (tejido), para que se distingan dentro de un mismo sistema. */
const COLOR: Record<string, string> = {
  neuro_cerebro: '#b9a3f5', neuro_cerebelo: '#8f78e0', neuro_medula: '#d6c8ff', neuro_nervios: '#c4b5fd',
  cardio_corazon: '#d9463f', cardio_coronarias: '#ffb199', cardio_arterias: '#ef4b45', cardio_venas: '#4f7be0',
  resp_pulmones: '#6fc3e6', resp_via: '#bfeaf7',
  dig_higado: '#a8432f', dig_vesicula: '#5fae57', dig_estomago: '#ef9a6a', dig_pancreas: '#f2c462',
  dig_delgado: '#f0a58c', dig_colon: '#d97d55', dig_bazo: '#8d3b58',
  uro_rinones: '#c2562f', uro_via: '#f3dc6b', orl_garganta: '#f07fae', musc_huesos: '#e9dfca', musc_columna: '#f3ead7',
};

interface Parte {
  nombre: string;
  sistema: string;
  malla: Mesh;
  mat: MeshStandardMaterial;
  eje: Group;
  centro: Vector3;
  op: number; opT: number;
  luz: number; luzT: number;
}

export interface Vista {
  sistema: SistemaId | null;
  foco: Pieza[];
  camara: Camara | null;
}

export interface OpcionesEscena {
  canvas: HTMLCanvasElement;
  url: string;
  sistemas: Sistema[];
  reducido: boolean;
  onProgreso: (p: number) => void;
  onHover: (id: SistemaId | null) => void;
  onElegir: (id: SistemaId) => void;
  /** Posición en píxeles de las anclas de cada sistema, en cada fotograma. */
  onAnclas: (p: Record<string, { x: number; y: number }>) => void;
}

const GENERAL: Camara = { y: 0.85, alto: 1.86, giro: 0 };
const PREFIJO: Record<string, SistemaId> = {
  neuro: 'neuro', cardio: 'cardio', resp: 'respiratorio', dig: 'digestivo', uro: 'urogenital', orl: 'orl', musc: 'musculo',
};
const rad = (g: number) => (g * Math.PI) / 180;

/** Muelle con amortiguación crítica. */
class Muelle {
  v = 0;
  constructor(public x: number, public meta = x) {}
  paso(dt: number, w: number) {
    const e = Math.exp(-w * dt);
    const d = this.x - this.meta;
    const t = (this.v + w * d) * dt;
    this.v = (this.v - w * t) * e;
    this.x = this.meta + (d + t) * e;
  }
  salta() { this.x = this.meta; this.v = 0; }
  get quieto() { return Math.abs(this.x - this.meta) < 1e-4 && Math.abs(this.v) < 1e-3; }
}

export async function crearEscena(o: OpcionesEscena) {
  const renderer = new WebGLRenderer({ canvas: o.canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  const scene = new Scene();
  const cam = new PerspectiveCamera(24, 1, 0.05, 30);
  scene.add(new AmbientLight('#6f8fb5', 0.55), new HemisphereLight('#d6ecff', '#0a1a2e', 1.1));
  // Las luces cuelgan de la cámara: el órgano enfocado siempre queda bien iluminado
  const luces = new Group();
  const clave = new DirectionalLight('#fff3e6', 2.5); clave.position.set(-1.4, 1.6, 2);
  const contra = new DirectionalLight('#4fb8ff', 2.6); contra.position.set(1.8, 0.8, -2.2);
  luces.add(clave, contra, clave.target, contra.target);
  scene.add(luces);

  // Piel: solo brilla el contorno (rayos X)
  const pielMat = new ShaderMaterial({
    transparent: true, premultipliedAlpha: true, depthWrite: false, side: FrontSide, blending: AdditiveBlending,
    uniforms: { c: { value: new Color('#2d9cdb') }, k: { value: 0.9 }, base: { value: 0.035 }, barrido: { value: -1 } },
    vertexShader: `varying vec3 n; varying vec3 v; varying float h;
      void main(){ vec4 p = modelViewMatrix * vec4(position,1.); v = -normalize(p.xyz); n = normalize(normalMatrix*normal);
      h = (modelMatrix*vec4(position,1.)).y; gl_Position = projectionMatrix*p; }`,
    fragmentShader: `uniform vec3 c; uniform float k; uniform float base; uniform float barrido; varying vec3 n; varying vec3 v; varying float h;
      void main(){ float f = pow(1.-abs(dot(normalize(n),normalize(v))),2.4); float b = exp(-pow((h-barrido)/.035,2.));
      gl_FragColor = vec4(c*(f*k+base+b*.35),0.); }`,
  });

  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(o.url, (e) => {
    if (e.total) o.onProgreso(Math.min(1, e.loaded / e.total));
  });
  const raiz = gltf.scene;
  raiz.updateMatrixWorld(true);
  const mallas: Mesh[] = [];
  raiz.traverse((q) => { if ((q as Mesh).isMesh) mallas.push(q as Mesh); });

  const partes: Parte[] = [];
  let piel: Mesh | null = null;
  const cuerpo = new Group();
  scene.add(cuerpo);
  for (const m of mallas) {
    const nombre = m.name || m.parent?.name || '';
    const caja = new Box3().setFromObject(m);
    const centro = caja.getCenter(new Vector3());
    const eje = new Group();
    eje.position.copy(centro);
    cuerpo.add(eje);
    eje.updateMatrixWorld(true);
    eje.attach(m);
    if (nombre === 'piel') { m.material = pielMat; m.renderOrder = 10; piel = m; continue; }
    const mat = new MeshStandardMaterial({ color: COLOR[nombre] ?? '#cccccc', roughness: 0.52, metalness: 0.04, side: DoubleSide });
    mat.emissive = new Color(COLOR[nombre] ?? '#cccccc');
    mat.emissiveIntensity = 0;
    m.material = mat;
    partes.push({ nombre, sistema: PREFIJO[nombre.split('_')[0]], malla: m, mat, eje, centro, op: 0, opT: 0, luz: 0, luzT: 0 });
  }

  // ── Estado de cámara ──
  const mx = new Muelle(0), my = new Muelle(GENERAL.y), md = new Muelle(9, 6), ma = new Muelle(rad(-70), 0), me = new Muelle(0.05);
  const colorPiel = new Color('#2d9cdb');
  let vista: Vista = { sistema: null, foco: [], camara: null };
  let encuadre: Camara = GENERAL;
  let hover: SistemaId | null = null;
  let arrastre = 0;
  let ancho = 1, alto = 1;

  function distancia(c: Camara) {
    const t = Math.tan(rad(cam.fov / 2));
    const anchoNec = c.alto > 1.5 ? 0.98 : c.alto * 0.55;
    return Math.max((c.alto * 1.08) / 2 / t, anchoNec / 2 / (t * cam.aspect));
  }

  function metas() {
    const s = o.sistemas.find((x) => x.id === vista.sistema);
    encuadre = vista.camara ?? s?.camara ?? GENERAL;
    mx.meta = encuadre.x ?? 0;
    my.meta = encuadre.y;
    md.meta = distancia(encuadre);
    // Giro por el camino más corto
    const g = rad(encuadre.giro ?? 0) + arrastre;
    ma.meta = g + Math.round((ma.x - g) / (2 * Math.PI)) * 2 * Math.PI;
    me.meta = encuadre.alto > 1.5 ? 0.03 : 0.1;

    colorPiel.set(s?.id === 'piel' ? '#2dd4bf' : '#2d9cdb');
    pielObj.k = s?.id === 'piel' ? 1.7 : s ? 0.6 : 0.9;
    pielObj.base = s?.id === 'piel' ? 0.16 : s ? 0.018 : 0.035;

    const enSistema = new Set<string>(s?.piezas ?? []);
    const enFoco = new Set<string>(vista.foco);
    for (const p of partes) {
      if (!s) {
        const musc = p.sistema === 'musculo';
        const sobre = hover && o.sistemas.find((x) => x.id === hover)?.piezas.includes(p.nombre as Pieza);
        p.opT = musc ? (sobre ? 0.95 : 0.16) : hover && !sobre ? 0.28 : 1;
        p.luzT = sobre ? 0.32 : 0.04;
      } else {
        const dentro = enSistema.has(p.nombre) || enFoco.has(p.nombre);
        const foco = enFoco.has(p.nombre);
        p.opT = !dentro ? (p.sistema === 'musculo' ? 0.05 : 0.045) : enFoco.size && !foco ? 0.2 : 1;
        p.luzT = foco ? 0.34 : dentro ? 0.08 : 0;
      }
    }
  }
  const pielObj = { k: 0.9, base: 0.035 };

  // ── Bucle: se duerme solo cuando no hay nada que mover ──
  let raf = 0, previo = 0, activoHasta = 0, visible = true, t = 0, vivo = true;
  const despierta = (seg = 25) => {
    activoHasta = Math.max(activoHasta, performance.now() + seg * 1000);
    if (!raf && visible && vivo) { previo = performance.now(); raf = requestAnimationFrame(tick); }
  };

  const v3 = new Vector3();
  function tick(ahora: number) {
    raf = 0;
    const dt = Math.min(0.05, Math.max(0.001, (ahora - previo) / 1000));
    previo = ahora;
    t += dt;
    const w = o.reducido ? 1000 : 3.6;
    for (const m of [mx, my, md, ma, me]) o.reducido ? m.salta() : m.paso(dt, w);
    if (arrastrando) { ma.x = ma.meta; ma.v = 0; }

    // Vaivén suave en reposo
    const vaiven = o.reducido || arrastrando ? 0 : Math.sin(t * 0.45) * (vista.sistema ? 0.1 : 0.16);
    const az = ma.x + vaiven, el = me.x, d = md.x;
    cam.position.set(mx.x + Math.sin(az) * Math.cos(el) * d, my.x + Math.sin(el) * d, Math.cos(az) * Math.cos(el) * d);
    cam.lookAt(mx.x, my.x, 0);
    luces.position.set(mx.x, my.x, 0);
    luces.rotation.y = az;

    const kk = o.reducido ? 1 : 1 - Math.exp(-dt * 6);
    let moviendo = !(mx.quieto && my.quieto && md.quieto && ma.quieto);
    const pulso = o.reducido ? 0.5 : 0.5 + 0.5 * Math.sin(t * 2.6);
    for (const p of partes) {
      p.op += (p.opT - p.op) * kk;
      p.luz += (p.luzT - p.luz) * kk;
      if (Math.abs(p.op - p.opT) > 0.003) moviendo = true;
      const opaco = p.op > 0.985;
      if (p.mat.transparent === opaco) { p.mat.transparent = !opaco; p.mat.needsUpdate = true; }
      p.mat.opacity = opaco ? 1 : p.op;
      p.mat.depthWrite = p.op > 0.55;
      p.malla.renderOrder = opaco ? 0 : 5;
      p.malla.visible = p.op > 0.01;
      p.mat.emissiveIntensity = p.luz * (p.luzT > 0.2 ? 0.55 + 0.75 * pulso : 1);
    }
    // Latido y respiración reales
    if (!o.reducido) {
      const f = (t * 1.15) % 1;
      const lat = 1 + 0.045 * Math.exp(-(((f - 0.1) / 0.07) ** 2)) + 0.025 * Math.exp(-(((f - 0.32) / 0.08) ** 2));
      const res = 1 + 0.018 * Math.sin(t * 1.5);
      for (const p of partes) {
        if (p.nombre === 'cardio_corazon' || p.nombre === 'cardio_coronarias') p.eje.scale.setScalar(lat);
        else if (p.nombre === 'resp_pulmones') p.eje.scale.set(res, 1 + (res - 1) * 0.6, res);
      }
    }
    const u = pielMat.uniforms;
    u.k.value += (pielObj.k - u.k.value) * kk;
    u.base.value += (pielObj.base - u.base.value) * kk;
    (u.c.value as Color).lerp(colorPiel, kk);
    u.barrido.value = o.reducido || vista.sistema ? -1 : ((t * 0.32) % 2.6) - 0.3;

    renderer.render(scene, cam);
    if (!vista.sistema) emiteAnclas();
    if (moviendo || arrastrando || (ahora < activoHasta && !o.reducido)) raf = visible && vivo ? requestAnimationFrame(tick) : 0;
  }

  function emiteAnclas() {
    const r: Record<string, { x: number; y: number }> = {};
    for (const s of o.sistemas) {
      v3.set(...s.ancla).project(cam);
      r[s.id] = { x: ((v3.x + 1) / 2) * ancho, y: ((1 - v3.y) / 2) * alto };
    }
    o.onAnclas(r);
  }

  // ── Selección ──
  const ray = new Raycaster();
  const raton = new Vector2();
  function sistemaEn(x: number, y: number): SistemaId | null {
    const r = o.canvas.getBoundingClientRect();
    raton.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(raton, cam);
    const g = ray.intersectObjects(partes.filter((p) => p.sistema !== 'musculo').map((p) => p.malla), false)[0];
    if (g) return partes.find((p) => p.malla === g.object)!.sistema as SistemaId;
    // Fuera de las vísceras: cabeza, neuro; extremidades, músculo y hueso
    const q = piel && ray.intersectObject(piel, false)[0];
    if (!q) return null;
    return q.point.y > 1.5 ? 'neuro' : 'musculo';
  }

  let arrastrando = false, x0 = 0, y0 = 0, a0 = 0, movido = false;
  const baja = (e: PointerEvent) => { arrastrando = true; movido = false; x0 = e.clientX; y0 = e.clientY; a0 = arrastre; despierta(); };
  const mueve = (e: PointerEvent) => {
    if (arrastrando) {
      const dx = e.clientX - x0;
      if (!movido && Math.hypot(dx, e.clientY - y0) > 6) { movido = true; o.canvas.setPointerCapture(e.pointerId); }
      if (movido) {
        const n = a0 - dx * 0.009;
        ma.meta += n - arrastre;
        arrastre = n;
      }
      despierta();
    } else if (e.pointerType === 'mouse' && !vista.sistema) {
      const h = sistemaEn(e.clientX, e.clientY);
      if (h !== hover) { hover = h; o.onHover(h); metas(); }
      o.canvas.style.cursor = h ? 'pointer' : 'grab';
      despierta();
    }
  };
  const sube = (e: PointerEvent) => {
    if (!arrastrando) return;
    arrastrando = false;
    if (!movido && e.type === 'pointerup') {
      const s = sistemaEn(e.clientX, e.clientY);
      if (s) o.onElegir(s);
    }
    despierta();
  };
  const sale = () => { if (hover) { hover = null; o.onHover(null); metas(); despierta(); } };
  o.canvas.addEventListener('pointerdown', baja);
  o.canvas.addEventListener('pointermove', mueve);
  o.canvas.addEventListener('pointerup', sube);
  o.canvas.addEventListener('pointercancel', sube);
  o.canvas.addEventListener('pointerleave', sale);

  function medir() {
    const r = o.canvas.parentElement!.getBoundingClientRect();
    if (!r.width || !r.height) return;
    ancho = r.width; alto = r.height;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(ancho, alto, false);
    cam.aspect = ancho / alto;
    cam.updateProjectionMatrix();
    md.meta = distancia(encuadre);
    despierta(2);
  }
  const ro = new ResizeObserver(medir);
  ro.observe(o.canvas.parentElement!);
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) despierta(); });
  io.observe(o.canvas);

  metas();
  medir();
  md.x = md.meta * 1.5;
  despierta(40);

  return {
    ver(v: Vista) {
      if (v.sistema !== vista.sistema) arrastre = 0;
      vista = v;
      hover = null;
      metas();
      despierta();
    },
    resaltar(id: SistemaId | null) { if (!vista.sistema) { hover = id; metas(); despierta(); } },
    destruir() {
      vivo = false;
      cancelAnimationFrame(raf);
      ro.disconnect(); io.disconnect();
      o.canvas.removeEventListener('pointerdown', baja);
      o.canvas.removeEventListener('pointermove', mueve);
      o.canvas.removeEventListener('pointerup', sube);
      o.canvas.removeEventListener('pointercancel', sube);
      o.canvas.removeEventListener('pointerleave', sale);
      for (const p of partes) { p.malla.geometry.dispose(); p.mat.dispose(); }
      piel?.geometry.dispose();
      pielMat.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
export type Escena = Awaited<ReturnType<typeof crearEscena>>;
