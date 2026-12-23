import { APERTURA, BARES, CATEGORIAS } from "./config.js";
import { crearDatos, calcularRanking, DEMO, DEMO_ABIERTO, PRUEBA } from "./datos.js";

const $ = id => document.getElementById(id);
const num = n => n.toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const abierto = () => DEMO_ABIERTO || PRUEBA || Date.now() >= APERTURA.getTime();
function el(tag, props = {}, ...hijos) {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...hijos.filter(h => h != null));
  return e;
}
const lista = l => new Intl.ListFormat("es").format(l);
const memoria = {
  leer() { try { return localStorage.getItem("ruta-nombre") || ""; } catch { return ""; } },
  poner(v) { try { localStorage.setItem("ruta-nombre", v); } catch {} }
};

let datos, nombre = memoria.leer(), mios = {}, todos = null, deCache = false;
let vista = "votar", barActual = null, notas = {}, parar = null, dentro = false;

let relojToast;
function toast(t) {
  $("toast").textContent = t;
  clearTimeout(relojToast);
  relojToast = setTimeout(() => { $("toast").textContent = ""; }, 3500);
}

/* ---------- Entrar ---------- */
const obtenerDatos = async () => (datos ??= await crearDatos());

async function entrar() {
  await (await obtenerDatos()).entrar();
  dentro = true;
  datos.verMios(m => { mios = m; pintarBares(); },
    () => toast("No se han podido cargar tus votos. Vuelve a abrir la app."));
  ver("votar");
}

function mostrarEntrada() {
  dentro = false;
  $("entrada").hidden = false;
  $("votar").hidden = $("ranking").hidden = $("nav").hidden = true;
  $("nombre").value = nombre;
}

$("form-nombre").addEventListener("submit", async e => {
  e.preventDefault();
  const n = $("nombre").value.trim().replace(/\s+/g, " ");
  if (!n) { $("error-nombre").textContent = "Escribe tu nombre para entrar."; return; }
  const boton = e.submitter ?? e.target.querySelector(".principal");
  boton.disabled = true;
  $("error-nombre").textContent = "";
  try {
    const cambia = nombre && n !== nombre;
    nombre = n;
    await entrar();
    memoria.poner(n);
    if (cambia) Object.values(mios).forEach(v => guardar(v.bar, v));
  } catch (err) {
    console.error(err);
    $("error-nombre").textContent = err?.code === "auth/network-request-failed"
      ? "No hay conexión. Busca cobertura y prueba otra vez."
      : "No se ha podido entrar. Prueba otra vez en un momento.";
  } finally { boton.disabled = false; }
});
$("cambiar-nombre").addEventListener("click", mostrarEntrada);

/* ---------- Votar ---------- */
function guardar(bar, v) {
  const voto = { nombre, bar, comentario: v.comentario || "" };
  CATEGORIAS.forEach(c => { voto[c.id] = v[c.id]; });
  // Sin cobertura esta promesa queda en espera, así que no bloqueamos la pantalla.
  datos.guardar(voto).catch(err => {
    console.error(err);
    toast("Ese voto no se ha guardado. Prueba otra vez.");
  });
}

function pintarBares() {
  const hechos = BARES.filter(b => mios[b.id]).length;
  $("progreso").textContent = hechos === BARES.length
    ? `¡Ruta completa, ${nombre}! Puedes cambiar tus votos.`
    : hechos ? `Llevas ${hechos} de ${BARES.length} bares.` : "Toca un bar para votarlo.";
  $("cambiar-nombre").textContent = `Votas como ${nombre}. Cambiar nombre`;
  $("bares").replaceChildren(...BARES.map((b, i) => {
    const v = mios[b.id];
    const estado = v ? (v.pendiente ? "Se enviará al tener cobertura" : "Votado, toca para cambiar") : (b.plaza ? "En la plaza" : "Sin votar");
    const boton = el("button", { type: "button", className: "parada" + (v ? " votado" : "") },
      el("span", { className: "numero", textContent: i + 1 }),
      el("span", { className: "ficha" },
        el("span", {}, el("strong", { textContent: b.nombre }), el("small", { textContent: estado })),
        v ? el("b", { textContent: num(CATEGORIAS.reduce((s, c) => s + v[c.id], 0) / CATEGORIAS.length) }) : null));
    boton.addEventListener("click", () => abrirBar(b));
    return el("li", {}, boton);
  }));
}

