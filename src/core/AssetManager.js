// =============================================================================
// AssetManager — Pré-carregamento centralizado de sprites (e futuramente áudios).
// =============================================================================
// Responsabilidades:
//   • Manter o catálogo canónico de assets (uma única fonte de verdade).
//   • Carregar tudo assincronamente via Promises, expondo um onProgress(progress, key).
//   • Fail-soft: um asset em falta regista warning mas o jogo continua com null
//     (os módulos consumidores devem ter fallback procedural).
//   • Acesso síncrono após carregamento via get(key).
// =============================================================================

/**
 * Catálogo canónico das chaves de sprites.
 * Outros módulos devem importar SPRITE_KEYS e nunca usar strings cruas.
 */
export const SPRITE_KEYS = Object.freeze({
  // Skins do jogador (Yuta) — uma por bioma + variantes especiais
  YUTA_BASE:           'spr_yuta_base',
  YUTA_LUMINA:         'spr_yuta_lumina',
  YUTA_VERDARIA:       'spr_yuta_verdaria',
  YUTA_CRYON:          'spr_yuta_cryon',
  YUTA_SOLAR:          'spr_yuta_solar',
  YUTA_AQUALIS:        'spr_yuta_aqualis',
  YUTA_ANTIQUA:        'spr_yuta_antiqua',
  YUTA_MEKANIS:        'spr_yuta_mekanis',
  YUTA_PRYSMA:         'spr_yuta_prysma',
  YUTA_PYROS:          'spr_yuta_pyros',
  YUTA_SINGULARIDADE:  'spr_yuta_singularidade',
  YUTA_PRIMORDIAL:     'spr_yuta_primordial',
  YUTA_GUARDIAO:       'spr_yuta_guardiao',

  // Bosses — um por bioma
  BOSS_LUMINA:         'spr_boss_lumina',
  BOSS_VERDARIA:       'spr_boss_verdaria',
  BOSS_CRYON:          'spr_boss_cryon',
  BOSS_SOLAR:          'spr_boss_solar',
  BOSS_AQUALIS:        'spr_boss_aqualis',
  BOSS_ANTIQUA:        'spr_boss_antiqua',
  BOSS_MEKANIS:        'spr_boss_mekanis',
  BOSS_PRYSMA:         'spr_boss_prysma',
  BOSS_PYROS:          'spr_boss_pyros',
  BOSS_SINGULARIDADE:  'spr_boss_singularidade'
});

/** Diretório raiz dos sprites (relativo ao index.html). */
const SPRITE_ROOT = 'assets/img/';

export class AssetManager {
  constructor() {
    /** @type {Map<string, HTMLImageElement>} */
    this._cache = new Map();
    /** @type {Set<string>} */
    this._failed = new Set();
    this._loading = false;
    this._loadedOnce = false;
  }

  /**
   * Carrega todos os sprites em paralelo.
   * @param {(progress: number, key: string|null)=>void} [onProgress]  0..1
   * @returns {Promise<{loaded: number, failed: number, total: number}>}
   */
  async loadAll(onProgress) {
    if (this._loading) {
      throw new Error('[AssetManager] loadAll() já está em curso.');
    }
    this._loading = true;

    const keys = Object.values(SPRITE_KEYS);
    const total = keys.length;
    let done = 0;

    if (onProgress) onProgress(0, null);

    const tasks = keys.map(key => this._loadOne(key)
      .then(img => {
        this._cache.set(key, img);
      })
      .catch(err => {
        // Fail-soft: regista mas não rejeita o conjunto.
        console.warn(`[AssetManager] Sprite "${key}" falhou ao carregar:`, err);
        this._failed.add(key);
      })
      .finally(() => {
        done++;
        if (onProgress) onProgress(done / total, key);
      })
    );

    await Promise.all(tasks);

    this._loading = false;
    this._loadedOnce = true;

    const loaded = this._cache.size;
    const failed = this._failed.size;

    // Só rejeita se NADA carregou (catastrófico — provavelmente caminho errado).
    if (loaded === 0 && total > 0) {
      throw new Error(`[AssetManager] Nenhum sprite carregou. Verifica o caminho "${SPRITE_ROOT}".`);
    }

    return { loaded, failed, total };
  }

  /**
   * Carrega uma única imagem.
   * @param {string} key
   * @returns {Promise<HTMLImageElement>}
   */
  _loadOne(key) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload  = () => resolve(img);
      img.onerror = () => reject(new Error(`Falhou: ${key}`));
      // decoding async dá hint ao browser para não bloquear o main thread.
      img.decoding = 'async';
      img.src = `${SPRITE_ROOT}${key}.png`;
    });
  }

  /**
   * Devolve a imagem se carregada, null caso contrário.
   * Acesso síncrono — não chamar antes de loadAll() resolver.
   * @param {string} key
   * @returns {HTMLImageElement|null}
   */
  get(key) {
    return this._cache.get(key) || null;
  }

  /** True se este sprite carregou com sucesso. */
  has(key) { return this._cache.has(key); }

  /** True se este sprite falhou ao carregar (útil para mostrar fallback procedural). */
  failed(key) { return this._failed.has(key); }

  /** True se loadAll() já completou pelo menos uma vez. */
  isReady() { return this._loadedOnce; }
}
