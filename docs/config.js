// 1) Pega aquí los datos de tu proyecto de Firebase.
//    Mientras pongan "PEGA_AQUI", la app funciona en modo demo.
export const firebaseConfig = {
  apiKey: "PEGA_AQUI",
  authDomain: "PEGA_AQUI",
  projectId: "PEGA_AQUI",
  storageBucket: "PEGA_AQUI",
  messagingSenderId: "PEGA_AQUI",
  appId: "PEGA_AQUI"
};

// 2) Cuándo se abre el ranking (hora de España).
//    Si la cambias, cámbiala también en firestore.rules
export const APERTURA = new Date("2026-12-24T18:00:00+01:00");

// 3) Los bares, en el orden de la ruta.
//    Si añades uno, añade su id también en firestore.rules
export const BARES = [
  { id: "cohete", nombre: "Cohete" },
  { id: "casa-carmen", nombre: "Casa Carmen" },
  { id: "triple-a", nombre: "Triple A" },
  { id: "los-galgos", nombre: "Los Galgos" },
  { id: "la-destileria", nombre: "La Destilería" },
  { id: "los-palmeros", nombre: "Los Palmeros", plaza: true },
  { id: "bienve", nombre: "Bienve", plaza: true }
];

export const CATEGORIAS = [
  { id: "trato", nombre: "Trato", premio: "Mejor trato" },
  { id: "pincho", nombre: "Pincho", premio: "Mejor pincho" },
  { id: "ambiente", nombre: "Ambiente", premio: "Mejor ambiente" },
  { id: "precio", nombre: "Precio", premio: "Mejor precio", ayuda: "5 = muy bien de precio" }
];
