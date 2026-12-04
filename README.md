# Centralita

Voice rooms whose interface is a 1920s manual telephone switchboard. To join a *party* you plug your cable into its socket; to leave, you unplug it. There are no "join" buttons or channel lists: the switchboard does everything.

Project for **Kiroween 2026**, *Resurrection* category. It pays tribute to the operators who connected Madrid's calls by hand from the Telefónica building on Gran Vía, and to *party lines*, the shared lines where anyone could pick up and join the conversation.

## What it does

- **Subscriber card:** you type your name and choose the colour of your cable.
- **6-line switchboard:** each socket is a real LiveKit voice room, with a maximum of 4 members.
- **Plug in = join:** you drag the cable (or use Tab and Enter) to a socket and join the room with your microphone. If you drop it far away, the cable springs back to the shelf.
- **Switch lines in one move:** plugging into another socket takes you out of the previous one.
- **Live lamps and pilot lights:** the lamp is off if the room is empty, on if there are people, and it flickers when someone is talking. One pilot light per member, in the colour of their cable. You also see this on the lines you are not in.
- **"Line busy":** if the line is full, the microphone is unavailable or the network fails, the cable springs back, the tone plays and the lamp flashes three times.
- **Sound:** a click when plugging in, a connection tone, a snap when unplugging, a bell when someone joins your party, and room ambience that can be turned off.
- **Keyboard:** Tab moves through the sockets, Enter or Space plugs in and Escape unplugs.

## How it works

A single Next.js app and LiveKit Cloud for audio. There is no database.

- Each browser opens **two connections**: the `centralita` room (data only) to see the whole switchboard in real time, and the party room (audio) while the cable is plugged in.
- `POST /api/token` validates the request, checks that the party is not full and signs a 10-minute token. The LiveKit secret never leaves the server.
- `GET /api/tablero` asks LiveKit who is in each room. The browser calls it every 5 seconds to correct any lost message.

The details are in `.kiro/steering/livekit.md` and in the specs under `.kiro/specs/`.

## Running it on web

Easiest way to run the project, just visit:
https://kiroween-centralita-dpn.vercel.app/

## Running it locally

You need Node.js 20 or later.

```bash
npm install
cp .env.example .env.local   # on Windows: copy .env.example .env.local
```

Fill in `.env.local` with one of these two options:

- **LiveKit Cloud** (free, Build plan): create a project, go to *Settings → API Keys* and copy the URL (`wss://…livekit.cloud`), the key and the secret into `LIVEKIT_URL`, `LIVEKIT_API_KEY` and `LIVEKIT_API_SECRET`.
- **Local server:** install [`livekit-server`](https://docs.livekit.io/home/self-hosting/local/) and start it with `livekit-server --dev`. Then use `LIVEKIT_URL=ws://localhost:7880`, `LIVEKIT_API_KEY=devkey` and `LIVEKIT_API_SECRET=secret`.

Commands:

```bash
npm run dev        # http://localhost:3000
npm test           # Vitest tests (lib/ logic)
npm run build      # production build
npm run test:e2e   # Playwright tests with the machine's Chrome (they do not connect to LiveKit)
```

### Testing voice between several people

1. Open http://localhost:3000 in two or more browsers or tabs. **Use headphones** if they are on the same computer, to avoid echo.
2. In each one, type a different name and accept the microphone permission when asked.
3. Plug two of them into the same line: you hear each other and the lamp flickers when someone talks.
4. From a third browser that is not on that line, check that you see 2 pilot lights in the colours of their cables.
5. Unplug one: their pilot light goes out for the others in less than 5 seconds.
6. With 4 members on a line, a fifth one trying to plug in gets "line busy" and their cable springs back to the shelf.

When you finish, close the tabs: the `centralita` room also uses minutes from the free plan.

## Deploying to Vercel

1. Import the GitHub repository into Vercel (framework: Next.js, change nothing else).
2. In *Project Settings → Environment Variables*, add `LIVEKIT_URL`, `LIVEKIT_API_KEY` and `LIVEKIT_API_SECRET` for *Production* and *Preview*.
3. Every push to `main` deploys automatically.

## How we used Kiro

All the code was generated with Kiro. The `.kiro/` folder documents it:

- **Steering** (`.kiro/steering/`): product, stack, structure, 1929 style, Figma-to-code rules, the shared contract `lib/tipos.ts` and what we learned about LiveKit in the technical spike.
- **Specs** (`.kiro/specs/`): `tablero-cable`, `aspecto-centralita` and `voz-y-presencia`, each with requirements, design and tasks.
- **Hooks** (`.kiro/hooks/`):
  - `diario-de-kiro.json`: when a spec task finishes, Kiro adds an entry to `docs/kiro-log.md`.
  - `tests-al-guardar.json`: when a `.ts` file in `lib/` or `config/` is saved, Kiro runs the Vitest tests and fixes whatever broke before carrying on. It does not run the Playwright tests, which take several minutes.
- **MCP** (`.kiro/settings/mcp.json`): the [Playwright MCP server](https://github.com/microsoft/playwright-mcp), pinned to version 0.0.86 and using the machine's Chrome. Kiro used it to drive the deployed app on Vercel from the chat: it filled in the subscriber card, dragged the cable into socket 01, checked that it joined the LiveKit room, unplugged with Escape and saved the screenshots in `docs/capturas/mcp/`. It also caught that the new tab icon did not load in the browser (an XML comment with a double hyphen), which the build did not report.
- **Powers:** the Figma power read the "Centralita — UI" Figma file (screens, components and node ids). That inventory is in `.kiro/steering/estilo-1929.md`, and the pieces exported from Figma are in `public/figma/`. The file's colour variables could not be read through the API, so the colours were written into the steering by hand.
- **Journal:** `docs/kiro-log.md`.

## Credits

**Fonts** (from Google Fonts, stored in `public/fuentes/` and loaded with `next/font/local`):

- [Playfair Display](https://fonts.google.com/specimen/Playfair+Display), by Claus Eggers Sørensen. SIL Open Font License 1.1.
- [Special Elite](https://fonts.google.com/specimen/Special+Elite), by Astigmatic. Apache License 2.0.
- [IBM Plex Sans](https://fonts.google.com/specimen/IBM+Plex+Sans), by IBM. SIL Open Font License 1.1.

**Sounds** (`public/sonidos/`):

- `enchufarv2.wav`: the click when plugging in.
- `desenchufar.wav`, `conexion.wav`, `timbre.wav` and `ambiente.wav`: synthesised in code with `scripts/generar-sonidos.cjs`, with no third-party material. The connection tone uses 425 Hz, the frequency of the Spanish dial tone.

**Images:**

- **Switchboard background** (`public/figma/fondos/tablero-sala.png`): an imagined operators' room in 1920s Madrid, generated by the team with ChatGPT (OpenAI image generation). It is not a historical photograph. It is shown behind the switchboard with a dark veil (`--velo-fondo-sala` in `styles/tokens.css`).
- **Switchboard pieces** (the rest of `public/figma/`): our own design made in Figma.
- We do not use copyrighted photos, the name or look of any series, or the Telefónica logo.

## License

[MIT](LICENSE).