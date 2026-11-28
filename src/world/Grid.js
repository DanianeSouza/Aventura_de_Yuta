// =============================================================================
// Grid — Estado e renderização procedural do tabuleiro.
// =============================================================================
// Princípios:
//   • Não conhece biomas. Recebe sempre uma `palette` no draw() — quem decide o
//     visual é o BiomeManager. Isto mantém o Grid puro e testável.
//   • Estado é uma matriz 2D de células com schema fixo (ver TileType).
//   • A renderização usa apenas primitivas geométricas — nenhuma imagem.
//   • Animações de hazards são parametrizadas por `ts` para serem determinísticas.
// =============================================================================

/** Tipos de célula. Valores numéricos para serialização barata e comparação rápida. */
export const TileType = Object.freeze({
  FLOOR:    0,
  WALL:     1,
  HAZARD:   2,  // Hazard primário do bioma (lava, espinhos, gelo afiado…)
  HAZARD_B: 3,  // Hazard alternado (cíclico por turno)
  COIN:     4,
  KEY:      5,
  EXIT:     6
});

export class Grid {
  /**
   * @param {number} cols      Número de colunas.
   * @param {number} rows      Número de linhas.
   * @param {number} tileSize  Tamanho de cada tile em pixels.
   */
  constructor(cols, rows, tileSize) {
    if (cols <= 0 || rows <= 0) throw new Error('[Grid] Dimensões inválidas.');
    this.cols = cols;
    this.rows = rows;
    this.tileSize = tileSize;
    /** @type {number[][]} matriz [y][x] de TileType */
    this.cells = Array.from({ length: rows }, () => new Array(cols).fill(TileType.FLOOR));
    /** Posições especiais ─ podem ser atualizadas livremente pelo BiomeManager. */
    this.spawn = { x: 0, y: 0 };
    this.exit  = { x: cols - 1, y: rows - 1 };
    /** Contador de turnos consumido por hazards cíclicos (ex: HAZARD_B). */
    this.turn = 0;
  }

  // ── Acessores ──
  inBounds(x, y) { return x >= 0 && y >= 0 && x < this.cols && y < this.rows; }

  get(x, y) {
    if (!this.inBounds(x, y)) return TileType.WALL;
    return this.cells[y][x];
  }

  set(x, y, type) {
    if (!this.inBounds(x, y)) return false;
    this.cells[y][x] = type;
    return true;
  }

  /**
   * Pode o jogador entrar nesta tile? Hazards são "entráveis" mas o Game
   * decide se isso causa dano via hooks (mantemos a lógica fora do Grid).
   */
  isWalkable(x, y) {
    const t = this.get(x, y);
    if (t === TileType.WALL) return false;
    // HAZARD_B só bloqueia em metade dos turnos (regra primária; biome pode override).
    if (t === TileType.HAZARD_B && this.turn % 2 === 0) return false;
    return true;
  }

  /** Avança o turno interno — chamado pelo Game.onTurnEnd. */
  advanceTurn() { this.turn++; }

  /**
   * Renderiza o tabuleiro.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} ts                          performance.now() para animações
   * @param {object} palette                      cores do bioma atual
   * @param {string} palette.floor1               cor xadrez A
   * @param {string} palette.floor2               cor xadrez B
   * @param {string} palette.wall                 cor das paredes
   * @param {string} palette.gridLine             cor das linhas da grelha
   * @param {string} palette.accent               cor de acento (highlights)
   * @param {string} [palette.hazard]             cor do hazard primário
   * @param {string} [palette.hazardAlt]          cor do hazard alternado
   */
  draw(ctx, ts, palette) {
    const TS = this.tileSize;

    // 1) Chão xadrez — placeholder geométrico, BiomeManager pode override depois.
    for (let y = 0; y < this.rows; y++) {
      for (let x = 0; x < this.cols; x++) {
        ctx.fillStyle = ((x + y) % 2 === 0) ? palette.floor1 : palette.floor2;
        ctx.fillRect(x * TS, y * TS, TS, TS);
      }
    }

    // 2) Linhas finas da grelha (subtil, dá ritmo visual ao chão).
    ctx.strokeStyle = palette.gridLine;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= this.cols; x++) {
      ctx.moveTo(x * TS, 0);
      ctx.lineTo(x * TS, this.rows * TS);
    }
    for (let y = 0; y <= this.rows; y++) {
      ctx.moveTo(0, y * TS);
      ctx.lineTo(this.cols * TS, y * TS);
    }
    ctx.stroke();

    // 3) Tiles especiais (paredes, hazards, moedas, chave, portal).
    for (let y = 0; y < this.rows; y++) {
      for (let x = 0; x < this.cols; x++) {
        const t = this.cells[y][x];
        if (t === TileType.FLOOR) continue;
        const px = x * TS, py = y * TS;

        switch (t) {
          case TileType.WALL:     this._drawWall(ctx, px, py, palette); break;
          case TileType.HAZARD:   this._drawHazard(ctx, px, py, ts, palette, false); break;
          case TileType.HAZARD_B: this._drawHazard(ctx, px, py, ts, palette, true);  break;
          case TileType.COIN:     this._drawCoin(ctx, px, py, ts, palette); break;
          case TileType.KEY:      this._drawKey(ctx, px, py, ts, palette); break;
          case TileType.EXIT:     this._drawExit(ctx, px, py, ts, palette); break;
        }
      }
    }
  }

  // ─── Primitivas de desenho ── (visual procedural genérico; biome pode override) ──

  _drawWall(ctx, px, py, palette) {
    const TS = this.tileSize;
    ctx.fillStyle = palette.wall;
    ctx.fillRect(px + 2, py + 2, TS - 4, TS - 4);
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fillRect(px + 2, py + 2, TS - 4, (TS - 4) * 0.3);
  }

  _drawHazard(ctx, px, py, ts, palette, isAlt) {
    const TS = this.tileSize;
    const active = isAlt ? (this.turn % 2 !== 0) : true;
    const color = active
      ? (palette.hazard || '#ff3355')
      : (palette.hazardAlt || 'rgba(120,120,120,0.5)');
    const cx = px + TS/2, cy = py + TS/2;
    const pulse = active ? Math.abs(Math.sin(ts * 0.006)) * 3 : 0;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 12 - pulse);
    ctx.lineTo(cx - 10, cy + 10);
    ctx.lineTo(cx + 10, cy + 10);
    ctx.closePath();
    ctx.fill();
  }

  _drawCoin(ctx, px, py, ts, palette) {
    const TS = this.tileSize;
    const cx = px + TS/2, cy = py + TS/2 + Math.sin(ts * 0.005) * 2;
    const w = TS * 0.22 * Math.abs(Math.sin(ts * 0.003)) + 3;
    ctx.fillStyle = '#ffd700';
    ctx.beginPath();
    ctx.ellipse(cx, cy, w, TS * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawKey(ctx, px, py, ts, palette) {
    const TS = this.tileSize;
    const cx = px + TS/2, cy = py + TS/2 + Math.sin(ts * 0.005) * 2;
    ctx.fillStyle = '#ffcc55';
    ctx.font = `${TS * 0.55}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🗝️', cx, cy);
  }

  _drawExit(ctx, px, py, ts, palette) {
    const TS = this.tileSize;
    const cx = px + TS/2, cy = py + TS/2;
    const r = TS * 0.36 + Math.sin(ts * 0.004) * 2;
    ctx.fillStyle = palette.accent || '#7effb2';
    ctx.globalAlpha = 0.35;
    ctx.beginPath(); ctx.arc(cx, cy, r * 1.3, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.7, 0, Math.PI * 2); ctx.fill();
  }
}
