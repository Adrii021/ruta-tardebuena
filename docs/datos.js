// Guarda y lee los votos: en Firebase, o de mentira en modo demo.
import { firebaseConfig, BARES, CATEGORIAS } from "./config.js";

const params = new URLSearchParams(location.search);
export const DEMO = params.has("demo") || firebaseConfig.apiKey === "PEGA_AQUI";
export const DEMO_ABIERTO = DEMO && params.has("abierto");
// ?prueba quita solo la cuenta atrás de la pantalla: los votos los siguen cerrando las reglas de Firebase.
export const PRUEBA = params.has("prueba");

function crearDemo() {
  const CLAVE = "ruta-demo-votos";
  let mios = {};
  try { mios = JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch {}
  let avisarMios = () => {}, avisarTodos = () => {};
  const inventados = [];
  ["Persona 1", "Persona 2", "Persona 3", "Persona 4"].forEach((nombre, p) =>
    BARES.forEach((b, i) => {
      const v = { uid: "demo" + p, nombre, bar: b.id, comentario: p === 0 && i === 2 ? "Comentario de ejemplo" : "" };
      CATEGORIAS.forEach((c, k) => { v[c.id] = 2 + ((p * 3 + i * i + k * (i + 1) + (p * i >> 1)) % 4); });
      inventados.push(v);
    }));
  const emitir = () => { avisarMios({ ...mios }); avisarTodos([...inventados, ...Object.values(mios)]); };
  return {
    async entrar() {},
    verMios(cb) { avisarMios = cb; emitir(); },
    verTodos(cb) { avisarTodos = cb; queueMicrotask(emitir); return () => { avisarTodos = () => {}; }; },
    async guardar(v) {
      mios[v.bar] = { ...v, uid: "yo" };
      try { localStorage.setItem(CLAVE, JSON.stringify(mios)); } catch {}
      emitir();
    }
  };
}

async function crearFirebase() {
  const fb = await import("./firebase-sdk.js");
  const app = fb.initializeApp(firebaseConfig);
  const auth = fb.initializeAuth(app, {
    persistence: [fb.indexedDBLocalPersistence, fb.browserLocalPersistence]
  });
  // La copia local permite votar sin cobertura: se envía sola al recuperarla.
  const db = fb.initializeFirestore(app, {
    localCache: fb.persistentLocalCache({ tabManager: fb.persistentMultipleTabManager() })
  });
  const votos = fb.collection(db, "votos");
  return {
    async entrar() {
      await auth.authStateReady();
      if (!auth.currentUser) await fb.signInAnonymously(auth);
    },
    verMios(cb, error) {
      const q = fb.query(votos, fb.where("uid", "==", auth.currentUser.uid));
      return fb.onSnapshot(q, { includeMetadataChanges: true }, s => {
        const mios = {};
        s.forEach(d => { mios[d.data().bar] = { ...d.data(), pendiente: d.metadata.hasPendingWrites }; });
        cb(mios);
      }, error);
    },
    verTodos(cb, error) {
      return fb.onSnapshot(votos, { includeMetadataChanges: true }, s =>
        cb(s.docs.map(d => d.data()), s.metadata.fromCache), error);
    },
    guardar(v) {
      const uid = auth.currentUser.uid;
      return fb.setDoc(fb.doc(votos, uid + "_" + v.bar), { ...v, uid, fecha: fb.serverTimestamp() });
    }
  };
}

export const crearDatos = async () => (DEMO ? crearDemo() : crearFirebase());

export function calcularRanking(votos) {
  const media = l => l.reduce((a, b) => a + b, 0) / l.length;
  const filas = BARES.map(bar => {
    const suyos = votos.filter(v => v.bar === bar.id);
    const notas = {};
    if (suyos.length) CATEGORIAS.forEach(c => { notas[c.id] = media(suyos.map(v => v[c.id])); });
    return {
      bar, notas, votos: suyos.length,
      media: suyos.length ? media(Object.values(notas)) : null,
      comentarios: suyos.filter(v => v.comentario).map(v => ({ nombre: v.nombre, texto: v.comentario }))
    };
  });
  const igual = (a, b) => Math.abs(a - b) < 1e-9;
  const conVotos = filas.filter(f => f.votos).sort((a, b) => b.media - a.media);
  conVotos.forEach((f, i) => {
    f.puesto = i && igual(f.media, conVotos[i - 1].media) ? conVotos[i - 1].puesto : i + 1;
  });
  const premios = conVotos.length ? CATEGORIAS.map(c => {
    const nota = Math.max(...conVotos.map(f => f.notas[c.id]));
    return { nombre: c.premio, nota, bares: conVotos.filter(f => igual(f.notas[c.id], nota)).map(f => f.bar.nombre) };
  }) : [];
  return { filas: conVotos, sinVotos: filas.filter(f => !f.votos), premios };
}
