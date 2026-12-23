// 1) Datos del proyecto de Firebase (son públicos: los votos los protegen las reglas).
export const firebaseConfig = {
  apiKey: "AIzaSyBzoSmL5R8SljiQBTVKpFifh8Jn2YnYRyg",
  authDomain: "ruta-de-bares-2026.firebaseapp.com",
  projectId: "ruta-de-bares-2026",
  storageBucket: "ruta-de-bares-2026.firebasestorage.app",
  messagingSenderId: "723606274305",
  appId: "1:723606274305:web:e539c3526c53bc651d9b00"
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
