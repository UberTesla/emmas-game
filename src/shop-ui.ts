import {
  ACCESSORY_LIST,
  FISH_SKIN_LIST,
  POWER_UP_LIST,
  UPGRADE_LIST,
  buyOrEquipAccessory,
  buyOrEquipSkin,
  buyPowerUp,
  buyUpgrade,
  getUpgradeCost,
  type AccessoryId,
  type FishSkinId,
  type PlayerProfile,
  type PowerUpKind,
  type UpgradeId,
} from './game/catalog';

const FOOD_STAR_SVG = `<svg class="cost-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5 14.9 8.4l6.5.9-4.7 4.6 1.1 6.5L12 17.3l-5.8 3.1 1.1-6.5L2.6 9.3l6.5-.9Z" fill="#f5b82e" stroke="#854f08" stroke-width="1.6" stroke-linejoin="round"/></svg>`;

function accessoryPreviewSvg(id: AccessoryId): string {
  switch (id) {
    case 'top_hat':
      return `<svg viewBox="0 0 64 48" aria-hidden="true">
        <ellipse cx="32" cy="36" rx="22" ry="5.5" fill="#1f2328" stroke="#0d1013" stroke-width="2"/>
        <path d="M19 35 L17 9 Q32 4 47 9 L45 35 Z" fill="#272c33" stroke="#0d1013" stroke-width="2" stroke-linejoin="round"/>
        <path d="M23 32 L22 11 L28 10 L29 32 Z" fill="rgba(255,255,255,0.16)"/>
        <rect x="18.6" y="25" width="26.8" height="7" fill="#cf4934" stroke="#6d1b10" stroke-width="1.2"/>
        <rect x="27" y="26" width="10" height="5" fill="none" stroke="#ffd152" stroke-width="2.1"/>
      </svg>`;
    case 'bow':
      return `<svg viewBox="0 0 64 48" aria-hidden="true">
        <path d="M32 24 C14 6 8 36 32 26 C56 36 50 6 32 24 Z" fill="#eb5d86" stroke="#6e1934" stroke-width="2"/>
        <circle cx="20" cy="20" r="2.6" fill="#fff5f7"/>
        <circle cx="44" cy="20" r="2.6" fill="#fff5f7"/>
        <circle cx="32" cy="25" r="5.5" fill="#f57da0" stroke="#6e1934" stroke-width="2"/>
      </svg>`;
    case 'shades':
      return `<svg viewBox="0 0 64 48" aria-hidden="true">
        <path d="M10 21 H54" stroke="#181e24" stroke-width="3.5" stroke-linecap="round"/>
        <rect x="10" y="17" width="19" height="14" rx="4" fill="#181e24" stroke="#0c1014" stroke-width="1.8"/>
        <rect x="35" y="17" width="19" height="14" rx="4" fill="#181e24" stroke="#0c1014" stroke-width="1.8"/>
        <path d="M15 27 L22 19 M40 27 L47 19" stroke="#8ad8fa" stroke-width="2.4" stroke-linecap="round"/>
      </svg>`;
    case 'captain':
      return `<svg viewBox="0 0 64 48" aria-hidden="true">
        <ellipse cx="32" cy="35" rx="18" ry="5" fill="#1c2b45" stroke="#0d1526" stroke-width="1.8"/>
        <path d="M16 32 L12 18 Q32 8 52 18 L48 32 Z" fill="#f8f9fa" stroke="#1c2b45" stroke-width="2"/>
        <rect x="15.5" y="27" width="33" height="6" fill="#1c2b45"/>
        <circle cx="32" cy="20" r="4.5" fill="#ffd152" stroke="#805308" stroke-width="1.4"/>
      </svg>`;
    case 'crown':
      return `<svg viewBox="0 0 64 48" aria-hidden="true">
        <path d="M14 35 L11 13 L24 24 L32 8 L40 24 L53 13 L50 35 Z" fill="#ffcc33" stroke="#6e4200" stroke-width="2" stroke-linejoin="round"/>
        <circle cx="32" cy="28" r="3.6" fill="#df3b57"/>
        <circle cx="21" cy="29" r="2.6" fill="#29b6c4"/>
        <circle cx="43" cy="29" r="2.6" fill="#29b6c4"/>
      </svg>`;
    default:
      return `<svg viewBox="0 0 64 48" aria-hidden="true">
        <circle cx="32" cy="24" r="14" fill="none" stroke="#8a9da1" stroke-width="2.5" stroke-dasharray="5 5"/>
        <path d="M24 24 H40" stroke="#8a9da1" stroke-width="2.5" stroke-linecap="round"/>
      </svg>`;
  }
}

