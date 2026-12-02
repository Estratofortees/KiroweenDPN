# Centralita

Salas de voz con la interfaz de una centralita telefónica manual de los años 20. Para entrar en una *party* enchufas tu cable en su clavija; para salir, lo desenchufas. No hay botones de «unirse» ni listas de canales: todo lo hace el tablero.

Proyecto para **Kiroween 2026**, categoría *Resurrection*. Es un homenaje a las operadoras que conectaban a mano las llamadas de Madrid desde el edificio de Telefónica de la Gran Vía, y a las *party lines*, las líneas compartidas en las que cualquiera podía descolgar y unirse a la conversación.

## Qué hace

- **Tarjeta de abonado:** escribes tu nombre y eliges el color de tu cable.
- **Tablero de 6 líneas:** cada clavija es una sala de voz real de LiveKit, con un máximo de 4 abonados.
- **Enchufar = entrar:** arrastras el cable (o usas Tab y Enter) hasta una clavija y entras en la sala con tu micrófono. Si lo sueltas lejos, el cable vuelve a la repisa con un muelle.
- **Cambiar de línea en un gesto:** enchufarte en otra clavija te saca de la anterior.
- **Lámparas y pilotos en vivo:** la lámpara está apagada si la sala está vacía, encendida si hay gente y parpadea si alguien habla. Un piloto por abonado, del color de su cable. Lo ves también en las líneas en las que no estás.
- **«Comunica»:** si la línea está llena, el micrófono no está disponible o falla la red, el cable vuelve, suena el tono y la lámpara da tres destellos.
- **Sonido:** clic al enchufar, tono de conexión, chasquido al desenchufar, timbre cuando alguien entra en tu party y ambiente de sala que se puede apagar.
- **Teclado:** Tab recorre las clavijas, Enter o Espacio enchufa y Escape desenchufa.

## Cómo funciona

Una sola app Next.js y LiveKit Cloud para el audio. No hay base de datos.

- Cada navegador abre **dos conexiones**: la sala `centralita` (solo datos) para ver todo el tablero en tiempo real, y la sala de la party (audio) mientras el cable está enchufado.
- `POST /api/token` valida la petición, comprueba que la party no está llena y firma un token de 10 minutos. El secreto de LiveKit no sale nunca del servidor.
- `GET /api/tablero` consulta a LiveKit quién hay en cada sala. El navegador la llama cada 5 segundos para corregir cualquier mensaje perdido.

Los detalles están en `.kiro/steering/livekit.md` y en las specs de `.kiro/specs/`.

## Ejecutarlo en local

Necesitas Node.js 20 o superior.

```bash
npm install
cp .env.example .env.local   # en Windows: copy .env.example .env.local
```

Rellena `.env.local` con una de estas dos opciones:

- **LiveKit Cloud** (gratis, plan Build): crea un proyecto, ve a *Settings → API Keys* y copia la URL (`wss://…livekit.cloud`), la clave y el secreto en `LIVEKIT_URL`, `LIVEKIT_API_KEY` y `LIVEKIT_API_SECRET`.
- **Servidor local:** instala [`livekit-server`](https://docs.livekit.io/home/self-hosting/local/) y arráncalo con `livekit-server --dev`. Después usa `LIVEKIT_URL=ws://localhost:7880`, `LIVEKIT_API_KEY=devkey` y `LIVEKIT_API_SECRET=secret`.

Comandos:

```bash
npm run dev        # http://localhost:3000
npm test           # tests de Vitest (lógica de lib/)
npm run build      # build de producción
npm run test:e2e   # tests de Playwright con el Chrome del equipo (no conectan con LiveKit)
```

### Probar la voz entre varias personas

1. Abre http://localhost:3000 en dos o más navegadores o pestañas. **Usa auriculares** si están en el mismo ordenador, para que no haya eco.
2. En cada uno, escribe un nombre distinto y acepta el permiso del micrófono cuando lo pida.
3. Enchufa dos de ellos en la misma línea: os oís y la lámpara parpadea cuando alguien habla.
4. Desde un tercer navegador que no esté en esa línea, comprueba que ves 2 pilotos con los colores de sus cables.
5. Desenchufa uno: su piloto se apaga en los demás en menos de 5 segundos.
6. Con 4 abonados en una línea, un quinto que intente enchufarse recibe «comunica» y su cable vuelve a la repisa.

Al terminar, cierra las pestañas: la sala `centralita` también gasta minutos del plan gratuito.

## Despliegue en Vercel

1. Importa el repositorio de GitHub en Vercel (framework: Next.js, sin cambiar nada más).
2. En *Project Settings → Environment Variables*, añade `LIVEKIT_URL`, `LIVEKIT_API_KEY` y `LIVEKIT_API_SECRET` para *Production* y *Preview*.
3. Cada push a `main` despliega solo.

## Cómo usamos Kiro

Todo el código se ha generado con Kiro. La carpeta `.kiro/` lo documenta:

- **Steering** (`.kiro/steering/`): producto, stack, estructura, estilo de 1929, reglas de Figma a código, el contrato compartido `lib/tipos.ts` y lo aprendido de LiveKit en la prueba técnica.
- **Specs** (`.kiro/specs/`): `tablero-cable`, `aspecto-centralita` y `voz-y-presencia`, cada una con requisitos, diseño y tareas.
- **Hooks** (`.kiro/hooks/`): el diario de Kiro, que añade una entrada a `docs/kiro-log.md` al terminar cada tarea.
- **Diario:** `docs/kiro-log.md`.

## Créditos

**Tipografías** (de Google Fonts, guardadas en `public/fuentes/` y cargadas con `next/font/local`):

- [Playfair Display](https://fonts.google.com/specimen/Playfair+Display), de Claus Eggers Sørensen. SIL Open Font License 1.1.
- [Special Elite](https://fonts.google.com/specimen/Special+Elite), de Astigmatic. Apache License 2.0.
- [IBM Plex Sans](https://fonts.google.com/specimen/IBM+Plex+Sans), de IBM. SIL Open Font License 1.1.

**Sonidos:** los de `public/sonidos/*.wav` son provisionales y están sintetizados por código con `scripts/generar-sonidos.cjs` (sin material de terceros). Los definitivos de Freesound se guardan como `public/sonidos/<nombre>.mp3` (`enchufar`, `desenchufar`, `conexion`, `timbre`, `ambiente`) y tienen prioridad sobre los `.wav`. Añade aquí el enlace, el autor y la licencia de cada uno.

**Imágenes:** las piezas del tablero (`public/figma/`) son diseño propio hecho en Figma. No usamos fotos con derechos, ni el nombre o la estética de ninguna serie, ni el logo de Telefónica.

## Licencia

[MIT](LICENSE).
