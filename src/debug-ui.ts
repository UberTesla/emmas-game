import type { GameAppHandle } from './app';
import { BIOME_ORDER, type BiomeId } from './game/biomes';

const SHORT_BIOME_LABELS: Record<BiomeId, string> = {
  forest: 'Pine',
  ice: 'Frozen',
  autumn: 'Autumn',
  aurora: 'Aurora',
};

function blurOnPointerClick(button: HTMLButtonElement): void {
  button.addEventListener('click', (event) => {
    if (event.detail > 0) {
      button.blur();
    }
  });
}

function updateRangeProgress(slider: HTMLInputElement): void {
  if (CSS.supports('accent-color', 'auto')) {
    return;
  }
  const min = Number(slider.min) || 0;
  const max = Number(slider.max) || 100;
  const val = Number(slider.value) || min;
  const pct = max > min ? ((val - min) / (max - min)) * 100 : 0;
  slider.style.setProperty('--progress', `${pct}%`);
}

export function mountDebugUI(app: GameAppHandle): void {
  const shell = document.querySelector<HTMLElement>('#game-shell');
  const toggleBtn = document.querySelector<HTMLButtonElement>('#debug-toggle-btn');
  if (!shell || !toggleBtn) {
    throw new Error('Missing #game-shell or #debug-toggle-btn for debug UI.');
  }

  const panel = document.createElement('aside');
  panel.id = 'debug-panel';
  panel.className = 'debug-panel';
  panel.setAttribute('aria-label', 'Debug controls');

  panel.innerHTML = `
    <div class="debug-header">
      <div class="debug-title-group">
        <h2 class="debug-title">Debug Tools</h2>
        <span class="debug-badge">Sandbox</span>
      </div>
      <button id="dbg-close-btn" class="hud-btn debug-close-btn" type="button" aria-label="Close debug panel">
        <svg class="btn-icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="m6 6 12 12M18 6 6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" />
        </svg>
      </button>
    </div>

    <div class="debug-body">
      <section class="debug-section" aria-labelledby="dbg-money-heading">
        <div class="debug-section-head">
          <h3 id="dbg-money-heading">Money (Fish Food)</h3>
          <span id="dbg-food-readout" class="debug-readout">0</span>
        </div>
        <div class="debug-btn-row">
          <button id="dbg-food-sub50" class="debug-btn" type="button">-50</button>
          <button id="dbg-food-add50" class="debug-btn" type="button">+50</button>
          <button id="dbg-food-add250" class="debug-btn" type="button">+250</button>
          <button id="dbg-food-add1000" class="debug-btn" type="button">+1000</button>
        </div>
        <div class="debug-input-row">
          <label for="dbg-food-input" class="debug-field-label">Set balance</label>
          <input id="dbg-food-input" class="debug-number-input" type="number" min="0" max="999999" inputmode="numeric" />
          <button id="dbg-food-set-btn" class="debug-btn debug-btn-accent" type="button">Set</button>
        </div>
        <button id="dbg-unlock-all-btn" class="debug-btn debug-btn-wide" type="button">
          Unlock All Hats, Colors &amp; Upgrades
        </button>
      </section>

      <section class="debug-section" aria-labelledby="dbg-life-heading">
        <div class="debug-section-head">
          <h3 id="dbg-life-heading">Life &amp; Protection</h3>
          <span id="dbg-lives-readout" class="debug-readout">1</span>
        </div>
        <div class="debug-btn-row debug-stepper-row">
          <button id="dbg-lives-dec" class="debug-btn" type="button" aria-label="Decrease lives">-</button>
          <span id="dbg-lives-count" class="debug-stepper-val" aria-live="polite">1</span>
          <button id="dbg-lives-inc" class="debug-btn" type="button" aria-label="Increase lives">+</button>
          <button id="dbg-lives-1" class="debug-btn" type="button">1</button>
          <button id="dbg-lives-3" class="debug-btn" type="button">3</button>
          <button id="dbg-lives-5" class="debug-btn" type="button">5</button>
          <button id="dbg-lives-9" class="debug-btn" type="button">9</button>
        </div>
        <button id="dbg-revive-btn" class="debug-btn debug-btn-wide" type="button" disabled>
          Revive Now
        </button>
        <label class="debug-check-label" for="dbg-invincible">
          <input id="dbg-invincible" class="debug-checkbox" type="checkbox" />
          <span>Invincible (no bonks)</span>
        </label>
        <div class="debug-btn-row">
          <button id="dbg-pu-shield" class="debug-btn" type="button">+Shield</button>
          <button id="dbg-pu-magnet" class="debug-btn" type="button">Magnet</button>
          <button id="dbg-pu-golden" class="debug-btn" type="button">Golden</button>
        </div>
      </section>

      <section class="debug-section" aria-labelledby="dbg-biome-heading">
        <div class="debug-section-head">
          <h3 id="dbg-biome-heading">Biome</h3>
          <span id="dbg-biome-readout" class="debug-readout">Pine</span>
        </div>
        <div class="debug-biome-grid">
          ${BIOME_ORDER.map(
            (biome) =>
              `<button class="debug-btn debug-biome-btn" type="button" data-biome="${biome}" aria-pressed="false">${SHORT_BIOME_LABELS[biome]}</button>`,
          ).join('')}
        </div>
        <div class="debug-check-row">
          <label class="debug-check-label" for="dbg-lock-biome">
            <input id="dbg-lock-biome" class="debug-checkbox" type="checkbox" />
            <span>Lock biome</span>
          </label>
          <label class="debug-check-label" for="dbg-smooth-biome">
            <input id="dbg-smooth-biome" class="debug-checkbox" type="checkbox" checked />
            <span>Smooth transition</span>
          </label>
        </div>
      </section>

      <section class="debug-section" aria-labelledby="dbg-run-heading">
        <div class="debug-section-head">
          <h3 id="dbg-run-heading">Run &amp; Speed</h3>
          <span id="dbg-score-readout" class="debug-readout">Score 0</span>
        </div>
        <div class="debug-btn-row">
          <button id="dbg-score-add10" class="debug-btn" type="button">+10</button>
          <button id="dbg-score-add50" class="debug-btn" type="button">+50</button>
          <button id="dbg-score-reset" class="debug-btn" type="button">Reset</button>
        </div>
        <div class="debug-slider-block">
          <div class="debug-slider-head">
            <label class="debug-check-label" for="dbg-auto-speed">
              <input id="dbg-auto-speed" class="debug-checkbox" type="checkbox" checked />
              <span>Auto speed</span>
            </label>
            <span id="dbg-speed-readout" class="debug-readout">240 px/s</span>
          </div>
          <label class="visually-hidden" for="dbg-speed-range">Manual river speed in pixels per second</label>
          <input id="dbg-speed-range" class="debug-range" type="range" min="160" max="720" step="10" value="240" />
        </div>
      </section>

      <section class="debug-section" aria-labelledby="dbg-world-heading">
        <div class="debug-section-head">
          <h3 id="dbg-world-heading">World &amp; Save</h3>
        </div>
        <div class="debug-btn-row">
          <button id="dbg-spawn-golden" class="debug-btn" type="button">Spawn Golden</button>
          <button id="dbg-clear-obs" class="debug-btn" type="button">Clear Obstacles</button>
        </div>
        <label class="debug-check-label" for="dbg-hitboxes">
          <input id="dbg-hitboxes" class="debug-checkbox" type="checkbox" />
          <span>Show hitboxes</span>
        </label>
        <p class="debug-note">Sandbox save — main game untouched</p>
        <div class="debug-btn-row">
          <button id="dbg-reset-save" class="debug-btn" type="button">Reset Save</button>
          <button id="dbg-copy-save" class="debug-btn" type="button">Copy Main Save</button>
          <a href="../" class="debug-btn debug-link-btn">Main Game</a>
        </div>
      </section>
    </div>
  `;

  shell.appendChild(panel);

  const requireEl = <T extends HTMLElement>(selector: string): T => {
    const el = panel.querySelector<T>(selector);
    if (!el) throw new Error(`Missing debug element: ${selector}`);
    return el;
  };

  const closeBtn = requireEl<HTMLButtonElement>('#dbg-close-btn');
  const foodReadout = requireEl<HTMLElement>('#dbg-food-readout');
  const foodInput = requireEl<HTMLInputElement>('#dbg-food-input');
  const foodSetBtn = requireEl<HTMLButtonElement>('#dbg-food-set-btn');
  const livesReadout = requireEl<HTMLElement>('#dbg-lives-readout');
  const livesCount = requireEl<HTMLElement>('#dbg-lives-count');
  const reviveBtn = requireEl<HTMLButtonElement>('#dbg-revive-btn');
  const invincibleCheck = requireEl<HTMLInputElement>('#dbg-invincible');
  const biomeReadout = requireEl<HTMLElement>('#dbg-biome-readout');
  const biomeButtons = Array.from(panel.querySelectorAll<HTMLButtonElement>('.debug-biome-btn'));
  const lockBiomeCheck = requireEl<HTMLInputElement>('#dbg-lock-biome');
  const smoothBiomeCheck = requireEl<HTMLInputElement>('#dbg-smooth-biome');
  const scoreReadout = requireEl<HTMLElement>('#dbg-score-readout');
  const autoSpeedCheck = requireEl<HTMLInputElement>('#dbg-auto-speed');
  const speedRange = requireEl<HTMLInputElement>('#dbg-speed-range');
  const speedReadout = requireEl<HTMLElement>('#dbg-speed-readout');
  const hitboxesCheck = requireEl<HTMLInputElement>('#dbg-hitboxes');

  const wideQuery = window.matchMedia('(min-width: 900px)');
  let isOpen = wideQuery.matches;
  let lastPhaseSeen = app.state.phase;

  const setOpen = (open: boolean): void => {
    isOpen = open;
    panel.hidden = !open;
    toggleBtn.setAttribute('aria-expanded', String(open));
    toggleBtn.setAttribute('aria-controls', 'debug-panel');
  };

  setOpen(isOpen);

  toggleBtn.addEventListener('click', (event) => {
    setOpen(!isOpen);
    if (event.detail > 0) toggleBtn.blur();
  });

  closeBtn.addEventListener('click', (event) => {
    setOpen(false);
    if (event.detail > 0) closeBtn.blur();
  });

  // Stop canvas gestures from seeing pointer interactions inside the drawer.
  panel.addEventListener('pointerdown', (event) => event.stopPropagation());
  panel.addEventListener('pointermove', (event) => event.stopPropagation());
  panel.addEventListener('pointerup', (event) => event.stopPropagation());

  // Blur all debug buttons after mouse/touch click so Space jumps immediately.
  panel.querySelectorAll<HTMLButtonElement>('button').forEach(blurOnPointerClick);

  // Money controls
  requireEl<HTMLButtonElement>('#dbg-food-sub50').addEventListener('click', () => app.adjustFood(-50));
  requireEl<HTMLButtonElement>('#dbg-food-add50').addEventListener('click', () => app.adjustFood(50));
  requireEl<HTMLButtonElement>('#dbg-food-add250').addEventListener('click', () => app.adjustFood(250));
  requireEl<HTMLButtonElement>('#dbg-food-add1000').addEventListener('click', () => app.adjustFood(1000));

  const commitFoodInput = (): void => {
    const parsed = Number.parseInt(foodInput.value, 10);
    if (Number.isFinite(parsed)) {
      app.setFood(parsed);
    }
  };
  foodSetBtn.addEventListener('click', commitFoodInput);
  foodInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      commitFoodInput();
      foodInput.blur();
    }
  });
  requireEl<HTMLButtonElement>('#dbg-unlock-all-btn').addEventListener('click', () => app.unlockAll());

  // Life & Protection controls
  requireEl<HTMLButtonElement>('#dbg-lives-dec').addEventListener('click', () => {
    const base = app.state.phase === 'title' ? app.state.startingLives : app.state.lives;
    app.setLives(Math.max(1, base - 1));
  });
  requireEl<HTMLButtonElement>('#dbg-lives-inc').addEventListener('click', () => {
    const base = app.state.phase === 'title' ? app.state.startingLives : app.state.lives;
    app.setLives(Math.min(99, base + 1));
  });
  for (const preset of [1, 3, 5, 9] as const) {
    requireEl<HTMLButtonElement>(`#dbg-lives-${preset}`).addEventListener('click', () => app.setLives(preset));
  }
  reviveBtn.addEventListener('click', () => app.revive());
  invincibleCheck.addEventListener('change', () => app.setInvincible(invincibleCheck.checked));
  requireEl<HTMLButtonElement>('#dbg-pu-shield').addEventListener('click', () => app.triggerPowerUp('shield'));
  requireEl<HTMLButtonElement>('#dbg-pu-magnet').addEventListener('click', () => app.triggerPowerUp('magnet_boost'));
  requireEl<HTMLButtonElement>('#dbg-pu-golden').addEventListener('click', () => app.triggerPowerUp('golden_frenzy'));

  // Biome controls
  biomeButtons.forEach((btn) => {
    const biome = btn.dataset.biome as BiomeId;
    btn.addEventListener('click', () => app.selectBiome(biome, smoothBiomeCheck.checked));
  });
  lockBiomeCheck.addEventListener('change', () => app.setBiomeLocked(lockBiomeCheck.checked));

  // Run & Speed controls
  requireEl<HTMLButtonElement>('#dbg-score-add10').addEventListener('click', () => app.setScore(app.state.score + 10));
  requireEl<HTMLButtonElement>('#dbg-score-add50').addEventListener('click', () => app.setScore(app.state.score + 50));
  requireEl<HTMLButtonElement>('#dbg-score-reset').addEventListener('click', () => app.setScore(0));

  autoSpeedCheck.addEventListener('change', () => {
    if (autoSpeedCheck.checked) {
      app.setSpeedOverride(null);
    } else {
      app.setSpeedOverride(Number(speedRange.value));
    }
  });
  speedRange.addEventListener('input', () => {
    autoSpeedCheck.checked = false;
    updateRangeProgress(speedRange);
    app.setSpeedOverride(Number(speedRange.value));
  });

  // World & Save controls
  requireEl<HTMLButtonElement>('#dbg-spawn-golden').addEventListener('click', () => app.spawnGoldenBurst());
  requireEl<HTMLButtonElement>('#dbg-clear-obs').addEventListener('click', () => app.clearObstacles());
  hitboxesCheck.addEventListener('change', () => app.setShowHitboxes(hitboxesCheck.checked));
  requireEl<HTMLButtonElement>('#dbg-reset-save').addEventListener('click', () => app.resetDebugProfile());
  requireEl<HTMLButtonElement>('#dbg-copy-save').addEventListener('click', () => app.copyMainProfile());

  app.subscribe(() => {
    const st = app.state;
    const profile = app.getProfile();

    // Auto-collapse drawer on narrow viewports when entering play so swipe space stays open.
    if (st.phase === 'playing' && lastPhaseSeen !== 'playing' && !wideQuery.matches && isOpen) {
      setOpen(false);
    }
    lastPhaseSeen = st.phase;

    foodReadout.textContent = String(profile.food);
    if (document.activeElement !== foodInput) {
      foodInput.value = String(profile.food);
    }

    const displayLives = st.phase === 'title' ? st.startingLives : st.lives;
    livesReadout.textContent = st.debugInvincible ? '∞' : String(displayLives);
    livesCount.textContent = String(displayLives);
    reviveBtn.disabled = st.phase !== 'gameover';
    invincibleCheck.checked = st.debugInvincible;

    biomeReadout.textContent = SHORT_BIOME_LABELS[st.biome];
    biomeButtons.forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.biome === st.biome));
    });
    lockBiomeCheck.checked = st.biomeLocked;

    scoreReadout.textContent = `Score ${st.score}`;
    autoSpeedCheck.checked = st.debugSpeedOverride === null;
    const currentSpeed = Math.round(st.debugSpeedOverride ?? st.riverSpeed);
    speedReadout.textContent =
      st.debugSpeedOverride === null ? `${currentSpeed} px/s (auto)` : `${currentSpeed} px/s`;
    if (document.activeElement !== speedRange) {
      speedRange.value = String(Math.max(160, Math.min(720, currentSpeed)));
      updateRangeProgress(speedRange);
    }

    hitboxesCheck.checked = st.debugShowHitboxes;
  });
}
