# Estructura

```
app/
  page.tsx
  api/
    token/
    tablero/
    operadora/
components/
  Tablero, Clavija, Cable, Lampara, TarjetaAbonado
  visual/          piezas de aspecto
styles/
  tokens.css
lib/
  tipos.ts, cuerda.ts, centralita.ts, party.ts
config/
  lineas.ts
public/
  sonidos/
docs/
  kiro-log.md
```

## Convenciones

- Componentes React en PascalCase (`Tablero.tsx`). Utilidades y módulos en camelCase (`cuerda.ts`).
- Nombres de dominio en español: `linea`, `abonado`, `clavija`, `cable`, `enchufar`, `desenchufar`.
- `components/` contiene comportamiento. Las piezas puramente de aspecto van en `components/visual/`.
- Colores, tipografías y medidas se definen en `styles/tokens.css`, no en los componentes.
- Los tipos compartidos están en `lib/tipos.ts`. Las líneas (parties disponibles) se declaran en `config/lineas.ts`.
- `docs/kiro-log.md` registra cómo se ha usado Kiro durante el desarrollo.