function cana() {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  s.setAttribute("viewBox", "0 0 32 40");
  s.setAttribute("aria-hidden", "true");
  const u = document.createElementNS("http://www.w3.org/2000/svg", "use");
  u.setAttribute("href", "#cana");
  s.append(u);
  return s;
}

function abrirBar(b) {
  barActual = b;
  const v = mios[b.id];
  notas = {};
  $("hoja-titulo").textContent = b.nombre;
  $("comentario").value = v?.comentario || "";
  $("error-voto").textContent = "";
  $("notas").replaceChildren(...CATEGORIAS.map(c => {
    const vasos = [];
    const marcar = n => {
      notas[c.id] = n;
      $("error-voto").textContent = "";
      vasos.forEach((s, i) => s.classList.toggle("llena", i < n));
    };
    const fila = el("div", { className: "canas" }, ...[1, 2, 3, 4, 5].map(n => {
      const svg = cana();
      vasos.push(svg);
      const input = el("input", { type: "radio", name: c.id, value: n, checked: v?.[c.id] === n });
      input.setAttribute("aria-label", `${n} de 5`);
      input.addEventListener("change", () => marcar(n));
      return el("label", {}, input, svg);
    }));
    if (v) marcar(v[c.id]);
    return el("fieldset", {},
      el("legend", {}, c.nombre, c.ayuda ? el("span", { textContent: ` (${c.ayuda})` }) : null), fila);
  }));
  $("hoja").showModal();
  $("hoja").scrollTop = 0;
}

$("cerrar").addEventListener("click", () => $("hoja").close());
$("hoja").addEventListener("click", e => { if (e.target === $("hoja")) $("hoja").close(); });
$("form-voto").addEventListener("submit", e => {
  e.preventDefault();
  const faltan = CATEGORIAS.filter(c => !notas[c.id]).map(c => c.nombre.toLowerCase());
  if (faltan.length) { $("error-voto").textContent = `Te falta puntuar: ${faltan.join(", ")}.`; return; }
  guardar(barActual.id, { ...notas, comentario: $("comentario").value.trim() });
  $("hoja").close();
  toast(navigator.onLine ? `Voto guardado: ${barActual.nombre}` : "Sin cobertura: se enviará solo al recuperarla");
});

