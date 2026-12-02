// Genera los sonidos PROVISIONALES de public/sonidos/*.wav, sintetizados por código (sin licencias de terceros).
// Los definitivos de Freesound van como public/sonidos/<nombre>.mp3 y tienen prioridad (lib/sonidoMotor.ts).
// Uso: node scripts/generar-sonidos.cjs

const fs = require("fs");
const path = require("path");

const FS = 22050; // Hz, mono, 16 bits
const salida = path.join(__dirname, "..", "public", "sonidos");
fs.mkdirSync(salida, { recursive: true });

// Ruido reproducible (mismo resultado en cada ejecución).
let semilla = 7;
const azar = () => {
  semilla = (semilla * 1103515245 + 12345) % 2147483648;
  return (semilla / 2147483648) * 2 - 1;
};

function wav(muestras) {
  const datos = Buffer.alloc(muestras.length * 2);
  muestras.forEach((m, i) => datos.writeInt16LE(Math.round(Math.max(-1, Math.min(1, m)) * 32767), i * 2));
  const cab = Buffer.alloc(44);
  cab.write("RIFF", 0);
  cab.writeUInt32LE(36 + datos.length, 4);
  cab.write("WAVE", 8);
  cab.write("fmt ", 12);
  cab.writeUInt32LE(16, 16);
  cab.writeUInt16LE(1, 20); // PCM
  cab.writeUInt16LE(1, 22); // mono
  cab.writeUInt32LE(FS, 24);
  cab.writeUInt32LE(FS * 2, 28);
  cab.writeUInt16LE(2, 32);
  cab.writeUInt16LE(16, 34);
  cab.write("data", 36);
  cab.writeUInt32LE(datos.length, 40);
  return Buffer.concat([cab, datos]);
}

function vacio(segundos) {
  return new Float64Array(Math.round(segundos * FS));
}

/** Clic metálico: golpe de ruido muy corto más dos resonancias agudas que se apagan rápido. */
function clic(m, inicio, { volumen = 1, tono = 3100 } = {}) {
  const i0 = Math.round(inicio * FS);
  for (let i = 0; i < Math.round(0.09 * FS) && i0 + i < m.length; i++) {
    const t = i / FS;
    const golpe = azar() * Math.exp(-t * 900);
    const metal = (Math.sin(2 * Math.PI * tono * t) + 0.6 * Math.sin(2 * Math.PI * tono * 1.53 * t)) * Math.exp(-t * 60);
    m[i0 + i] += volumen * (0.7 * golpe + 0.35 * metal);
  }
}

function normalizar(m, pico) {
  const max = m.reduce((a, x) => Math.max(a, Math.abs(x)), 0) || 1;
  for (let i = 0; i < m.length; i++) m[i] = (m[i] / max) * pico;
  return m;
}

const sonidos = {
  // Clavija entrando en la toma.
  enchufar() {
    const m = vacio(0.18);
    clic(m, 0, { tono: 3100 });
    clic(m, 0.035, { volumen: 0.5, tono: 2400 });
    return normalizar(m, 0.8);
  },
  // Chasquido al sacar la clavija (también «rebote», más lento y bajo).
  desenchufar() {
    const m = vacio(0.2);
    clic(m, 0, { volumen: 0.6, tono: 1900 });
    clic(m, 0.05, { tono: 1500 });
    return normalizar(m, 0.75);
  },
  // Tono de conexión: 425 Hz, la frecuencia del tono de línea español.
  conexion() {
    const d = 0.45;
    const m = vacio(d);
    for (let i = 0; i < m.length; i++) {
      const t = i / FS;
      const env = Math.min(1, t / 0.02) * Math.min(1, (d - t) / 0.06);
      m[i] = env * (Math.sin(2 * Math.PI * 425 * t) + 0.08 * Math.sin(2 * Math.PI * 850 * t));
    }
    return normalizar(m, 0.45);
  },
  // Timbre suave: dos golpes de campanilla cuando alguien se enchufa a tu party.
  timbre() {
    const m = vacio(1.0);
    for (const [inicio, f] of [[0, 1318.5], [0.18, 1046.5]]) {
      const i0 = Math.round(inicio * FS);
      for (let i = 0; i0 + i < m.length; i++) {
        const t = i / FS;
        const env = Math.min(1, t / 0.004) * Math.exp(-t * 5);
        m[i0 + i] += env * (Math.sin(2 * Math.PI * f * t) + 0.3 * Math.sin(2 * Math.PI * f * 2.76 * t) * Math.exp(-t * 12));
      }
    }
    return normalizar(m, 0.5);
  },
  // Ambiente de sala de operadoras: rumor grave continuo con algún clic lejano. Se repite sin corte.
  ambiente() {
    const d = 8;
    const m = vacio(d);
    let marron = 0;
    for (let i = 0; i < m.length; i++) {
      marron = (marron + 0.02 * azar()) / 1.02; // ruido marrón: grave y suave
      m[i] = marron * 3;
    }
    for (const t of [1.1, 2.9, 3.4, 5.2, 6.8]) clic(m, t, { volumen: 0.08, tono: 2000 + 400 * azar() });
    // Fundido cruzado entre el final y el principio para que el bucle no haga «clic».
    const f = Math.round(0.5 * FS);
    for (let i = 0; i < f; i++) {
      const k = i / f;
      m[i] = m[i] * k + m[m.length - f + i] * (1 - k);
    }
    return normalizar(m.subarray(0, m.length - f), 0.6);
  },
};

for (const [nombre, crear] of Object.entries(sonidos)) {
  const archivo = path.join(salida, `${nombre}.wav`);
  fs.writeFileSync(archivo, wav(crear()));
  console.log(`${archivo} (${fs.statSync(archivo).size} bytes)`);
}
