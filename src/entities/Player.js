// =============================================================================
// Player — Entidade do jogador (Yuta).
// =============================================================================
// Responsabilidades:
//   • Manter posição lógica (grid coords) e visual (interpolada para animação).
//   • Expor tryMove(dx,dy) que apenas SOLICITA movimento — quem decide é o Game
//     via emissão de beforePlayerMove. O Player não conhece regras de bioma.
//   • Renderizar usando sprite carregado do AssetManager, com fallback
//     procedural caso o sprite ainda não esteja disponível.
//   • Manter inventário e skin equipada.
// =============================================================================

import { SPRITE_KEYS } from '../core/AssetManager.js';

export class Player {
  /**
   * @param {object} opts
   * @param {import('../world/Grid.js').Grid} opts.grid
   * @param {import('../core/AssetManager.js').AssetManager} opts.assets
   * @param {string} [opts.skinKey]        chave do sprite (default: YUTA_BASE)
   * @param {'boy'|'girl'} [opts.gender]
   */
  constructor({ grid, assets, skinKey = SPRITE_KEYS.YUTA_BASE, gender = 'boy' }) {
    this.grid = grid;
    this.assets = assets;
    this.skinKey = skinKey;
    this.gender = gender;

    // Posição lógica (em tiles)
    this.x = grid.spawn.x;
    this.y = grid.spawn.y;
    // Posição visual interpolada (em tiles, fracionária durante anim)
    this.vx = this.x;
    this.vy = this.y;

    // Estado de animação de movimento
    this.anim = { active: false, fromX: 0, fromY: 0, toX: 0, toY: 0, t: 0, dur: 170 };
    this.lastAnimStart = 0;

    // Direção de olhar (para futura referência de IA/render)
    this.facing = { x: 0, y: 1 };

    // Inventário simples — coins, chaves, gadgets etc são adicionados aqui.
    this.inventory = {
      coins: 0,
      hasKey: false,
      gadgets: { freeze: 0, shield: 0, warp: 0 }
    };
  }

  /** Liga este Player ao Game para que receba .game.requestPlayerMove() etc. */
  attach(game) { this.game = game; }

  /** Define a skin equipada (apenas troca a chave; o draw faz o resto). */
  setSkin(skinKey) { this.skinKey = skinKey; }

  /** Define género (afecta sobrancelhas/pestanas no render). */
  setGender(g) { this.gender = (g === 'girl') ? 'girl' : 'boy'; }

  /**
   * Pede ao Game para mover o jogador. O Game pode cancelar via hooks.
   * Não altera estado por si próprio — quem o faz é o Game ao chamar applyMove.
   */
  tryMove(dx, dy) {
    if (this.anim.active) return false;
    if (this.game && typeof this.game.requestPlayerMove === 'function') {
      return this.game.requestPlayerMove(dx, dy);
    }
    // Fallback: sem Game atrelado, aceitar movimento simples (útil para testes).
    return this._unsafeApplyMove(dx, dy);
  }

  /**
   * Aplica o movimento (chamado pelo Game após validação dos hooks).
   * @returns {boolean} true se moveu.
   */
  applyMove(dx, dy) {
    const nx = this.x + dx, ny = this.y + dy;
    if (!this.grid.inBounds(nx, ny)) return false;
    this._startAnim(this.x, this.y, nx, ny);
    this.x = nx; this.y = ny;
    if (dx || dy) this.facing = { x: Math.sign(dx), y: Math.sign(dy) };
    return true;
  }

  _unsafeApplyMove(dx, dy) {
    if (!this.grid.isWalkable(this.x + dx, this.y + dy)) return false;
    return this.applyMove(dx, dy);
  }

  _startAnim(fromX, fromY, toX, toY) {
    this.anim.active = true;
    this.anim.fromX = fromX; this.anim.fromY = fromY;
    this.anim.toX = toX; this.anim.toY = toY;
    this.anim.t = 0;
    this.lastAnimStart = performance.now();
  }

  /** Avança a animação visual. Chamar a cada frame. */
  updateAnim(ts) {
    if (!this.anim.active) { this.vx = this.x; this.vy = this.y; return false; }
    const elapsed = ts - this.lastAnimStart;
    this.anim.t = Math.min(1, elapsed / this.anim.dur);
    // Easing "spring" (out-back) — pequeno overshoot para sensação física.
    const c1 = 2.2, c3 = c1 + 1, t = this.anim.t;
    const e = (t >= 1) ? 1 : (1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2));
    this.vx = this.anim.fromX + (this.anim.toX - this.anim.fromX) * e;
    this.vy = this.anim.fromY + (this.anim.toY - this.anim.fromY) * e;
    if (this.anim.t >= 1) {
      this.anim.active = false;
      return true; // animação terminou neste frame
    }
    return false;
  }

  /**
   * Renderiza o jogador. Usa o sprite carregado pelo AssetManager se disponível;
   * caso contrário, fallback procedural (círculo + cara mínima) para garantir
   * que o jogo continua jogável mesmo antes dos sprites carregarem.
   */
  draw(ctx, ts) {
    const TS = this.grid.tileSize;
    const px = this.vx * TS + TS / 2;
    const py = this.vy * TS + TS / 2;

    const img = this.assets && this.assets.get(this.skinKey);
    if (img) {
      const w = TS * 0.95;
      const h = TS * 0.95;
      // Idle bounce subtil
      const bounce = Math.sin(ts * 0.004) * 2;
      ctx.drawImage(img, px - w/2, py - h/2 + bounce, w, h);
    } else {
      this._drawFallback(ctx, px, py, ts);
    }
  }

  _drawFallback(ctx, px, py, ts) {
    const TS = this.grid.tileSize;
    const r = TS * 0.35;
    const bounce = Math.sin(ts * 0.004) * 2;
    // Sombra
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(px, py + r * 0.95, r * 0.7, r * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();
    // Corpo
    ctx.fillStyle = '#a5ffd0';
    ctx.beginPath(); ctx.arc(px, py + bounce, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#3a1a4a';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Olhos
    ctx.fillStyle = '#1a0a2a';
    ctx.beginPath();
    ctx.arc(px - r * 0.28, py - r * 0.08 + bounce, r * 0.10, 0, Math.PI * 2);
    ctx.arc(px + r * 0.28, py - r * 0.08 + bounce, r * 0.10, 0, Math.PI * 2);
    ctx.fill();
  }
}