function skinPreviewSvg(id: FishSkinId): string {
  const def = FISH_SKIN_LIST.find((s) => s.id === id) ?? FISH_SKIN_LIST[0];
  const p = def.palette;
  return `<svg viewBox="0 0 64 44" aria-hidden="true">
    <path d="M18 22 L6 12 L9 22 L6 32 Z" fill="${p.tail}" stroke="${p.stroke}" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M24 12 Q32 4 38 12 Z" fill="${p.fin}" stroke="${p.stroke}" stroke-width="1.4" stroke-linejoin="round"/>
    <ellipse cx="36" cy="22" rx="19" ry="11" fill="${p.mid}" stroke="${p.stroke}" stroke-width="1.8"/>
    <ellipse cx="38" cy="26" rx="12" ry="4.5" fill="${p.belly}"/>
    <circle cx="46" cy="19" r="3.2" fill="#fffaf2" stroke="${p.stroke}" stroke-width="1.2"/>
    <circle cx="47" cy="19" r="1.5" fill="#222"/>
    ${p.sparkle ? '<circle cx="28" cy="17" r="1.8" fill="#fff8c4"/><circle cx="34" cy="14" r="1.4" fill="#fff8c4"/>' : ''}
  </svg>`;
}

function powerUpPreviewSvg(id: PowerUpKind): string {
  if (id === 'shield') {
    return `<svg viewBox="0 0 48 48" aria-hidden="true">
      <circle cx="24" cy="24" r="18" fill="rgba(130,232,255,0.4)" stroke="#1d7a86" stroke-width="2"/>
      <path d="M24 11 L35 16 Q35 30 24 37 Q13 30 13 16 Z" fill="#e8fbff" stroke="#125a70" stroke-width="2"/>
    </svg>`;
  }
  if (id === 'magnet_boost') {
    return `<svg viewBox="0 0 48 48" aria-hidden="true">
      <circle cx="24" cy="24" r="18" fill="rgba(255,168,160,0.34)" stroke="#b84a25" stroke-width="2"/>
      <path d="M16 16 V26 A8 8 0 0 0 32 26 V16" fill="none" stroke="#cf3a3a" stroke-width="5.5" stroke-linecap="butt"/>
      <path d="M16 14 V19 M32 14 V19" stroke="#eef2f5" stroke-width="5.5"/>
    </svg>`;
  }
  return `<svg viewBox="0 0 48 48" aria-hidden="true">
    <circle cx="24" cy="24" r="18" fill="rgba(255,224,102,0.4)" stroke="#9a6708" stroke-width="2"/>
    <path d="M24 10 27.6 18.2l8.9.9-6.6 6 1.9 8.7L24 29.2l-7.8 4.6 1.9-8.7-6.6-6 8.9-.9Z" fill="#ffd13a" stroke="#734100" stroke-width="1.8" stroke-linejoin="round"/>
  </svg>`;
}

function upgradePreviewSvg(id: UpgradeId): string {
  if (id === 'magnet') return powerUpPreviewSvg('magnet_boost');
  if (id === 'goldenLuck') return powerUpPreviewSvg('golden_frenzy');
  if (id === 'shieldStart') return powerUpPreviewSvg('shield');
  return `<svg viewBox="0 0 48 48" aria-hidden="true">
    <circle cx="24" cy="24" r="18" fill="rgba(96,204,174,0.28)" stroke="#1d7a6f" stroke-width="2"/>
    <path d="M13 30 Q24 10 37 22 Q24 26 13 30 Z" fill="#f0823c" stroke="#6d2610" stroke-width="1.8"/>
    <path d="M16 33 Q26 24 36 30" fill="none" stroke="#1d7a6f" stroke-width="2.2" stroke-linecap="round"/>
  </svg>`;
}

export interface ShopCallbacks {
  getProfile: () => PlayerProfile;
  onProfileChanged: (purchased: boolean) => void;
}

export class ShopUI {
  private readonly dialog: HTMLDialogElement;
  private readonly balanceEl: HTMLElement;
  private readonly tabs: HTMLButtonElement[];
  private readonly panels: HTMLElement[];
  private readonly hatsGrid: HTMLElement;
  private readonly colorsGrid: HTMLElement;
  private readonly powerUpsGrid: HTMLElement;
  private readonly upgradesGrid: HTMLElement;
  private readonly callbacks: ShopCallbacks;

