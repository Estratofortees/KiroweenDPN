---
inclusion: fileMatch
fileMatchPattern: "components/**/*.tsx"
---

# Estilo 1929 — Centralita

Fuente de verdad del diseño: Figma "Centralita — UI"
https://www.figma.com/design/hMGWuVY4NIu6Jkx1GBGhzm

Pantallas (página "Pantallas"): 1 · Tarjeta de abonado, 2 · Tablero en reposo, 3 · Tablero en uso.
Componentes (página "Componentes"): Lámpara, Clavija, Placa, Puesto, Pilotos, Clavija macho, Texturas.
Si algo de este archivo choca con Figma, manda Figma y avisa.

## Colores (usar siempre como variables CSS, nunca hex sueltos)

```css
:root {
  --madera-oscura: #2B1D14;
  --madera-media:  #4A3222;
  --laton-base:    #B0843A;
  --laton-claro:   #D8B46C;
  --laton-oscuro:  #7A5A24;
  --luz-ambar:     #F2B440;
  --luz-apagada:   #22170F;
  --papel:         #F3EAD8;
  --tinta:         #1F1B16;
  --texto-suave:   #D9CCB4;
  --cable-granate: #7A2230;
  --cable-verde:   #2F5D3A;
  --cable-azul:    #1F3A5F;
  --cable-mostaza: #C9A227;
}
```

## Tipografía

- Títulos y placas: Playfair Display (Título/Grande, Título/Placa, Título/Cursiva).
- Tarjeta de abonado (nombre a máquina): Special Elite.
- Texto de interfaz y etiquetas: IBM Plex Sans (Texto/Cuerpo, Texto/Etiqueta).
- Cargar con next/font. Nada de Inter, Roboto ni fuentes del sistema a la vista.

## Reglas del tablero

- 6 líneas en rejilla 3 × 2 que ocupa todo el panel.
- Orden de cada línea, de arriba abajo: placa con nombre → ocupación → lámpara → pilotos → clavija con disco de número.
- Lámpara: `apagada` (sala vacía), `encendida` (hay gente), `hablando` (alguien habla; parpadeo suave ámbar).
- Pilotos: uno por persona en la sala, de 0 a 4.
- Solo se dibuja TU cable. A los demás se les ve por lámparas y pilotos, nunca con cordones.
- En reposo, tu clavija macho está de pie en el pasacables de latón de la repisa, con un halo suave y la etiqueta "Tu cable · arrástralo a una clavija".

## Física del cordón (lib/cuerda.ts)

- Cordón tenso por contrapeso: casi recto con una caída leve, nunca colgando en curva de comba.
- Sale vertical del muelle de la clavija y entra en el pasacables de la repisa; desaparece oscureciéndose bajo el labio de latón.
- Nunca tapa el texto de una placa.
- Capas del trazo: 7 px #5E1823, 5.2 px granate, 3 px #8C2C3B, brillo de 1.2 px y trenzado discontinuo `0.9 1.9`.
- Sombra en dos capas: "contacto" pegada cerca de la clavija (desenfoque pequeño) y "lejana" que se separa y se difumina hacia abajo.

## Luz, materiales y acabados

- Luz única desde arriba a la izquierda: brillos arriba-izquierda, sombras abajo-derecha. Coherente en todo.
- Sensación 2.5D con sombras y degradados; en la app, paralaje sutil. Nada de 3D real.
- Grano/ruido SOLO en madera, cuero y papel. El latón es liso con degradado, sin ruido.
- Esquinas redondeadas de 6 px.
- Sin sellos ni textos decorativos tipo "EN SERVICIO".
- Prohibido el look genérico: sin degradados morados, sin glassmorphism, sin emojis, sin sombras de tarjeta tipo SaaS.

## Accesibilidad

- Todo se puede hacer con teclado: Tab recorre las clavijas, Enter/Espacio enchufa, Escape desenchufa.
- Foco visible: anillo ámbar (`--luz-ambar`) alrededor de la clavija enfocada (variante `foco` en Figma).
- Cada clavija tiene `aria-label` con nombre de sala y número de personas.
- Con `prefers-reduced-motion`: sin balanceo del cordón ni parpadeo; la lámpara "hablando" se muestra fija.
- Contraste mínimo AA en todo el texto.

## Sonido

- Los componentes no reproducen audio directamente: llaman a `onSonido("enchufar" | "desenchufar" | "timbre" | ...)`.
- Archivos en `public/sonidos/`.
