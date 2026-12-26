# Emma's Game

Swim upstream as a river fish — jump over rocks seated on the riverbed, dive under floating logs, leap hole-to-hole across the Frozen River, collect tiers of Fish Food (**Golden** is the best!), enjoy retro chiptune music, and customize your fish in the **River Shop**.

- **Live site:** https://ubertesla.github.io/emmas-game/
- **Debug sandbox:** https://ubertesla.github.io/emmas-game/debug/ (isolated save; adjust money, lives, invincibility, biome, speed, power-ups, and hitboxes)
- **Repository:** https://github.com/UberTesla/emmas-game

## Controls

- **Touch / Mouse:** **Swipe up** or **tap/click** to jump, **swipe down** to dive (works whether you lift or keep your finger down).
- **Keyboard:** `Space`, `↑`, or `W` to jump · `↓` or `S` to dive
- **Pause / Resume:** Click Pause, or press `P` / `Esc`
- **Music:** Click Music, or press `N`
- **Sound:** Click Sound, or press `M`

## Biomes (Smooth Transition Every 50 Points)

- **Pine River** (0+)
- **Frozen River** (50+) — jump out of each open water hole and into the next!
- **Autumn Canyon** (100+)
- **Aurora Rapids** (150+)

## Fish Food & River Shop

- **Classic Flake** (+1), **Berry Pellet** (+3), **Kelp Treat** (+5), and **Golden Fish Food** (+15!)
- **Hats:** Dapper Top Hat, Polka Bow, River Shades, Captain's Cap, and Golden Crown
- **Colors:** Sunburst Koi, Mint Splash, Berry Pop, Midnight Star, and Golden Legend
- **Power-Ups:** Bubble Shield, Magnet Rush, and Golden Frenzy
- **Upgrades:** Bubble Magnet, Golden Luck, Bubble Armor, and Agile Fins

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