  constructor(dialog: HTMLDialogElement, callbacks: ShopCallbacks) {
    this.dialog = dialog;
    this.callbacks = callbacks;

    this.balanceEl = this.requireEl('#shop-balance');
    this.hatsGrid = this.requireEl('#shop-hats-grid');
    this.colorsGrid = this.requireEl('#shop-colors-grid');
    this.powerUpsGrid = this.requireEl('#shop-powerups-grid');
    this.upgradesGrid = this.requireEl('#shop-upgrades-grid');

    this.tabs = Array.from(dialog.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
    this.panels = Array.from(dialog.querySelectorAll<HTMLElement>('[role="tabpanel"]'));

    this.bindEvents();
    this.render();
  }

  open(): void {
    this.render();
    if (!this.dialog.open) {
      this.dialog.showModal();
    }
  }

  close(): void {
    if (this.dialog.open) {
      this.dialog.close();
    }
  }

  isOpen(): boolean {
    return this.dialog.open;
  }

  render(): void {
    const profile = this.callbacks.getProfile();
    this.balanceEl.textContent = String(profile.food);

    this.renderHats(profile);
    this.renderColors(profile);
    this.renderPowerUps(profile);
    this.renderUpgrades(profile);
  }

  private requireEl<T extends HTMLElement>(selector: string): T {
    const el = this.dialog.querySelector<T>(selector);
    if (!el) {
      throw new Error(`Missing shop element: ${selector}`);
    }
    return el;
  }

  private bindEvents(): void {
    const closeBtn = this.dialog.querySelector<HTMLButtonElement>('#shop-close-btn');
    closeBtn?.addEventListener('click', () => this.close());

    this.dialog.addEventListener('close', () => {
      this.dialog.returnValue = '';
    });

    // Safari fallback for closedby="any" light dismiss
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      let pressedOutside = false;
      const isOutside = (e: PointerEvent): boolean => {
        const r = this.dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      this.dialog.addEventListener('pointerdown', (e) => {
        pressedOutside = isOutside(e);
      });
      this.dialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && isOutside(e)) {
          this.close();
        }
        pressedOutside = false;
      });
    }

    this.tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => this.selectTab(index, false));
      tab.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          this.selectTab((index + 1) % this.tabs.length, true);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          this.selectTab((index - 1 + this.tabs.length) % this.tabs.length, true);
        } else if (e.key === 'Home') {
          e.preventDefault();
          this.selectTab(0, true);
        } else if (e.key === 'End') {
          e.preventDefault();
          this.selectTab(this.tabs.length - 1, true);
        }
      });
    });
  }

  private selectTab(selectedIndex: number, moveFocus: boolean): void {
    this.tabs.forEach((tab, idx) => {
      const active = idx === selectedIndex;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      if (active) {
        tab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        if (moveFocus) {
          tab.focus();
        }
      }
    });
    this.panels.forEach((panel, idx) => {
      panel.hidden = idx !== selectedIndex;
    });
  }

  private renderHats(profile: PlayerProfile): void {
    this.hatsGrid.innerHTML = '';
    for (const item of ACCESSORY_LIST) {
      const unlocked = profile.unlockedAccessories.includes(item.id);
      const equipped = profile.equippedAccessory === item.id;
      const canAfford = profile.food >= item.cost;

      const card = document.createElement('article');
      card.className = `shop-item${equipped ? ' is-equipped' : ''}`;
      card.innerHTML = `
        <div class="shop-preview">${accessoryPreviewSvg(item.id)}</div>
        <div class="shop-item-copy">
          <h3>${item.name}</h3>
          <p>${item.description}</p>
        </div>
      `;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `shop-action-btn${equipped ? ' is-done' : ''}`;
      if (equipped) {
        btn.textContent = 'Wearing';
        btn.disabled = true;
      } else if (unlocked) {
        btn.textContent = 'Wear';
      } else {
        btn.innerHTML = `${FOOD_STAR_SVG}<span>${item.cost}</span>`;
        btn.disabled = !canAfford;
      }
      btn.setAttribute(
        'aria-label',
        equipped
          ? `${item.name}, wearing`
          : unlocked
            ? `Wear ${item.name}`
            : `Buy ${item.name} for ${item.cost} fish food`,
      );
      btn.addEventListener('click', () => {
        const result = buyOrEquipAccessory(profile, item.id);
        if (result !== 'insufficient') {
          this.callbacks.onProfileChanged(result === 'bought');
          this.render();
        }
      });

      card.append(btn);
      this.hatsGrid.append(card);
    }
  }

  private renderColors(profile: PlayerProfile): void {
    this.colorsGrid.innerHTML = '';
    for (const item of FISH_SKIN_LIST) {
      const unlocked = profile.unlockedSkins.includes(item.id);
      const equipped = profile.equippedSkin === item.id;
      const canAfford = profile.food >= item.cost;

      const card = document.createElement('article');
      card.className = `shop-item${equipped ? ' is-equipped' : ''}`;
      card.innerHTML = `
        <div class="shop-preview">${skinPreviewSvg(item.id)}</div>
        <div class="shop-item-copy">
          <h3>${item.name}</h3>
          <p>${item.description}</p>
        </div>
      `;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `shop-action-btn${equipped ? ' is-done' : ''}`;
      if (equipped) {
        btn.textContent = 'Equipped';
        btn.disabled = true;
      } else if (unlocked) {
        btn.textContent = 'Use';
      } else {
        btn.innerHTML = `${FOOD_STAR_SVG}<span>${item.cost}</span>`;
        btn.disabled = !canAfford;
      }
      btn.addEventListener('click', () => {
        const result = buyOrEquipSkin(profile, item.id);
        if (result !== 'insufficient') {
          this.callbacks.onProfileChanged(result === 'bought');
          this.render();
        }
      });

      card.append(btn);
      this.colorsGrid.append(card);
    }
  }

  private renderPowerUps(profile: PlayerProfile): void {
    this.powerUpsGrid.innerHTML = '';
    for (const item of POWER_UP_LIST) {
      const owned = profile.powerUps[item.id];
      const canAfford = profile.food >= item.cost;

      const card = document.createElement('article');
      card.className = `shop-item${owned > 0 ? ' is-equipped' : ''}`;
      card.innerHTML = `
        <div class="shop-preview">${powerUpPreviewSvg(item.id)}</div>
        <div class="shop-item-copy">
          <h3>${item.name}${owned > 0 ? ` <span class="stock-badge">×${owned}</span>` : ''}</h3>
          <p>${item.description}</p>
        </div>
      `;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'shop-action-btn';
      btn.innerHTML = `${FOOD_STAR_SVG}<span>${item.cost}</span>`;
      btn.disabled = !canAfford;
      btn.setAttribute('aria-label', `Buy ${item.name} for ${item.cost} fish food`);
      btn.addEventListener('click', () => {
        if (buyPowerUp(profile, item.id)) {
          this.callbacks.onProfileChanged(true);
          this.render();
        }
      });

      card.append(btn);
      this.powerUpsGrid.append(card);
    }
  }

  private renderUpgrades(profile: PlayerProfile): void {
    this.upgradesGrid.innerHTML = '';
    for (const item of UPGRADE_LIST) {
      const level = profile.upgrades[item.id];
      const cost = getUpgradeCost(item.id, level);
      const maxed = cost === null;
      const canAfford = cost !== null && profile.food >= cost;

      const pips = [0, 1, 2]
        .map((i) => `<span class="level-pip${i < level ? ' is-filled' : ''}"></span>`)
        .join('');

      const card = document.createElement('article');
      card.className = `shop-item${maxed ? ' is-equipped' : ''}`;
      card.innerHTML = `
        <div class="shop-preview">${upgradePreviewSvg(item.id)}</div>
        <div class="shop-item-copy">
          <h3>${item.name}</h3>
          <p>${item.description}</p>
          <div class="level-row" aria-label="Level ${level} of 3">${pips}<span class="level-text">${
            level === 0 ? 'Not owned' : item.levelLabels[level - 1]
          }</span></div>
        </div>
      `;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `shop-action-btn${maxed ? ' is-done' : ''}`;
      if (maxed) {
        btn.textContent = 'Maxed';
        btn.disabled = true;
      } else {
        btn.innerHTML = `${FOOD_STAR_SVG}<span>${cost}</span>`;
        btn.disabled = !canAfford;
      }
      btn.addEventListener('click', () => {
        if (buyUpgrade(profile, item.id)) {
          this.callbacks.onProfileChanged(true);
          this.render();
        }
      });

      card.append(btn);
      this.upgradesGrid.append(card);
    }
  }
}