/* ---------- Ranking ---------- */
function ver(v) {
  vista = v;
  $("entrada").hidden = true;
  $("nav").hidden = false;
  $("votar").hidden = v !== "votar";
  $("ranking").hidden = v !== "ranking";
  document.querySelectorAll("[data-ver]").forEach(b =>
    b.dataset.ver === v ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"));
  v === "votar" ? pintarBares() : pintarRanking();
  scrollTo(0, 0);
}
document.querySelectorAll("[data-ver]").forEach(b => b.addEventListener("click", () => ver(b.dataset.ver)));

function cuentaAtras() {
  const s = Math.max(0, Math.ceil((APERTURA - Date.now()) / 1000));
  const p = n => String(n).padStart(2, "0");
  return `${p(Math.floor(s / 3600))}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`;
}

let esperando = false, denegado = false;
function escuchar() {
  if (parar || esperando) return;
  parar = datos.verTodos((v, cache) => { todos = v; deCache = !!cache; if (!cache) denegado = false; pintarRanking(); }, err => {
    // El reloj del móvil puede ir adelantado: el que manda es el del servidor.
    console.warn(err);
    parar = null; todos = null; esperando = true;
    denegado = err?.code === "permission-denied";
    pintarRanking();
    setTimeout(() => { esperando = false; pintarRanking(); }, 10000);
  });
}

function pintarRanking() {
  if (vista !== "ranking" || !dentro) return;
  const caja = $("ranking");
  if (!abierto()) {
    caja.replaceChildren(el("div", { className: "servilleta cerrado" },
      el("h2", { textContent: "Ranking cerrado" }),
      el("p", { id: "cuenta", className: "cuenta", textContent: cuentaAtras() }),
      el("p", { textContent: "Se abre el 24 de diciembre a las 18:00. Hasta entonces nadie puede ver cómo van los votos." })));
    return;
  }
  escuchar();
  if (denegado) {
    caja.replaceChildren(el("div", { className: "servilleta cerrado" },
      el("h2", { textContent: "Ranking cerrado" }),
      el("p", { textContent: "Firebase todavía no deja ver los votos. Se abrirá solo en cuanto sea la hora." })));
    return;
  }
  if (!todos || (deCache && !navigator.onLine)) {
    caja.replaceChildren(el("div", { className: "servilleta cerrado" },
      el("h2", { textContent: navigator.onLine ? "Contando votos…" : "Sin conexión" }),
      navigator.onLine ? null : el("p", { textContent: "El ranking aparecerá cuando tengas cobertura." })));
    return;
  }
  const abiertos = new Set([...caja.querySelectorAll("details[open]")].map(d => d.dataset.bar));
  const { filas, sinVotos, premios } = calcularRanking(todos);
  if (!filas.length) {
    caja.replaceChildren(el("div", { className: "servilleta cerrado" },
      el("h2", { textContent: "Aún no hay votos" }), el("p", { textContent: "El ranking aparecerá con el primero." })));
    return;
  }
  const primeros = filas.filter(f => f.puesto === 1);
  caja.replaceChildren(
    el("div", { className: "servilleta ganador" },
      el("p", { textContent: primeros.length > 1 ? "Empate en cabeza" : "Va ganando" }),
      el("h2", { textContent: lista(primeros.map(f => f.bar.nombre)) }),
      el("p", { textContent: `${num(primeros[0].media)} sobre 5` })),
    el("ol", { className: "puestos" }, ...filas.map(f => {
      const d = el("details", { open: abiertos.has(f.bar.id) },
        el("summary", {}, el("span", { className: "puesto", textContent: f.puesto }),
          el("span", { textContent: f.bar.nombre }), el("span", { className: "media", textContent: num(f.media) })),
        el("div", { className: "detalle" },
          el("dl", {}, ...CATEGORIAS.flatMap(c => [el("dt", { textContent: c.nombre }), el("dd", { textContent: num(f.notas[c.id]) })])),
          el("p", { className: "nota", textContent: f.votos === 1 ? "1 voto" : `${f.votos} votos` }),
          ...f.comentarios.map(c => el("p", {}, el("b", { textContent: c.nombre + ": " }), c.texto))));
      d.dataset.bar = f.bar.id;
      return el("li", {}, d);
    })),
    el("h2", { textContent: "Premios" }),
    el("ul", { className: "premios" }, ...premios.map(p =>
      el("li", {}, el("span", { textContent: p.nombre }), el("b", { textContent: `${lista(p.bares)} (${num(p.nota)})` })))),
    sinVotos.length ? el("p", { className: "nota", textContent: "Sin votos: " + sinVotos.map(f => f.bar.nombre).join(", ") }) : "");
}

setInterval(() => {
  if (vista !== "ranking" || !dentro) return;
  if (abierto()) { if (!parar) pintarRanking(); } else if ($("cuenta")) $("cuenta").textContent = cuentaAtras();
}, 1000);
addEventListener("online", pintarRanking);
addEventListener("offline", pintarRanking);

/* ---------- Pantalla de inicio ---------- */
const instalada = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
const esIOS = /iPhone|iPad|iPod/.test(navigator.userAgent);
if (!instalada && esIOS) {
  $("instalar").hidden = false;
  $("instalar-texto").textContent = "En Safari, toca Compartir y «Añadir a pantalla de inicio». Luego abre la app desde el icono y pon ahí tu nombre: si votas en los dos sitios, contarás como dos personas.";
} else if (!instalada && /Android/.test(navigator.userAgent)) {
  $("instalar").hidden = false;
  $("instalar-texto").textContent = "En Chrome, abre el menú ⋮ y toca «Añadir a pantalla de inicio» o «Instalar app». Si no te apetece, también puedes votar desde aquí.";
}
let promesaInstalar;
addEventListener("beforeinstallprompt", e => {
  e.preventDefault();
  promesaInstalar = e;
  $("instalar").hidden = $("instalar-boton").hidden = false;
  $("instalar-texto").textContent = "Así la tendrás a mano en cada bar.";
});
$("instalar-boton").addEventListener("click", async () => {
  await promesaInstalar.prompt();
  $("instalar").hidden = true;
});
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).catch(console.warn);

/* ---------- Arranque ---------- */
$("aviso-demo").hidden = !DEMO;
if (nombre) entrar().catch(err => {
  console.error(err);
  mostrarEntrada();
  $("error-nombre").textContent = "No se ha podido conectar. Prueba otra vez.";
});
else mostrarEntrada();
