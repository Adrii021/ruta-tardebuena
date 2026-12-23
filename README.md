# Ruta de Tardebuena

Web app para votar los bares de la ruta. El ranking se abre el 24/12/2026 a las 18:00.

**Web:** https://adrii021.github.io/ruta-tardebuena/
**Ranking de ejemplo:** https://adrii021.github.io/ruta-tardebuena/?demo&abierto

GitHub Pages sirve la carpeta `docs`. Los votos se guardan en Firebase.

## Conectar Firebase

1. Crea un proyecto en https://console.firebase.google.com (Google Analytics no hace falta).
2. **Authentication** → Comenzar → Método de acceso → activa **Anónimo**.
3. **Firestore Database** → Crear base de datos → región europea → modo de producción.
4. En Firestore, pestaña **Reglas**: borra lo que haya, pega todo `firestore.rules` y pulsa **Publicar**.
5. **Configuración del proyecto** → Tus apps → `</>` → registra la app y copia los valores de `firebaseConfig` en `docs/config.js`.

Los datos de `firebaseConfig` son públicos por diseño: lo que protege los votos son las reglas.

## Comprobarla

- Vota desde dos móviles y mira que aparecen los dos votos en la colección `votos`.
- Comprueba que el ranking sale cerrado.
- Borra después la colección `votos` para empezar de cero.

## Cambiar algo

- **Bares:** `docs/config.js` y la lista de `firestore.rules`.
- **Hora:** `APERTURA` en `docs/config.js` y `rankingAbierto()` en `firestore.rules` (en UTC, una hora menos).

Si tocas las reglas, vuelve a publicarlas en Firebase. Los móviles cogen los cambios de la web la segunda vez que la abren.
