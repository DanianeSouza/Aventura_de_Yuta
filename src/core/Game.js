// =============================================================================
// Game — Loop principal, controlo de turnos e emissor de hooks.
// =============================================================================
// Princípios:
//   • É o coração da arquitectura. Tudo o que reage a movimento (biomas, bosses,
//     hazards) regista listeners aqui. O Game não conhece a lógica dessas regras —
//     apenas notifica.
//   • Os hooks formam um contrato estável: nomes e payloads fixos. Adicionar
//     novos hooks é seguro; mudar a forma de um existente exige migração.
//   • beforePlayerMove é o único hook CANCELÁVEL — qualquer listener pode chamar
//     payload.cancel() para vetar o movimento (ex: bioma de gelo a forçar
//     direção de deslize, parede invisível, debuff "atordoado").
//   • Os hooks são emitidos em ordem fixa por turno:
//       1. beforePlayerMove   { intent, cancel() }
//       2. onPlayerMove       { from, to }
//       3. afterPlayerMove    { from, to }     ← itens recolhidos, portas abertas
//       4. onTurnEnd          { turn }         ← bosses e hazards agem
// =============================================================================

/** Hooks suportados — usar estas constantes em vez de strings cruas. */
export const HOOKS = Object.freeze({
  BEFORE_PLAYER_MOVE: 'beforePlayerMove',
  ON_PLAYER_MOVE:     'onPlayerMove',
  AFTER_PLAYER_MOVE:  'afterPlayerMove',
  ON_TURN_END:        'onTurnEnd',
  ON_LEVEL_START:     'onLevelStart',
  ON_LEVEL_END:       'onLevelEnd'
});

export class Game {
  /**
   * @param {object} opts
   * @param {HTMLCanvasElement} opts.canvas
   * @param {import('../world/Grid.js').Grid} opts.grid
   * @param {import('../entities/Player.js').Player} opts.player
   * @param {import('./AssetManager.js').AssetManager} opts.assets
   */
  constructor({ canvas, grid, player, assets }) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.grid = grid;
    this.player = player;
    this.assets = assets;

    // Atrelar player ao game
    if (this.player && typeof this.player.attach === 'function') {
      this.player.attach(this);
    }

    /** Listeners por evento. Map<string, Array<{fn, priority}>>  */
    this._listeners = new Map();

    /** Paleta de bioma corrente — injetada pelo BiomeManager. */
    this.palette = this._defaultPalette();

    /** Estado do jogo. */
    this.state = 'idle';   // 'idle' | 'play' | 'paused' | 'win' | 'lose'
    this.turn = 0;
    this.levelIdx = 0;

    this._running = false;
    this._lastFrame = 0;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // HOOKS API
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * Regista um listener. `priority` mais baixo corre primeiro.
   * @param {string} event
   * @param {Function} fn
   * @param {number} [priority=0]
   * @returns {()=>void} dispose
   */
  on(event, fn, priority = 0) {
    if (typeof fn !== 'function') throw new Error('[Game.on] handler não é função');
    const arr = this._listeners.get(event) || [];
    arr.push({ fn, priority });
    arr.sort((a, b) => a.priority - b.priority);
    this._listeners.set(event, arr);
    return () => this.off(event, fn);
  }

  off(event, fn) {
    const arr = this._listeners.get(event);
    if (!arr) return;
    const i = arr.findIndex(h => h.fn === fn);
    if (i >= 0) arr.splice(i, 1);
  }

  /**
   * Emite um evento síncrono. Listeners executam pela ordem de prioridade.
   * Cada listener recebe `payload` por referência — pode mutar campos como
   * payload.cancel = true ou chamar payload.cancel() se exposto.
   */
  emit(event, payload) {
    const arr = this._listeners.get(event);
    if (!arr) return payload;
    for (let i = 0; i < arr.length; i++) {
      try { arr[i].fn(payload); }
      catch (err) { console.error(`[Game] listener "${event}" lançou:`, err); }
    }
    return payload;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // TURNO — fluxo canónico de movimento do jogador
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * Pedido de movimento. Coordena hooks e aplica via Player.applyMove.
   * @returns {boolean} true se o jogador chegou a mover-se.
   */
  requestPlayerMove(dx, dy) {
    if (this.state !== 'play') return false;
    if (this.player.anim.active) return false;

    // 1) beforePlayerMove — cancelável
    const intent = { dx, dy };
    let cancelled = false;
    const payload1 = {
      intent,
      cancel(reason) { cancelled = true; this.reason = reason; },
      reason: null
    };
    this.emit(HOOKS.BEFORE_PLAYER_MOVE, payload1);
    if (cancelled) return false;

    // Permitir que um listener tenha reescrito intent (ex: gelo a mudar direção)
    const fdx = payload1.intent.dx;
    const fdy = payload1.intent.dy;

    // Validar com o grid antes de aplicar
    const nx = this.player.x + fdx;
    const ny = this.player.y + fdy;
    if (!this.grid.isWalkable(nx, ny)) return false;

    const from = { x: this.player.x, y: this.player.y };
    const moved = this.player.applyMove(fdx, fdy);
    if (!moved) return false;
    const to = { x: this.player.x, y: this.player.y };

    // 2) onPlayerMove
    this.emit(HOOKS.ON_PLAYER_MOVE, { from, to });

    // 3) afterPlayerMove — interações com a tile (apanhar, abrir, etc).
    this.emit(HOOKS.AFTER_PLAYER_MOVE, { from, to });

    // 4) onTurnEnd — bosses, hazards cíclicos, IA.
    this.turn++;
    this.grid.advanceTurn();
    this.emit(HOOKS.ON_TURN_END, { turn: this.turn });

    return true;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // LOOP & RENDER
  // ─────────────────────────────────────────────────────────────────────────

  start() {
    if (this._running) return;
    this._running = true;
    this._lastFrame = performance.now();
    this.emit(HOOKS.ON_LEVEL_START, { levelIdx: this.levelIdx });
    requestAnimationFrame(this._frame.bind(this));
  }

  stop() { this._running = false; }

  setPalette(p) { this.palette = Object.assign(this._defaultPalette(), p); }

  endLevel(won) {
    this.state = won ? 'win' : 'lose';
    this.emit(HOOKS.ON_LEVEL_END, { won, levelIdx: this.levelIdx });
  }

  _frame(ts) {
    if (!this._running) return;
    const dt = ts - this._lastFrame;
    this._lastFrame = ts;

    this.player.updateAnim(ts);

    // Limpa canvas
    const w = this.canvas.width, h = this.canvas.height;
    this.ctx.clearRect(0, 0, w, h);

    // Renderiza grid + player
    this.grid.draw(this.ctx, ts, this.palette);
    this.player.draw(this.ctx, ts);

    requestAnimationFrame(this._frame.bind(this));
  }

  _defaultPalette() {
    return {
      floor1:   'rgba(255,255,255,0.04)',
      floor2:   'rgba(255,255,255,0.08)',
      gridLine: 'rgba(255,255,255,0.10)',
      wall:     '#2a0044',
      accent:   '#ff5dc8',
      hazard:   '#ff3355',
      hazardAlt:'#ffaa44'
    };
  }
}
