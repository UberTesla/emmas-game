# Emma's Game

Swim upstream as a river fish and jump over drifting logs and mossy river rocks.

- **Live site:** https://ubertesla.github.io/emmas-game/
- **Repository:** https://github.com/UberTesla/emmas-game

## Controls

- **Jump:** Tap/click the river, or press `Space`, `↑`, or `W` (hold briefly for a higher leap)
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
