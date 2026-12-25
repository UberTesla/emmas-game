# Emma's Game

Swim upstream as a river fish — jump over logs and mossy boulders, and dive under towering logjams and overhanging rocks.

- **Live site:** https://ubertesla.github.io/emmas-game/
- **Repository:** https://github.com/UberTesla/emmas-game

## Controls

- **Touch / Mouse:** Keep your finger or button down — **swipe up** to jump, **swipe down** to dive (you can switch directions without lifting). **Tap/click** also jumps.
- **Keyboard:** `Space`, `↑`, or `W` to jump · `↓` or `S` to dive
- **Pause / Resume:** Click Pause, or press `P` / `Esc`
- **Sound:** Click Sound, or press `M`

## Development

```bash
npm install
npm run dev
```

## Checks & Build

```bash
npm run typecheck
npm test
npm run build
```

Pushing to `main` automatically runs typechecking, unit tests, and the Vite build, then deploys `./dist` to GitHub Pages.
