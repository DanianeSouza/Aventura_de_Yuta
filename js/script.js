// ════════════════════════════════════════
// ÁUDIO PROCEDURAL E SONS DE MENU
// ════════════════════════════════════════
const Audio = {
  ctx: null, enabled: false, musicInterval: null, stepCount: 0,
  init() { 
    if(!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC(); 
    }
    if(this.ctx.state === 'suspended') this.ctx.resume();
  },
  play(freq, type, dur, vol=0.1) {
    if(!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
    const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
    gain.gain.setValueAtTime(vol, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + dur);
    osc.connect(gain); gain.connect(this.ctx.destination);
    osc.start(); osc.stop(this.ctx.currentTime + dur);
  },
  // ── TRILHAS DE FUNDO POR CONTEXTO ──
  // Cada trilha tem um "padrão" de notas tocado em loop. A distinção é tonal:
  // título = maior brilhante, loja = pulsante alegre, missões = contemplativo, fase = depende do mundo.
  currentTrack: null,
  tracks: {
    title: {
      // Arpejo maior C-E-G-C em vagas, com baixo ocasional. Sente-se como "esperança".
      notes: [
        {f:130.81, t:'triangle', d:0.18, v:0.04},
        {f:261.63, t:'sine',     d:0.12, v:0.05},
        {f:329.63, t:'sine',     d:0.12, v:0.05},
        {f:392.00, t:'sine',     d:0.14, v:0.05},
        {f:523.25, t:'sine',     d:0.18, v:0.05},
        {f:392.00, t:'sine',     d:0.12, v:0.04},
        {f:329.63, t:'sine',     d:0.12, v:0.04},
        {f:261.63, t:'sine',     d:0.16, v:0.05}
      ], gap: 380
    },
    shop: {
      // Bouncy alegre — "comercial". Dois passos rápidos depois um sustido.
      notes: [
        {f:392.00, t:'square',   d:0.10, v:0.03},
        {f:493.88, t:'square',   d:0.10, v:0.03},
        {f:587.33, t:'square',   d:0.16, v:0.04},
        {f:493.88, t:'square',   d:0.10, v:0.03},
        {f:783.99, t:'triangle', d:0.20, v:0.05},
        {f:587.33, t:'square',   d:0.10, v:0.03}
      ], gap: 240
    },
    missions: {
      // Contemplativo — notas longas, modal. Para a tela de missões/conquistas.
      notes: [
        {f:174.61, t:'triangle', d:0.45, v:0.05},
        {f:220.00, t:'triangle', d:0.45, v:0.05},
        {f:261.63, t:'triangle', d:0.45, v:0.05},
        {f:329.63, t:'sine',     d:0.55, v:0.06},
        {f:261.63, t:'triangle', d:0.45, v:0.05},
        {f:220.00, t:'triangle', d:0.45, v:0.05}
      ], gap: 700
    },
    profiles: {
      // Convidativo, simples — para a tela de escolha de perfis.
      notes: [
        {f:329.63, t:'triangle', d:0.20, v:0.04},
        {f:440.00, t:'triangle', d:0.20, v:0.04},
        {f:523.25, t:'sine',     d:0.30, v:0.05},
        {f:440.00, t:'triangle', d:0.20, v:0.04}
      ], gap: 420
    }
    // 'game' é gerada dinamicamente em playGameTrack() porque depende do mundo.
  },
  // Notas-base por mundo para a trilha de fase
  worldScales: {
    0: { root: 261.63, scale: [1, 1.122, 1.260, 1.498, 1.682], type:'sine' },     // Lumina — maior pentat
    1: { root: 196.00, scale: [1, 1.122, 1.189, 1.498, 1.682], type:'triangle' }, // Verdana — orgânico
    2: { root: 523.25, scale: [1, 1.122, 1.260, 1.498, 1.682], type:'sine' },     // Glaciar — alto cristalino
    3: { root: 220.00, scale: [1, 1.059, 1.260, 1.414, 1.587], type:'sawtooth' }, // Solara — escala árabe
    4: { root: 130.81, scale: [1, 1.122, 1.189, 1.414, 1.587], type:'triangle' }, // Aquaris — grave abissal
    5: { root: 196.00, scale: [1, 1.122, 1.189, 1.335, 1.498], type:'square' },   // Antiga — modal sombrio
    6: { root: 261.63, scale: [1, 1.189, 1.335, 1.498, 1.682], type:'square' },   // Mecanis — industrial
    7: { root: 392.00, scale: [1, 1.260, 1.414, 1.587, 1.782], type:'sine' },     // Prismata — brilhante
    8: { root: 174.61, scale: [1, 1.122, 1.335, 1.498, 1.682], type:'sawtooth' }, // Pyros — agressivo
    9: { root: 110.00, scale: [1, 1.059, 1.189, 1.260, 1.414], type:'sawtooth' }  // Vóid — ominoso
  },
  musicStep: 0,
  startMusic() {
    if (this.musicInterval) { clearTimeout(this.musicInterval); this.musicInterval = null; }
    this.musicStep = 0;
    this._scheduleNextNote();
  },
  _scheduleNextNote() {
    if (!this.enabled) {
      this.musicInterval = setTimeout(() => this._scheduleNextNote(), 400);
      return;
    }
    let gap = 380;
    if (this.currentTrack === 'boss') {
      // ── Trilha de combate de boss: leitmotif do boss em loop com baixo grave a marcar ──
      const t = this.bossThemes[this.currentBossIdx];
      if (t) {
        const note = t.notes[this.musicStep % t.notes.length];
        this.play(note, t.type, t.dur * 0.85, (t.vol || 0.15) * 0.85);
        // Baixo grave/sub a cada 2 notas para impacto
        if (this.musicStep % 2 === 0) this.play((t.notes[0] || 220) / 2, 'sawtooth', 0.18, 0.10);
        gap = Math.max(160, t.gap * 0.85);
      } else { gap = 300; }
    } else if (this.currentTrack === 'game') {
      const w = this.worldScales[Math.floor(currentLevel/10) % 10];
      if (w) {
        const seq = [0,2,4,2,3,1,4,3,0,2,1,4,2,3,0,1];
        const f = w.root * w.scale[seq[this.musicStep % seq.length] % w.scale.length];
        const isBossLevel = (currentLevel % 10 === 9);
        this.play(f, w.type, 0.16, isBossLevel ? 0.04 : 0.05);
        if (this.musicStep % 8 === 0) this.play(w.root/2, 'triangle', 0.30, 0.04);
        gap = isBossLevel ? 270 : 340;
      }
    } else if (this.currentTrack && this.tracks[this.currentTrack]) {
      const tr = this.tracks[this.currentTrack];
      const n = tr.notes[this.musicStep % tr.notes.length];
      this.play(n.f, n.t, n.d, n.v);
      gap = tr.gap;
    } else {
      gap = 400;
    }
    this.musicStep++;
    this.musicInterval = setTimeout(() => this._scheduleNextNote(), gap);
  },
  playTrack(name) {
    if (this.currentTrack === name) return;
    this.currentTrack = name;
    this.musicStep = 0;
    if (!this.musicInterval) this.startMusic();
  },
  step()  { this.play(300, 'sine', 0.1, 0.08); },
  bump()  { this.play(100, 'square', 0.15, 0.2); },
  hurt()  { this.play(80, 'sawtooth', 0.4, 0.3); },
  coin()  { this.play(1200, 'sine', 0.1, 0.15); setTimeout(()=>this.play(1600, 'sine', 0.2, 0.15), 80); },
  buy()   { this.play(600, 'triangle', 0.1, 0.1); setTimeout(()=>this.play(800, 'triangle', 0.2, 0.15), 100); },
  alert() { this.play(500, 'square', 0.1, 0.1); },
  win()   { [523, 659, 783, 1046].forEach((f,i) => setTimeout(()=>this.play(f,'triangle',0.2,0.2), i*100)); },
  boss()  { [300, 320, 280, 350].forEach((f,i) => setTimeout(()=>this.play(f,'square',0.3,0.1), i*250)); },
  power() { this.play(800, 'sine', 0.1, 0.1); setTimeout(()=>this.play(1400, 'sine', 0.3, 0.1), 100); },
  undo()  { this.play(400, 'sawtooth', 0.1, 0.1); setTimeout(()=>this.play(200, 'sawtooth', 0.1, 0.1), 100); },
  laser() { this.play(150, 'sawtooth', 0.5, 0.2); },
  ui()    { this.play(700, 'sine', 0.05, 0.05); }, // Som de clicar nos menus

  // ── LEITMOTIFS DOS 10 BOSSES ──
  // Cada um tem notas, oscilador e timing distintos — devolve a "alma" sonora do boss.
  bossThemes: {
    0: { notes: [196, 220, 196, 174, 130],          type: 'square',   dur: 0.30, gap: 220, vol: 0.18 }, // Xharo — grave, sinistro
    1: { notes: [261, 311, 392, 349, 311, 261],     type: 'triangle', dur: 0.26, gap: 190, vol: 0.16 }, // Veridis — orgânico, vegetal
    2: { notes: [880, 740, 622, 523, 622, 740],     type: 'sine',     dur: 0.20, gap: 170, vol: 0.14 }, // Krystallos — cristalino, alto
    3: { notes: [440, 415, 349, 311, 349, 415, 466],type: 'sawtooth', dur: 0.24, gap: 180, vol: 0.13 }, // Solúfar — exótico, deserto
    4: { notes: [110, 98,  130, 87, 73],             type: 'sawtooth', dur: 0.40, gap: 260, vol: 0.20 }, // Leviatã — abissal, grave
    5: { notes: [196, 233, 261, 233, 196, 174],     type: 'square',   dur: 0.34, gap: 250, vol: 0.15 }, // Necrarch — espectral, fúnebre
    6: { notes: [440, 466, 440, 587, 466, 440, 587],type: 'square',   dur: 0.13, gap: 120, vol: 0.13 }, // Ferrum — robótico, staccato
    7: { notes: [523, 622, 698, 880, 1046, 880, 698],type: 'sine',    dur: 0.22, gap: 160, vol: 0.13 }, // Reina — melódico, ascendente
    8: { notes: [220, 261, 311, 349, 415, 466, 523],type: 'sawtooth', dur: 0.20, gap: 150, vol: 0.16 }, // Ignis — em escalada, queimando
    9: { notes: [55, 73, 49, 65, 55, 41, 55],       type: 'sawtooth', dur: 0.55, gap: 320, vol: 0.28 }  // VÓID — sub-graves longos
  },
  playBossTheme(bossIdx) {
    if(!this.enabled) return;
    const t = this.bossThemes[bossIdx];
    if (!t) { this.boss(); return; }
    t.notes.forEach((f, i) => setTimeout(() => this.play(f, t.type, t.dur, t.vol || 0.15), i * t.gap));
  }
};

// Activa o som globalmente ao primeiro toque no ecrã e dá som a todos os botões!
document.addEventListener('pointerdown', (e) => {
    // Inicializar ou retomar o AudioContext sempre que houver um gesto real
    if(Audio.enabled) {
      if(!Audio.ctx) Audio.init();
      else if(Audio.ctx.state === 'suspended') Audio.ctx.resume();
    }
    if(e.target.closest('.btn, .skin-card, .profile-card, .ctrl-btn, .achiev-card')) {
        if(Audio.enabled) Audio.ui();
    }
}, { passive: true });

// Retomar também em keydown (necessário para WASD/setas iniciarem o som)
document.addEventListener('keydown', () => {
    if(Audio.enabled && Audio.ctx && Audio.ctx.state === 'suspended') Audio.ctx.resume();
}, { passive: true, capture: true });

function toggleSound() {
  Audio.enabled = !Audio.enabled;
  if(Audio.enabled) {
    Audio.init();
    // Detecta a tela atual para escolher a trilha apropriada
    const active = document.querySelector('.screen.active');
    const TRACK_FOR = {
      'title-screen':'title','profiles-screen':'profiles','shop-screen':'shop',
      'achievements-screen':'missions','level-screen':'title','story-screen':'missions',
      'boss-reveal-screen':'title','game-screen':'game','end-screen':'title','final-screen':'title'
    };
    Audio.currentTrack = (active && TRACK_FOR[active.id]) || 'title';
    Audio.startMusic();
    Audio.ui();
  } else if (Audio.musicInterval) {
    clearTimeout(Audio.musicInterval); Audio.musicInterval = null;
  }
  document.getElementById('sound-toggle').className = Audio.enabled ? 'action-btn on' : 'action-btn';
  document.getElementById('sound-toggle').textContent = Audio.enabled ? '🔊' : '🔇';
}

// ════════════════════════════════════════
// GESTÃO DE PERFIS (MULTI-JOGADOR) E SAVE
// ════════════════════════════════════════
let GlobalData = { profiles: [] }, currentProfileIdx = 0, Save = {}; 
let coinsThisRun = 0, totalCoinsInLevel = 0;

function getDefaultSave() {
  return {
    progress: new Array(100).fill(null), coins: 5,
    unlocked: { acc: [0], shape: [0], face: [0], pet: [0], skin: [0], trail: [0], hair: [0], outfit: [0] },
    equipped: { skin: 0, acc: 0, shape: 0, face: 0, pet: 0, trail: 0, hair: 0, outfit: 0 },
    gender: 'boy', // 'boy' | 'girl' — afeta visual (pestanas, sobrancelhas) e items disponíveis na loja
    gadgets: { freeze: 3, shield: 3, warp: 3 },
    achievements: { intocavel: 0, capitalista: 0, colecionador: 0, rato: 0, speedrunner: 0, sobrevivente: 0 },
    tutoSeen: {},
    // Sistema novo de missões: progresso por id + tier atual (0..tiers.length)
    missions: {},
    stats: { deathsThisLevel: 0, hintsThisLevel: 0, maxCoins: 0, usedGadgetThisLevel: false,
             totalDeaths: 0, totalHintsUsed: 0, totalGadgetsUsed: 0, totalCoinsEarned: 0,
             totalPlayTimeMs: 0, totalLevelsCompleted: 0, totalThreeStars: 0,
             totalBossesNoHint: 0, totalSurvivalNoGadget: 0, totalSpeedrun: 0,
             totalMiniBossesBeaten: 0, totalDeathsMaxInOneLevel: 0 },
    // Luzes recolhidas — uma por mundo salvo (índice do mundo 0..9)
    lights: [],
    // Presságios já vistos (1ª entrada num mundo dispara cinemática). Array de mundo idx 0..9.
    omensSeen: []
  };
}

function loadGlobalData() {
  const g = localStorage.getItem('yutaGlobal');
  if(g) { GlobalData = JSON.parse(g); } 
  else {
    const old = localStorage.getItem('yutaSave');
    if(old) { GlobalData.profiles.push({ name: "Jogador 1", data: JSON.parse(old) }); localStorage.removeItem('yutaSave'); } 
    else { GlobalData.profiles.push({ name: "Visitante", data: getDefaultSave() }); }
  }
  
  GlobalData.profiles.forEach(p => {
    if(!p.data.unlocked) p.data.unlocked = { acc: [0], shape: [0], face: [0], pet: [0], skin: [0], trail: [0], hair: [0], outfit: [0] };
    if(!p.data.unlocked.trail)  p.data.unlocked.trail  = [0];
    if(!p.data.unlocked.hair)   p.data.unlocked.hair   = [0];
    if(!p.data.unlocked.outfit) p.data.unlocked.outfit = [0];
    if(!p.data.equipped) p.data.equipped = { skin: 0, acc: 0, shape: 0, face: 0, pet: 0, trail: 0, hair: 0, outfit: 0 };
    if(p.data.equipped.trail  === undefined) p.data.equipped.trail  = 0;
    if(p.data.equipped.hair   === undefined) p.data.equipped.hair   = 0;
    if(p.data.equipped.outfit === undefined) p.data.equipped.outfit = 0;
    // Forçar shape humanoid (a categoria de formas foi descontinuada)
    p.data.equipped.shape = 0;
    // Género default para saves antigos
    if (p.data.gender !== 'boy' && p.data.gender !== 'girl') p.data.gender = 'boy';
    // Re-mapeamento de acessórios: ids 7-10 mudaram após Asas serem removidas.
    // Se o utilizador tinha algo desses ids antigos, reset para 0 (Nenhum).
    if (p.data.equipped.acc >= 7) {
      const oldAcc = p.data.equipped.acc;
      p.data.equipped.acc = 0;
      // Migra unlocks: tudo o que era >=7 vira <=8 (uma menos por causa da remoção do 7)
      if (Array.isArray(p.data.unlocked.acc)) {
        p.data.unlocked.acc = p.data.unlocked.acc
          .map(a => (a > 7 ? a - 1 : (a === 7 ? null : a)))
          .filter(a => a !== null);
      }
    }
    if(!p.data.gadgets) p.data.gadgets = { freeze: 3, shield: 3, warp: 3 };
    if(!p.data.stats) p.data.stats = getDefaultSave().stats;
    if(p.data.progress[0] !== 0 && p.data.progress[0] === null) p.data.progress[0] = 0;
    if(!p.data.achievements) p.data.achievements = getDefaultSave().achievements;
    for(let k in p.data.achievements) { if(typeof p.data.achievements[k] === 'boolean') p.data.achievements[k] = p.data.achievements[k] ? 2 : 0; }
    // Migração: se o save antigo não tinha 'lights', deduz do progresso (boss derrotado = luz ganha)
    if(!Array.isArray(p.data.lights)) {
      p.data.lights = [];
      for(let i=0;i<10;i++){
        const bossIdx = i*10 + 9;
        if((p.data.progress[bossIdx]||0) > 0 && !p.data.lights.includes(i)) p.data.lights.push(i);
      }
    }
    // Migração: presságios. Se save antigo, considera vistos os mundos onde já há progresso.
    if(!Array.isArray(p.data.omensSeen)) {
      p.data.omensSeen = [];
      for(let i=0;i<10;i++){
        const firstLevel = i*10;
        if((p.data.progress[firstLevel]||0) > 0 && !p.data.omensSeen.includes(i)) p.data.omensSeen.push(i);
      }
    }
    // Migração: campos de stats novos
    const defStats = getDefaultSave().stats;
    for (const k of Object.keys(defStats)) {
      if (p.data.stats[k] === undefined) p.data.stats[k] = defStats[k];
    }
    // Migração: missions
    if (!p.data.missions) p.data.missions = {};
    if (typeof MISSIONS !== 'undefined') {
      MISSIONS.forEach(m => {
        if (!p.data.missions[m.id]) p.data.missions[m.id] = { progress: 0, tier: 0 };
      });
    }
  });
  renderProfiles();
}

function saveData() { 
  GlobalData.profiles[currentProfileIdx].data = Save; 
  try { localStorage.setItem('yutaGlobal', JSON.stringify(GlobalData)); } 
  catch(e) { showToast('Aviso: progresso não guardado (armazenamento bloqueado)'); }
  updateBank(); 
}

// Determina o título do jogador a partir do progresso global.
function getPlayerTitle(saveData) {
  const stars  = (saveData.progress || []).reduce((s,v)=>s+(v||0),0);
  const lights = (saveData.lights   || []).length;
  if (lights >= 10)            return { name: 'Lendário',   color: '#ffd700' };
  if (stars >= 220 || lights >= 7) return { name: 'Sénior',  color: '#ee88ff' };
  if (stars >= 120 || lights >= 4) return { name: 'Veterano',color: '#7effb2' };
  if (stars >= 40  || lights >= 1) return { name: 'Aventureiro', color: '#88ccff' };
  return { name: 'Iniciante', color: '#aaaaaa' };
}

function renderProfiles() {
  const list = document.getElementById('profiles-list'); list.innerHTML = '';
  GlobalData.profiles.forEach((p, idx) => {
    const stars  = (p.data.progress || []).reduce((sum, s) => sum + (s || 0), 0);
    const lights = (p.data.lights   || []).length;
    const title  = getPlayerTitle(p.data);
    const d = document.createElement('div'); d.className = 'profile-card';
    d.innerHTML = `
      <div class="profile-info" onclick="selectProfile(${idx})">
        <div class="profile-row">
          <span class="profile-name">${escapeHtml(p.name)}</span>
          <span class="profile-title" style="background:${title.color}22;color:${title.color};border-color:${title.color}66">${title.name}</span>
        </div>
        <span class="profile-stats">⭐ ${stars} · ✨ ${lights}/10 · 🪙 ${p.data.coins}</span>
      </div>
      <div class="profile-actions">
        <button class="profile-edit"   title="Mudar nome"     onclick="renameProfile(${idx}, arguments[0]||window.event)">✏️</button>
        <button class="profile-reset"  title="Reset de progresso" onclick="resetProfileProgress(${idx}, arguments[0]||window.event)">🔄</button>
        <button class="profile-delete" title="Apagar perfil"  onclick="deleteProfile(${idx}, arguments[0]||window.event)">✕</button>
      </div>`;
    list.appendChild(d);
  });
}

// Escape simples para evitar HTML injection nos nomes
function escapeHtml(s) {
  return String(s||'').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

function renameProfile(idx, event) {
  event && event.stopPropagation();
  const cur = GlobalData.profiles[idx];
  const newName = prompt('Novo nome para o perfil:', cur.name);
  if (newName && newName.trim().length > 0) {
    cur.name = newName.trim().substring(0, 15);
    localStorage.setItem('yutaGlobal', JSON.stringify(GlobalData));
    renderProfiles();
    if (idx === currentProfileIdx) updateTitleSubtitle();
  }
}

function resetProfileProgress(idx, event) {
  event && event.stopPropagation();
  const cur = GlobalData.profiles[idx];
  if (!confirm(`Reiniciar TODO o progresso de "${cur.name}"?\n\nEstrelas, luzes, missões e moedas serão perdidas. Skins e formas desbloqueadas mantêm-se.`)) return;
  // Mantém unlocks de skins (cosmético) e o nome; reseta tudo o resto.
  const keepUnlocked = JSON.parse(JSON.stringify(cur.data.unlocked || {}));
  const keepEquipped = JSON.parse(JSON.stringify(cur.data.equipped || {}));
  cur.data = getDefaultSave();
  cur.data.unlocked = keepUnlocked;
  cur.data.equipped = keepEquipped;
  cur.data.progress[0] = 0; // primeira fase desbloqueada
  localStorage.setItem('yutaGlobal', JSON.stringify(GlobalData));
  renderProfiles();
  if (idx === currentProfileIdx) {
    Save = cur.data;
    updateTitleSubtitle();
    updateBank();
  }
  showToast('🔄 Progresso reiniciado.');
}

function createNewProfile() {
  const name = prompt("Nome do novo jogador:");
  if(name && name.trim().length > 0) {
    let newSave = getDefaultSave(); newSave.progress[0] = 0;
    GlobalData.profiles.push({ name: name.trim().substring(0,15), data: newSave });
    localStorage.setItem('yutaGlobal', JSON.stringify(GlobalData)); renderProfiles();
  }
}

function deleteProfile(idx, event) {
  event.stopPropagation();
  if(GlobalData.profiles.length === 1) { alert("Não podes apagar o último perfil!"); return; }
  if(confirm(`Apagar o perfil "${GlobalData.profiles[idx].name}" para sempre?`)) { GlobalData.profiles.splice(idx, 1); localStorage.setItem('yutaGlobal', JSON.stringify(GlobalData)); renderProfiles(); }
}

function selectProfile(idx) {
  currentProfileIdx = idx; Save = GlobalData.profiles[idx].data;
  updateTitleSubtitle();
  let lastUnl = Save.progress.indexOf(null); if(lastUnl === -1) lastUnl = 99; if(lastUnl === 0) lastUnl = 0;
  applyTheme(lastUnl); updateBank(); showScreen('title-screen');
}

function updateTitleSubtitle() {
  if(!Save || !GlobalData.profiles[currentProfileIdx]) return;
  const name = GlobalData.profiles[currentProfileIdx].name;
  const title = getPlayerTitle(Save);
  const lights = (Save.lights || []).length;
  let lightsHtml = '';
  if(lights > 0) {
    lightsHtml = '<div class="title-lights">' +
      THEMES.map((t,i)=> Save.lights.includes(i)
          ? `<span class="title-light on" title="${t.name}" style="color:${t.lightColor}">${t.lightEmoji}</span>`
          : `<span class="title-light">·</span>`
      ).join('') + `</div><div class="title-lights-count">${lights}/10 mundos salvos</div>`;
  }
  document.getElementById('current-player-name').innerHTML =
      `Bem-vindo(a), <b>${escapeHtml(name)}</b>!` +
      `<div class="player-title-pill" style="background:${title.color}22;color:${title.color};border-color:${title.color}66">` +
      `🎖️ ${title.name}</div>` +
      lightsHtml;
}

function updateBank(temp = false) { document.getElementById('bank-total').textContent = Save.coins + (temp ? coinsThisRun : 0); }

// ════════════════════════════════════════
// CATÁLOGO DA LOJA E TEMAS
// ════════════════════════════════════════
const CATALOG = {
  // Tons de pele em paleta pastel — confortáveis aos olhos para sessões longas.
  // Cada um tem c1 (pele primária) e c2 (sombra suave).
  skin: [
    { id: 0,  name: 'Pêssego',    c1: '#ffd9b8', c2: '#e0a880', cost: 0  },
    { id: 1,  name: 'Rosa',       c1: '#ffc4cc', c2: '#d68892', cost: 10 },
    { id: 2,  name: 'Lavanda',    c1: '#e0c8ff', c2: '#a884d0', cost: 15 },
    { id: 3,  name: 'Carvão',     c1: '#7a7088', c2: '#3a3848', cost: 20 },
    { id: 4,  name: 'Menta',      c1: '#c8f0e0', c2: '#7ac0a8', cost: 25 },
    { id: 5,  name: 'Arco-íris',  c1: '#ffd9b8', c2: '#e0a880', isRainbow: true, cost: 50 },
    { id: 6,  name: 'Lendária',   c1: '#fff0c0', c2: '#e0c060', exclusive: true, cost: 0 },
    { id: 7,  name: 'Céu',        c1: '#c0e0ff', c2: '#7aa8d0', cost: 18 },
    { id: 8,  name: 'Esmeralda',  c1: '#c8ffd8', c2: '#7ac890', cost: 22 },
    { id: 9,  name: 'Pétala',     c1: '#ffd0e8', c2: '#d088a8', cost: 22 },
    { id: 10, name: 'Coral',      c1: '#ffc0a0', c2: '#d08868', cost: 18 },
    { id: 11, name: 'Aurora',     c1: '#d4c0ff', c2: '#9080c0', cost: 35 },
    { id: 12, name: 'Caramelo',   c1: '#d8a878', c2: '#9c7048', cost: 30 },
    { id: 13, name: 'Sol',        c1: '#fff0a8', c2: '#d8b860', cost: 24 }
  ],
  // ── Forma única humanoide (estrutura fixa). Mantida para compatibilidade. ──
  shape: [
    { id: 0, name: 'Yuta', cost: 0, type: 'humanoid', hasLimbs: true, eyeY: -0.10, baseY: 0.95, bodyW: 1.0 }
  ],
  // ── CABELOS ── style + cor + género (boy/girl/any).
  // Universal (any): qualquer género. Específicos só aparecem para o género certo.
  hair: [
    { id: 0,  name: 'Castanho',   cost: 0,  style: 'short',     color: '#5a3a1a', forGender: 'any'  },
    { id: 1,  name: 'Loiro',      cost: 8,  style: 'short',     color: '#e8c87a', forGender: 'any'  },
    { id: 2,  name: 'Ruivo',      cost: 8,  style: 'short',     color: '#cc4a1a', forGender: 'any'  },
    { id: 3,  name: 'Comprido',   cost: 14, style: 'long',      color: '#3a2010', forGender: 'girl' },
    { id: 4,  name: 'Crista',     cost: 18, style: 'mohawk',    color: '#aa00ff', forGender: 'boy'  },
    { id: 5,  name: 'Cacheado',   cost: 16, style: 'curly',     color: '#5a3a1a', forGender: 'any'  },
    { id: 6,  name: 'Trança',     cost: 22, style: 'braid',     color: '#3a2010', forGender: 'girl' },
    { id: 7,  name: 'Branco',     cost: 25, style: 'short',     color: '#f0f0f0', forGender: 'any'  },
    { id: 8,  name: 'Espetado',   cost: 18, style: 'spiky',     color: '#1a1a2a', forGender: 'boy'  },
    { id: 9,  name: 'Careca',     cost: 6,  style: 'bald',      color: 'transparent', forGender: 'any' },
    { id: 10, name: 'Arco-íris',  cost: 35, style: 'spiky',     color: 'rainbow', forGender: 'any'  },
    // Cabelos novos
    { id: 11, name: 'Twintails',  cost: 24, style: 'twintails', color: '#ff88aa', forGender: 'girl' },
    { id: 12, name: 'Bob',        cost: 16, style: 'bob',       color: '#3a2010', forGender: 'girl' },
    { id: 13, name: 'Princesa',   cost: 28, style: 'princess',  color: '#e8c87a', forGender: 'girl' },
    { id: 14, name: 'Buzz Cut',   cost: 10, style: 'buzz',      color: '#3a2010', forGender: 'boy'  },
    { id: 15, name: 'Surfista',   cost: 16, style: 'surfer',    color: '#e8c87a', forGender: 'boy'  }
  ],
  // Roupas em paleta pastel — cor primária + acento. forGender: any/girl/boy.
  outfit: [
    { id: 0,  name: 'T-Shirt Azul',     cost: 0,  style: 'tshirt',    primary: '#7faaff', accent: '#fffaf0', forGender: 'any'  },
    { id: 1,  name: 'T-Shirt Vermelha', cost: 8,  style: 'tshirt',    primary: '#ff8a9a', accent: '#fff5a8', forGender: 'any'  },
    { id: 2,  name: 'T-Shirt Verde',    cost: 8,  style: 'tshirt',    primary: '#88dba8', accent: '#fffaf0', forGender: 'any'  },
    { id: 3,  name: 'Kimono',           cost: 18, style: 'kimono',    primary: '#d96670', accent: '#ffd870', forGender: 'any'  },
    { id: 4,  name: 'Capa Mágica',      cost: 22, style: 'cape',      primary: '#5a4a8a', accent: '#c890ff', forGender: 'any'  },
    { id: 5,  name: 'Fato',             cost: 25, style: 'suit',      primary: '#5a6080', accent: '#fff5e0', forGender: 'any'  },
    { id: 6,  name: 'Pijama',           cost: 14, style: 'striped',   primary: '#a8c4f0', accent: '#fff5e0', forGender: 'any'  },
    { id: 7,  name: 'Espacial',         cost: 30, style: 'space',     primary: '#9bc8f0', accent: '#ff9ec8', forGender: 'any'  },
    { id: 8,  name: 'Lendária',         cost: 0,  style: 'royal',     primary: '#ffd870', accent: '#fff5e0', forGender: 'any', exclusive: true },
    // Roupas femininas
    { id: 9,  name: 'Vestido Rosa',     cost: 16, style: 'dress',     primary: '#ff9eb5', accent: '#fff5e0', forGender: 'girl' },
    { id: 10, name: 'Vestido Azul',     cost: 16, style: 'dress',     primary: '#88c0ff', accent: '#fffaf0', forGender: 'girl' },
    { id: 11, name: 'Saia Lilás',       cost: 14, style: 'skirt',     primary: '#c8a8ff', accent: '#fff5e0', forGender: 'girl' },
    { id: 12, name: 'Princesa',         cost: 32, style: 'gown',      primary: '#ffd0e8', accent: '#ffd870', forGender: 'girl' }
  ],
  face: [
    { id: 0,  name: 'Sorriso',     cost: 0  },
    { id: 1,  name: 'Sério',       cost: 5  },
    { id: 2,  name: 'Zangado',     cost: 10 },
    { id: 3,  name: 'Óculos',      cost: 15 },
    { id: 4,  name: 'Sono',        cost: 15 },
    { id: 5,  name: 'Pirata',      cost: 20 },
    // Novas carinhas
    { id: 6,  name: 'Apaixonado',  cost: 20 },
    { id: 7,  name: 'Surpreso',    cost: 12 },
    { id: 8,  name: 'Travesso',    cost: 14 },
    { id: 9,  name: 'Cool',        cost: 18 }, // óculos de sol
    { id: 10, name: 'Choroso',     cost: 12 },
    { id: 11, name: 'Bigode',      cost: 18 }
  ],
  acc: [
    { id: 0, name: 'Nenhum',   cost: 0,  emoji: '' },
    // Acessórios — todos respeitam o humanoide (assentam na cabeça)
    { id: 1, name: 'Coroa',    cost: 20, emoji: '👑' },
    { id: 2, name: 'Cartola',  cost: 15, emoji: '🎩' },
    { id: 3, name: 'Laço',     cost: 10, emoji: '🎀' },
    { id: 4, name: 'Auréola',  cost: 25, emoji: '😇', isHalo: true },
    { id: 5, name: 'Fones',    cost: 30, emoji: '🎧' },
    { id: 6, name: 'Antena',   cost: 14, kind: 'antenna' },
    // Asas removidas — não compactam com humanoid; o slot 7 fica como Capacete espacial.
    { id: 7, name: 'Capacete', cost: 22, kind: 'helmet' },
    { id: 8, name: 'Boné',     cost: 12, emoji: '🧢' },
    { id: 9, name: 'Estrela',  cost: 20, emoji: '⭐' }
  ],
  trail: [
    { id: 0, name: 'Luz Básica', cost: 0,  color: 'theme'   },
    { id: 1, name: 'Fogo',       cost: 20, color: '#ff4400' },
    { id: 2, name: 'Água',       cost: 20, color: '#00aaff' },
    { id: 3, name: 'Tóxico',     cost: 25, color: '#aa00ff' },
    { id: 4, name: 'Ouro',       cost: 40, color: '#ffd700' },
    { id: 5, name: 'Estrela-do-mar', cost: 30, color: '#ff66cc' },
    { id: 6, name: 'Plasma',     cost: 45, color: '#00ffaa' }
  ],
  pet: [
    { id: 0, name: 'Nenhum',      cost: 0,  emoji: ''  },
    { id: 1, name: 'Fantasma',    cost: 25, emoji: '👻' },
    { id: 2, name: 'Gato',        cost: 30, emoji: '🐱' },
    { id: 3, name: 'Slime',       cost: 20, emoji: '💧' },
    { id: 4, name: 'Mini-Buraco', cost: 50, emoji: '🌀' },
    { id: 5, name: 'Morcego',     cost: 35, emoji: '🦇' },
    // Novos pets
    { id: 6, name: 'Pinguim',     cost: 28, emoji: '🐧' },
    { id: 7, name: 'Coelho',      cost: 22, emoji: '🐰' },
    { id: 8, name: 'Robô',        cost: 40, emoji: '🤖' },
    { id: 9, name: 'Polvinho',    cost: 32, emoji: '🐙' },
    { id:10, name: 'Sapo',        cost: 18, emoji: '🐸' }
  ],
  gadget: [
    { id: 'freeze', name: 'Congelador (3x)', cost: 10, emoji: '❄️' },
    { id: 'shield', name: 'Escudo (1x)',     cost: 15, emoji: '🛡️' },
    { id: 'warp',   name: 'Salto (1x)',      cost: 12, emoji: '🌀' }
  ]
};

// ════════════════════════════════════════
// 10 MUNDOS — cada um é um Planeta a salvar do Buraco Negro
// ════════════════════════════════════════
const THEMES = [
  { name: "Lumina", title: "Planeta Lumina",   subtitle: "O Berço Estelar",
    bg: '#12002a', accent: '#ff5dc8', pColor: '#ffffff', wallColor: '#2a0044',
    floor1: 'rgba(0,0,0,0.2)', floor2: 'rgba(0,0,0,0.4)', detail: 'stars',
    eColor: '#00ffcc', eType: 'alien', lightColor: '#ff5dc8', lightEmoji: '🌸',
    icon: '🌌' },
  { name: "Verdana", title: "Planeta Verdana",  subtitle: "Floresta Eterna",
    bg: '#001a0a', accent: '#00ff44', pColor: '#22cc44', wallColor: '#1a4a24',
    floor1: 'rgba(10,40,20,0.4)', floor2: 'rgba(10,50,20,0.6)', detail: 'grass',
    eColor: '#ff6600', eType: 'bug', lightColor: '#7effb2', lightEmoji: '🍃',
    icon: '🌳' },
  { name: "Glaciar",  title: "Planeta Glaciar",  subtitle: "Coração de Cristal",
    bg: '#001a2a', accent: '#00ffff', pColor: '#ffffff', wallColor: '#bcebf0',
    floor1: 'rgba(200,240,255,0.2)', floor2: 'rgba(200,240,255,0.4)', detail: 'ice',
    eColor: '#ffffff', eType: 'cube', lightColor: '#aaf0ff', lightEmoji: '❄️',
    icon: '🧊' },
  { name: "Solara",   title: "Planeta Solara",   subtitle: "Dunas Douradas",
    bg: '#2a1a00', accent: '#ffaa00', pColor: '#ffcc00', wallColor: '#5c4314',
    floor1: 'rgba(92,67,20,0.3)', floor2: 'rgba(92,67,20,0.5)', detail: 'sand',
    eColor: '#ff0000', eType: 'scorpion', lightColor: '#ffd700', lightEmoji: '☀️',
    icon: '🏜️' },
  { name: "Aquaris",  title: "Planeta Aquaris",  subtitle: "Abismo Vivo",
    bg: '#00002a', accent: '#0055ff', pColor: '#00aaff', wallColor: '#002266',
    floor1: 'rgba(0,30,100,0.3)', floor2: 'rgba(0,40,120,0.5)', detail: 'bubbles',
    eColor: '#ff0088', eType: 'jelly', lightColor: '#33aaff', lightEmoji: '🌊',
    icon: '🌊' },
  { name: "Antiga",   title: "Planeta Antiga",   subtitle: "Ruínas dos Esquecidos",
    bg: '#1a1a1a', accent: '#aaaaaa', pColor: '#cccccc', wallColor: '#333333',
    floor1: 'rgba(40,40,40,0.5)', floor2: 'rgba(60,60,60,0.5)', detail: 'cracks',
    eColor: '#44ff00', eType: 'ghost', lightColor: '#cccccc', lightEmoji: '🏛️',
    icon: '🗿' },
  { name: "Mecanis",  title: "Planeta Mecanis",  subtitle: "Forja das Máquinas",
    bg: '#2a0000', accent: '#ff5500', pColor: '#ffaa00', wallColor: '#551111',
    floor1: 'rgba(50,0,0,0.4)', floor2: 'rgba(70,0,0,0.4)', detail: 'gears',
    eColor: '#ffff00', eType: 'robot', lightColor: '#ff8800', lightEmoji: '⚙️',
    icon: '🤖' },
  { name: "Prismata", title: "Planeta Prismata", subtitle: "Catedral de Cristal",
    bg: '#1a002a', accent: '#ee00ff', pColor: '#ff88ff', wallColor: '#4a0066',
    floor1: 'rgba(80,0,120,0.3)', floor2: 'rgba(100,0,150,0.3)', detail: 'crystals',
    eColor: '#00ffff', eType: 'shard', lightColor: '#ee88ff', lightEmoji: '💎',
    icon: '💎' },
  { name: "Pyros",    title: "Planeta Pyros",    subtitle: "Núcleo Ardente",
    bg: '#2a0a00', accent: '#ff4400', pColor: '#ff2200', wallColor: '#661a00',
    floor1: 'rgba(100,20,0,0.4)', floor2: 'rgba(120,30,0,0.5)', detail: 'lava',
    eColor: '#ffffff', eType: 'fire', lightColor: '#ff6622', lightEmoji: '🔥',
    icon: '🌋' },
  { name: "Vóid",     title: "O Buraco Negro",   subtitle: "Fim de Tudo",
    bg: '#000000', accent: '#ffffff', pColor: '#aa44ff', wallColor: '#222222',
    floor1: 'rgba(20,20,20,0.6)', floor2: 'rgba(30,30,30,0.6)', detail: 'void',
    eColor: '#ff0044', eType: 'shadow', lightColor: '#ffffff', lightEmoji: '✨',
    icon: '🕳️' }
];

// ════════════════════════════════════════
// 10 BOSSES — um único guardião por mundo (níveis 9, 19, ..., 99)
// type: 'chase' = persegue (níveis 9, 29, 49, 69, 89)
// type: 'survival' = lasers, sobreviver X turnos (níveis 19, 39, 59, 79, 99)
// ════════════════════════════════════════
const BOSSES = [
  { idx: 0, level: 9,  name: "Xharo, o Devorador",       title: "Guardião Alienígena de Lumina",
    desc: "Uma criatura sem rosto, alimentada pelo vácuo. Persegue cada movimento.",
    color: '#00ffcc', shape: 'alien', type: 'chase' },
  { idx: 1, level: 19, name: "Mãe-Raiz Veridis",          title: "Coração Corrompido de Verdana",
    desc: "Raízes antigas tornaram-se em lasers de seiva. Esconde-te entre as sombras.",
    color: '#ff6600', shape: 'flower', type: 'survival', surviveTurns: 12 },
  { idx: 2, level: 29, name: "Krystallos, o Frio",        title: "Gigante de Glaciar",
    desc: "Cada passo seu congela um continente. Foge antes de seres cristalizado.",
    color: '#aaf0ff', shape: 'crystal', type: 'chase' },
  { idx: 3, level: 39, name: "Solúfar, Rei das Areias",   title: "Tirano de Solara",
    desc: "Dispara raios de sol concentrado em forma de cruz e em diagonal. Estuda o ritmo.",
    color: '#ffaa00', shape: 'eye',     type: 'survival', surviveTurns: 14 },
  { idx: 4, level: 49, name: "Leviatã Abissal",            title: "Senhor de Aquaris",
    desc: "Uma sombra colossal nasce das profundezas. Não pares de nadar.",
    color: '#ff0088', shape: 'tentacle', type: 'chase' },
  { idx: 5, level: 59, name: "Necrarch, o Esquecido",      title: "Espectro de Antiga",
    desc: "O fantasma do rei antigo dispara em anel e em cruz, alternando. Aproveita as pausas.",
    color: '#44ff00', shape: 'skull',  type: 'survival', surviveTurns: 16 },
  { idx: 6, level: 69, name: "Ferrum-9000",                title: "Núcleo de Mecanis",
    desc: "Uma máquina com mil olhos. Persegue-te com algoritmos perfeitos — 2 passos por turno.",
    color: '#ffff00', shape: 'robot',  type: 'chase' },
  { idx: 7, level: 79, name: "Reina de Prismata",          title: "Rainha dos Mil Cristais",
    desc: "Refracta a luz em estrela de 8 pontas. Espera o ritmo dela e move-te entre os feixes.",
    color: '#00ffff', shape: 'gem',    type: 'survival', surviveTurns: 12 },
  { idx: 8, level: 89, name: "Ignis, o Núcleo Vivo",       title: "Coração de Pyros",
    desc: "Magma puro, com forma. Persegue-te e queima o chão por onde passa.",
    color: '#ff2200', shape: 'flame',  type: 'chase' },
  { idx: 9, level: 99, name: "VÓID, a Entidade Sombria",   title: "O Centro do Buraco Negro",
    desc: "Cruz + diagonal + anel ao mesmo tempo, mas com pausas. Estuda o batimento.",
    color: '#ff0044', shape: 'void',   type: 'survival', surviveTurns: 16 }
];

function getBossForLevel(idx) {
  // Níveis terminados em 9 e 19 dentro de cada décima são bosses.
  // Mapeamento: nível 9 -> boss 0 (mundo 1), 19 -> boss 1 (mundo 2), ..., 99 -> boss 9 (mundo 10).
  if (idx % 10 !== 9) return null;
  return BOSSES[Math.floor(idx / 10)] || null;
}

// ── Mini-bosses (níveis 6, 16, 26, ..., 96) ──
// Eco/servo do boss principal do mundo. Tem visual menor e padrão simplificado.
const MINI_BOSSES = [
  { name: "Servo de Xharo",      title: "Sombra Devoradora" },
  { name: "Broto da Mãe-Raiz",   title: "Espinho Vivo" },
  { name: "Estilhaço Krystal",   title: "Fragmento Gélido" },
  { name: "Sentinela de Solúfar",title: "Olho do Sol" },
  { name: "Filhote do Leviatã",  title: "Tentáculo Faminto" },
  { name: "Sussurro Antigo",     title: "Eco do Rei" },
  { name: "Sub-Bot 9000",        title: "Sub-rotina Mortal" },
  { name: "Cristal Sonante",     title: "Coro de Reina" },
  { name: "Faísca de Ignis",     title: "Cinza Ardente" },
  { name: "Sombra do VÓID",      title: "Eco do Vazio" }
];
function getMiniBossForLevel(idx) {
  // Mini-boss aparece no nível N+6 de cada mundo (6, 16, 26, ..., 96)
  if (idx % 10 !== 6) return null;
  return MINI_BOSSES[Math.floor(idx / 10)] || null;
}

// ════════════════════════════════════════
// HISTÓRIA — uma jornada de 10 mundos.
// Cada Capítulo tem: intro (no início do mundo) + boss (antes da fase boss).
// ════════════════════════════════════════
const STORY = {
  // ── Capítulo 1 — Lumina ──
  0:  { title: "A Última Luz",
        text: "Sou o Yuta. Um Buraco Negro engoliu metade do universo. Cada planeta caído apaga-se das estrelas. Vou recolher a Luz que resta — uma a uma — e devolver a vida aos mundos. Lumina foi o primeiro a chamar." },
  4:  { title: "Sopro de Estrela",
        text: "Os habitantes de Lumina deixaram fragmentos de luz nas ruas. Apanha-os depressa, antes que o tempo acabe!" },
  9:  { title: "Xharo, o Devorador",
        text: "Sinto-o nas paredes. Xharo é a sombra que tomou Lumina — sem rosto, sem pena. Move-se quando eu me movo. Cada passo conta." },

  // ── Capítulo 2 — Verdana ──
  10: { title: "Verdana, a Verde",
        text: "A primeira Luz brilha no meu peito. Sigo para Verdana — antes uma floresta cantada por mil rios, agora apodrecida pela ausência de sol." },
  19: { title: "Mãe-Raiz Veridis",
        text: "A própria floresta foi tornada em arma. Veridis dispara lasers de seiva ardente em cruz. Esconde-te. Resiste. Sobrevive." },

  // ── Capítulo 3 — Glaciar ──
  20: { title: "Glaciar, o Cristal",
        text: "Duas Luzes acesas. À frente, um planeta de gelo eterno. Cuidado: aqui o chão pode mentir-te." },
  24: { title: "Trilho de Cometa",
        text: "Os ventos de Glaciar trazem moedas de gelo. Sê veloz — usa-as para comprar Gadgets." },
  29: { title: "Krystallos, o Frio",
        text: "Krystallos quer congelar-te como a tudo o resto. Não pares. Quem pára, vira estátua." },

  // ── Capítulo 4 — Solara ──
  30: { title: "Solara, a Dourada",
        text: "Três Luzes seguram-me. Solara já foi um sol. Hoje é só areia e sede — e algo respira sob as dunas." },
  39: { title: "Solúfar, Rei das Areias",
        text: "Solúfar dispara raios em cruz e em diagonal. Estuda o ritmo. Sobrevive ao deserto vivo." },

  // ── Capítulo 5 — Aquaris ──
  40: { title: "Aquaris, o Abismo",
        text: "Mergulho no quinto mundo. Os corais cantam em silêncio. Algo enorme dorme cá no fundo." },
  49: { title: "Leviatã Abissal",
        text: "O Leviatã acordou. Uma sombra do tamanho de uma cidade persegue-me pela água. Nada com vida." },

  // ── Capítulo 6 — Antiga ──
  50: { title: "Antiga, dos Esquecidos",
        text: "Metade do caminho. Antiga é só estátuas e silêncio. Mas o silêncio aqui... olha de volta." },
  59: { title: "Necrarch, o Esquecido",
        text: "O fantasma de um rei antigo. Dispara feixes etéreos por todos os corredores. Sobrevive ao trono dele." },

  // ── Capítulo 7 — Mecanis ──
  60: { title: "Mecanis, a Forja",
        text: "Sete Luzes. O sétimo mundo é máquina pura — engrenagens vivas, fumo eterno. Aqui a vida nasce do metal." },
  69: { title: "Ferrum-9000",
        text: "Ferrum tem mil olhos e zero piedade. Calcula cada um dos teus passos. Engana-o." },

  // ── Capítulo 8 — Prismata ──
  70: { title: "Prismata, dos Mil Cristais",
        text: "O ar canta neste mundo. Cada cristal lembra-se de uma estrela morta. Pisa com cuidado." },
  79: { title: "Reina de Prismata",
        text: "A Rainha refracta a luz em lasers prismáticos. O padrão dela é caos. Sobrevive à sua música." },

  // ── Capítulo 9 — Pyros ──
  80: { title: "Pyros, o Coração Vivo",
        text: "Nove mundos perdidos, nove Luzes recolhidas. Pyros queima — mas nem o lume pára um Yuta cheio de luz." },
  89: { title: "Ignis, o Núcleo Vivo",
        text: "Magma com forma. Cada batida sua queima o chão. Persegue-me a cada batimento. Quase lá." },

  // ── Capítulo 10 — Vóid ──
  90: { title: "O Buraco Negro",
        text: "Aqui não há chão. Não há céu. Apenas a Entidade que tudo engoliu. As nove Luzes brilham em mim — todos os mundos esperam." },
  99: { title: "VÓID, a Entidade Sombria",
        text: "É tudo ou nada, Yuta. Cada Luz que carregas é uma promessa. Devolve o universo." }
};

function checkStory(idx) {
  const s = STORY[idx];
  const isBoss = (idx % 10 === 9);
  const boss = getBossForLevel(idx);
  const isWorldStart = (idx % 10 === 0);
  const worldIdx = Math.floor(idx/10);

  // ── Presságio do mundo: cinemática ao entrar pela 1ª vez num novo mundo ──
  if (isWorldStart && Array.isArray(Save.omensSeen) && !Save.omensSeen.includes(worldIdx)) {
    pendingStoryLevel = idx;
    showOmen(idx);
    return true;
  }

  // ── Se for um Boss, mostra a tela cinematográfica de revelação ──
  if (isBoss && boss) {
    const worldIdx = Math.floor(idx/10);
    const theme = THEMES[worldIdx];
    document.getElementById('boss-reveal-name').textContent = boss.name;
    document.getElementById('boss-reveal-title').innerHTML =
        `<span class="bossreveal-icon">${theme.icon}</span> ${boss.title}`;
    document.getElementById('boss-reveal-desc').textContent = boss.desc;
    const tipEl = document.getElementById('boss-reveal-tip');
    if (tipEl) {
      tipEl.innerHTML = boss.type === 'survival'
        ? `<b>Modo:</b> Sobreviver · evita os feixes`
        : `<b>Modo:</b> Perseguição · chega à saída sem ser apanhado`;
    }
    // Aplicar paleta do mundo na própria tela
    applyTheme(idx);
    pendingStoryLevel = idx;
    showScreen('boss-reveal-screen');
    startBossRevealAnimation(idx);
    // Toca o leitmotif próprio do boss na revelação
    if (Audio.enabled) Audio.playBossTheme(boss.idx);
    return true;
  }

  // ── Caso contrário (intro de mundo, bónus, etc.) usa a tela de história normal ──
  if (s) {
    const worldIdx = Math.floor(idx/10);
    const theme = THEMES[worldIdx];
    const chapterLabel = idx === 0 ? "A Jornada Começa" : `Capítulo ${worldIdx+1}`;
    const title = (typeof s === 'object' && s.title) ? s.title : chapterLabel;
    const text  = (typeof s === 'object') ? s.text : s;

    document.getElementById('story-title').innerHTML =
        `<div class="story-chapter">${chapterLabel}</div>` +
        `<div class="story-mainTitle">${theme.icon} ${title}</div>` +
        `<div class="story-world">${theme.title} · <i>${theme.subtitle}</i></div>`;
    document.getElementById('story-text').textContent = text;
    pendingStoryLevel = idx;
    showScreen('story-screen'); return true;
  } return false;
}

// ════════════════════════════════════════
// PRESSÁGIO — Cinemática de 3s ao entrar num mundo novo
// Mostra o planeta a ser engolido pelo Buraco Negro, depois transita para a história.
// ════════════════════════════════════════
let omenAnimId = null, omenStart = 0, omenAutoTimer = null, omenWorldIdx = -1;

function showOmen(levelIdx) {
  const wIdx = Math.floor(levelIdx/10);
  const t = THEMES[wIdx]; if (!t) return;
  omenWorldIdx = wIdx;
  document.getElementById('omen-world').textContent = `Mundo ${wIdx+1} · ${t.name}`;
  document.getElementById('omen-subtitle').textContent = t.subtitle;
  applyTheme(levelIdx);
  showScreen('omen-screen');
  // Som ambiente: sopro grave a engolir
  if (Audio.enabled) {
    [t.lightColor ? 220 : 180, 160, 110, 80, 55].forEach((f,i) =>
      setTimeout(() => Audio.play(f, 'sawtooth', 0.55, 0.18), i*450));
  }
  startOmenAnimation();
  // Auto-avança ao fim de ~3.4s
  if (omenAutoTimer) clearTimeout(omenAutoTimer);
  omenAutoTimer = setTimeout(() => finishOmen(), 3400);
}

function finishOmen() {
  if (omenAutoTimer) { clearTimeout(omenAutoTimer); omenAutoTimer = null; }
  if (omenAnimId) { cancelAnimationFrame(omenAnimId); omenAnimId = null; }
  // Marca o mundo como visto
  if (omenWorldIdx >= 0 && !Save.omensSeen.includes(omenWorldIdx)) {
    Save.omensSeen.push(omenWorldIdx);
    saveData();
  }
  // Continua para a história / boss-reveal a partir da fase pendente
  const idx = pendingStoryLevel;
  if (idx === null || idx === undefined) { showScreen('level-screen'); return; }
  // Volta a passar por checkStory mas como omen já está visto, vai cair no story-screen normal
  pendingStoryLevel = null;
  if (!checkStory(idx)) {
    // Sem entrada de história? Inicia direto.
    startLevel(idx);
  }
}

function startOmenAnimation() {
  const cnv = document.getElementById('omen-canvas');
  if (!cnv) return;
  const octx = cnv.getContext('2d');
  const W = cnv.width, H = cnv.height;
  omenStart = performance.now();
  const t = THEMES[omenWorldIdx];

  function frame(ts) {
    const screen = document.querySelector('.screen.active');
    if (!screen || screen.id !== 'omen-screen') { omenAnimId = null; return; }
    octx.clearRect(0,0,W,H);

    // Tempo normalizado 0..1 ao longo de ~3.2s
    const elapsed = ts - omenStart;
    const T = Math.min(1, elapsed / 3200);

    // ── Estrelas de fundo (cintilam) ──
    octx.fillStyle = 'rgba(255,255,255,0.5)';
    for (let i=0;i<35;i++) {
      const sx = (i*73 + ts*0.01) % W;
      const sy = (i*97) % H;
      octx.globalAlpha = 0.2 + 0.6*Math.abs(Math.sin(ts*0.001 + i));
      octx.fillRect(sx, sy, 1.5, 1.5);
    }
    octx.globalAlpha = 1;

    // ── Planeta — começa centrado, é "puxado" para a direita conforme o tempo ──
    const startX = W * 0.32, endX = W * 0.85;
    const planetX = startX + (endX - startX) * Math.pow(T, 1.6);
    const planetY = H * 0.5;
    let planetR = 60 - 50 * Math.pow(T, 2);    // encolhe ao ser engolido
    if (planetR < 6) planetR = 6;
    const distort = Math.min(1, T*1.4);         // alongamento horizontal pelo "estiramento gravitacional"
    const stretchX = 1 + distort * 1.8;

    // Tremor crescente
    const shakeAmt = T < 0.5 ? T*5 : (1-T)*8;
    const shx = (Math.random()-0.5) * shakeAmt;
    const shy = (Math.random()-0.5) * shakeAmt;

    // Aura do planeta
    octx.save();
    octx.translate(planetX + shx, planetY + shy);
    const auraGrd = octx.createRadialGradient(0,0,planetR*0.4, 0,0,planetR*1.6);
    auraGrd.addColorStop(0, t.lightColor + 'aa');
    auraGrd.addColorStop(1, 'rgba(0,0,0,0)');
    octx.fillStyle = auraGrd;
    octx.beginPath(); octx.arc(0, 0, planetR*1.6, 0, Math.PI*2); octx.fill();

    // Corpo do planeta — esticado horizontalmente quando vai sendo sugado
    octx.scale(stretchX, 1);
    const bodyGrd = octx.createRadialGradient(-planetR*0.3, -planetR*0.3, planetR*0.1, 0, 0, planetR);
    bodyGrd.addColorStop(0, t.lightColor);
    bodyGrd.addColorStop(0.6, t.accent);
    bodyGrd.addColorStop(1, t.wallColor || '#000');
    octx.fillStyle = bodyGrd;
    octx.beginPath(); octx.arc(0, 0, planetR, 0, Math.PI*2); octx.fill();
    octx.restore();

    // Emoji do mundo flutuando sobre o planeta (até aparece o vácuo final)
    if (T < 0.85) {
      octx.save();
      octx.font = `${Math.floor(28 - 12*T)}px Arial`;
      octx.globalAlpha = 1 - T*0.8;
      octx.textAlign = 'center'; octx.textBaseline = 'middle';
      octx.fillText(t.icon, planetX + shx, planetY + shy);
      octx.restore();
    }

    // ── Buraco Negro — entra de fora pela direita conforme o tempo ──
    const holeX = W * 1.05 - W*0.45 * Math.min(1, T*1.2);
    const holeY = H * 0.5;
    const holeR = 22 + 70 * Math.min(1, T*1.3);
    // Anéis de distorção
    octx.save();
    octx.translate(holeX, holeY);
    for (let i=0;i<4;i++) {
      octx.strokeStyle = `rgba(170,68,255,${0.18+0.18*i})`;
      octx.lineWidth = 1.5;
      octx.beginPath();
      octx.arc(0, 0, holeR + i*8 + Math.sin(ts*0.005+i)*3, 0, Math.PI*2);
      octx.stroke();
    }
    // núcleo escuro
    const holeGrd = octx.createRadialGradient(0,0,2, 0,0,holeR);
    holeGrd.addColorStop(0, '#000');
    holeGrd.addColorStop(0.7, '#000');
    holeGrd.addColorStop(1, 'rgba(170,68,255,0)');
    octx.fillStyle = holeGrd;
    octx.beginPath(); octx.arc(0, 0, holeR, 0, Math.PI*2); octx.fill();
    octx.restore();

    // ── Linha de matéria a fluir do planeta para o buraco ──
    if (T > 0.25) {
      octx.strokeStyle = t.lightColor + 'cc';
      octx.lineWidth = 2;
      octx.beginPath();
      octx.moveTo(planetX + planetR*stretchX, planetY);
      // curva subtil
      const cpX = (planetX + holeX)/2;
      octx.quadraticCurveTo(cpX, planetY - 14*Math.sin(ts*0.01), holeX - holeR, holeY);
      octx.stroke();
    }

    // ── Vinheta escurecida nas bordas conforme T cresce ──
    const vig = octx.createRadialGradient(W/2, H/2, H*0.2, W/2, H/2, H*0.7);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, `rgba(0,0,0,${0.4 + 0.3*T})`);
    octx.fillStyle = vig; octx.fillRect(0,0,W,H);

    omenAnimId = requestAnimationFrame(frame);
  }
  if (omenAnimId) cancelAnimationFrame(omenAnimId);
  omenAnimId = requestAnimationFrame(frame);
}

// Animação loop dedicada à canvas da tela de revelação do boss
let bossRevealAnimId = null, bossRevealCtx = null;
function startBossRevealAnimation(levelIdx) {
  const boss = getBossForLevel(levelIdx);
  const cnv = document.getElementById('boss-reveal-canvas');
  if (!cnv || !boss) return;
  if (bossRevealAnimId) cancelAnimationFrame(bossRevealAnimId);
  bossRevealCtx = cnv.getContext('2d');
  // Vibração de "tela tremendo" quando entra
  cnv.classList.remove('shake'); void cnv.offsetWidth; cnv.classList.add('shake');
  // Guardamos o currentLevel temporariamente para que drawBossCenter desenhe o boss certo
  const savedLevel = currentLevel;
  currentLevel = levelIdx;

  function frame(ts) {
    // Pára quando saímos da tela
    const screen = document.querySelector('.screen.active');
    if (!screen || screen.id !== 'boss-reveal-screen') {
      currentLevel = savedLevel;
      bossRevealAnimId = null;
      return;
    }
    bossRevealCtx.clearRect(0, 0, cnv.width, cnv.height);
    // Anel de aura pulsante na cor do boss
    bossRevealCtx.save();
    bossRevealCtx.translate(cnv.width/2, cnv.height/2);
    const auraR = 70 + Math.sin(ts*0.004)*5;
    const grd = bossRevealCtx.createRadialGradient(0,0,20, 0,0,auraR);
    grd.addColorStop(0, boss.color + 'cc');
    grd.addColorStop(1, 'transparent');
    bossRevealCtx.fillStyle = grd;
    bossRevealCtx.beginPath(); bossRevealCtx.arc(0,0,auraR,0,Math.PI*2); bossRevealCtx.fill();
    bossRevealCtx.restore();
    // Reaproveita drawBossCenter (que já lê o currentLevel) — usa um TILE maior só visualmente
    const themeForBoss = THEMES[Math.floor(levelIdx/10)];
    // Boss imponente: usa rOverride para encher o canvas de revelação
    drawBossCenter(bossRevealCtx, cnv.width/2, cnv.height/2, ts, themeForBoss, cnv.width*0.32);
    bossRevealAnimId = requestAnimationFrame(frame);
  }
  bossRevealAnimId = requestAnimationFrame(frame);
}
function closeStory() {
  if(pendingStoryLevel !== null) {
    const idx = pendingStoryLevel;
    pendingStoryLevel = null;
    startLevel(idx);
  } else {
    showScreen('game-screen');
  }
}

let _lastWorldShown = -1;
function applyTheme(idx) {
  const worldIdx = Math.floor(idx/10) % THEMES.length;
  const t = THEMES[worldIdx];
  document.documentElement.style.setProperty('--bg', t.bg);
  document.documentElement.style.setProperty('--accent', t.accent);
  document.documentElement.style.setProperty('--world-light', t.lightColor);
  // O cabeçalho do mapa mostra o ícone, o nome do planeta e o subtítulo poético.
  const mt = document.getElementById('map-title');
  if (mt) {
    mt.innerHTML =
      `<span class="map-icon">${t.icon}</span> ` +
      `<span class="map-world">${t.title}</span>` +
      `<div class="map-subtitle">${t.subtitle}</div>`;
  }
  // Toast de "novo tema" — apenas quando muda mesmo de mundo.
  if (_lastWorldShown !== -1 && _lastWorldShown !== worldIdx) {
    showThemeToast(worldIdx);
  }
  _lastWorldShown = worldIdx;
}

// Toast persistente "Novo Mundo" — usa-se sempre que mudamos de mundo.
function showThemeToast(worldIdx) {
  const t = THEMES[worldIdx]; if (!t) return;
  const el = document.getElementById('theme-toast'); if (!el) return;
  document.getElementById('tt-icon').textContent = t.icon;
  document.getElementById('tt-name').textContent = t.title;
  document.getElementById('tt-sub').textContent  = t.subtitle;
  el.classList.remove('show'); void el.offsetWidth;
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 3200);
  if (Audio.enabled) Audio.power();
}

// ════════════════════════════════════════
// MISSÕES PROGRESSIVAS — cada uma tem múltiplos tiers que sobem ao serem cumpridos.
// ════════════════════════════════════════
const MISSIONS = [
  { id: 'capitalista', icon: '💰', title: 'Capitalista',  desc: 'Acumula moedas (carteira atual)',
    tiers: [
      { goal: 100, reward: 50  },
      { goal: 250, reward: 100 },
      { goal: 500, reward: 200 }
    ] },
  { id: 'estrelado',   icon: '🌟', title: 'Estrelado',     desc: 'Conquista fases com 3⭐',
    tiers: [
      { goal: 10,  reward: 50  },
      { goal: 30,  reward: 150 },
      { goal: 60,  reward: 300 }
    ] },
  { id: 'explorador',  icon: '🪐', title: 'Explorador',    desc: 'Salva mundos do Buraco Negro',
    tiers: [
      { goal: 1,   reward: 30  },
      { goal: 5,   reward: 100 },
      { goal: 10,  reward: 300 }
    ] },
  { id: 'intocavel',   icon: '👑', title: 'Intocável',     desc: 'Vence Bosses sem usar Dicas',
    tiers: [
      { goal: 1,   reward: 30  },
      { goal: 3,   reward: 70  },
      { goal: 6,   reward: 150 }
    ] },
  { id: 'sobrevivente',icon: '🛡️', title: 'Sobrevivente',  desc: 'Passa Sobrevivência sem gadgets',
    tiers: [
      { goal: 1,   reward: 40  },
      { goal: 3,   reward: 100 }
    ] },
  { id: 'speedrunner', icon: '⏱️', title: 'Speedrunner',   desc: 'Acaba bónus com 5s+ de sobra',
    tiers: [
      { goal: 1,   reward: 25  },
      { goal: 5,   reward: 90  }
    ] },
  { id: 'cacador',     icon: '⚔️', title: 'Caçador',       desc: 'Derrota mini-bosses',
    tiers: [
      { goal: 3,   reward: 40  },
      { goal: 7,   reward: 90  }
    ] },
  { id: 'rato',        icon: '🐭', title: 'Rato de Lab.',  desc: 'Morre muitas vezes no mesmo nível',
    tiers: [
      { goal: 5,   reward: 20  },
      { goal: 10,  reward: 50  }
    ] },
  { id: 'colecionador',icon: '🎭', title: 'Colecionador',  desc: 'Compra todas as carinhas da loja',
    tiers: [
      { goal: 1,   reward: 'skin-legendary' }
    ] },
  { id: 'perfeccionista', icon: '💎', title: 'Perfeccionista', desc: 'Conclui um mundo inteiro com 3⭐ em todas as fases',
    tiers: [
      { goal: 1,   reward: 80  },
      { goal: 3,   reward: 200 },
      { goal: 10,  reward: 600 }
    ] },
  { id: 'pacifista',   icon: '☮️', title: 'Pacifista',     desc: 'Conclui fases sem usar gadgets',
    tiers: [
      { goal: 5,   reward: 30  },
      { goal: 15,  reward: 80  },
      { goal: 30,  reward: 160 }
    ] },
  { id: 'economista',  icon: '🏦', title: 'Economista',    desc: 'Compra itens na Loja',
    tiers: [
      { goal: 5,   reward: 25  },
      { goal: 15,  reward: 70  },
      { goal: 30,  reward: 150 }
    ] },
  { id: 'estilista',   icon: '✨', title: 'Estilista',     desc: 'Equipa skins, formas e acessórios diferentes',
    tiers: [
      { goal: 5,   reward: 30  },
      { goal: 12,  reward: 80  }
    ] }
];

// Adiciona N ao progresso de uma missão. Não decresce.
function missionAdd(id, n) {
  if (!Save.missions || !Save.missions[id]) Save.missions[id] = { progress: 0, tier: 0 };
  Save.missions[id].progress = (Save.missions[id].progress || 0) + (n || 1);
  checkMissionTier(id);
}
// Define progresso = max(progresso atual, valor)
function missionSet(id, val) {
  if (!Save.missions || !Save.missions[id]) Save.missions[id] = { progress: 0, tier: 0 };
  Save.missions[id].progress = Math.max(Save.missions[id].progress || 0, val);
  checkMissionTier(id);
}
function checkMissionTier(id) {
  const m = MISSIONS.find(x => x.id === id); if (!m) return;
  const ms = Save.missions[id];
  while (ms.tier < m.tiers.length) {
    const t = m.tiers[ms.tier];
    if ((ms.progress || 0) < t.goal) break;
    // Tier atingido — concede recompensa
    if (typeof t.reward === 'number') {
      Save.coins += t.reward;
    } else if (t.reward === 'skin-legendary' && !Save.unlocked.skin.includes(6)) {
      Save.unlocked.skin.push(6);
    }
    ms.tier++;
    showMissionPopup(m, t, ms.tier);
  }
  saveData();
}

function showMissionPopup(mission, tier, tierLevel) {
  const popup = document.getElementById('mission-popup');
  if (!popup) return;
  document.getElementById('mp-title').textContent = `${mission.icon} ${mission.title} · Nível ${tierLevel}`;
  document.getElementById('mp-desc').textContent  = `${mission.desc} (${tier.goal}) cumprida!`;
  const rewardEl = document.getElementById('mp-reward');
  if (typeof tier.reward === 'number') rewardEl.textContent = `+${tier.reward} 🪙`;
  else if (tier.reward === 'skin-legendary') rewardEl.textContent = '🌟 Skin Lendária!';
  else rewardEl.textContent = '';
  popup.classList.remove('show'); void popup.offsetWidth;
  popup.classList.add('show');
  if (Audio.enabled) {
    [659, 783, 1046, 1318].forEach((f,i) =>
      setTimeout(() => Audio.play(f, 'sine', 0.2, 0.18), i*120));
  }
  setTimeout(() => popup.classList.remove('show'), 3200);
}

// ════════════════════════════════════════
// SISTEMA DE CONQUISTAS (legado, mantido para compatibilidade) E REIVINDICAÇÃO
// ════════════════════════════════════════

// [BUG 4 FIX] Parâmetro `doSave` adicionado para evitar o duplo localStorage.setItem.
// Antes: checkAchievements() chamava saveData() sempre, e depois o caller também chamava saveData().
// Resultado: 2 escritas em localStorage por cada compra, causando atraso visível na UI.
function checkAchievements(doSave = true) {
  if(Save.coins > Save.stats.maxCoins) Save.stats.maxCoins = Save.coins;
  // Pipeline novo: alimenta Save.missions com valores derivados.
  // Tracking de mortes "rato": ao atingir 5 num único nível, conta como +1.
  if (Save.stats.deathsThisLevel >= 5
      && (Save.stats.totalDeathsMaxInOneLevel || 0) < Save.stats.deathsThisLevel) {
    // Conta como evento "rato" só uma vez por nível
    Save.stats.totalDeathsMaxInOneLevel = Save.stats.deathsThisLevel;
    if (Save.stats.deathsThisLevel === 5) missionAdd('rato', 1);
  }
  // 'capitalista' e 'estrelado' e 'explorador' e 'colecionador' são derivados em refreshDerivedMissions
  refreshDerivedMissions();
  if(doSave) saveData();
}

function claimAchievement(id) {
    if(Save.achievements[id] === 1) {
        Save.achievements[id] = 2; 
        if(id === 'intocavel') Save.coins += 30;
        if(id === 'capitalista') Save.coins += 50;
        if(id === 'colecionador') Save.unlocked.skin.push(6); // Skin Lendária ID 6
        if(id === 'rato') Save.coins += 20;
        if(id === 'speedrunner') Save.coins += 25;
        if(id === 'sobrevivente') Save.coins += 40;
        
        Audio.power(); spawnConfetti(); saveData(); renderAchievements();
        showToast("Prémio Resgatado!");
    }
}

function renderAchievements() {
  const list = document.getElementById('achievements-list'); list.innerHTML = '';
  // Atualiza progressos derivados antes de mostrar
  refreshDerivedMissions();

  MISSIONS.forEach(m => {
    if (!Save.missions[m.id]) Save.missions[m.id] = { progress: 0, tier: 0 };
    const ms = Save.missions[m.id];
    const allDone = ms.tier >= m.tiers.length;
    const currentTier = allDone ? m.tiers[m.tiers.length-1] : m.tiers[ms.tier];
    const goal = currentTier.goal;
    const progress = Math.min(ms.progress, goal);
    const pct = Math.min(100, Math.round((progress / goal) * 100));
    const rewardLabel = typeof currentTier.reward === 'number'
        ? `+${currentTier.reward}🪙`
        : (currentTier.reward === 'skin-legendary' ? 'Skin Lendária ✨' : '');

    const d = document.createElement('div');
    d.className = `achiev-card mission-card ${allDone ? 'unlocked' : ''}`;
    d.innerHTML = `
      <div class="mission-icon">${m.icon}</div>
      <div class="mission-body">
        <div class="achiev-title">${m.title}
          <span class="mission-tier-chip">Nv ${Math.min(ms.tier+1, m.tiers.length)}/${m.tiers.length}</span>
        </div>
        <div class="achiev-desc">${m.desc}</div>
        <div class="mission-bar"><div class="mission-bar-fill" style="width:${pct}%"></div></div>
        <div class="mission-progress">${ms.progress} / ${goal}${allDone ? ' · concluída ✓' : ''}</div>
      </div>
      <div class="achiev-reward">${allDone ? '🏆' : rewardLabel}</div>
    `;
    list.appendChild(d);
  });
}

// Atualiza valores que são "derivados" do save (não eventos): moedas atuais, mundos salvos, fases 3⭐.
// Garante que o progresso reflecte sempre o estado real, mesmo após restaurar saves antigos.
function refreshDerivedMissions() {
  if (!Save.missions) Save.missions = {};
  const ensure = id => { if (!Save.missions[id]) Save.missions[id] = { progress: 0, tier: 0 }; };
  ensure('capitalista'); missionSet('capitalista', Save.coins || 0);
  ensure('estrelado');   missionSet('estrelado',   (Save.progress || []).filter(s => s===3).length);
  ensure('explorador');  missionSet('explorador',  (Save.lights || []).length);
  ensure('colecionador');
  if ((Save.unlocked.face || []).length >= CATALOG.face.length) missionSet('colecionador', 1);

  // ── Perfeccionista: mundos com TODAS as 10 fases a 3 estrelas ──
  ensure('perfeccionista');
  let perfectWorlds = 0;
  for (let w = 0; w < 10; w++) {
    let allThree = true;
    for (let i = 0; i < 10; i++) {
      if ((Save.progress[w*10 + i] || 0) !== 3) { allThree = false; break; }
    }
    if (allThree) perfectWorlds++;
  }
  missionSet('perfeccionista', perfectWorlds);

  // ── Estilista: contagem total de items desbloqueados (sem o "nenhum"/default) ──
  ensure('estilista');
  const u = Save.unlocked || {};
  const totalUnlocked =
      (u.skin  || []).length +
      (u.shape || []).length +
      (u.face  || []).length +
      (u.acc   || []).length +
      (u.pet   || []).length +
      (u.trail || []).length;
  missionSet('estilista', totalUnlocked);
}

// ════════════════════════════════════════
// GERAÇÃO DE NÍVEIS (ANTI-LAG)
// ════════════════════════════════════════
const LEVELS = new Array(100).fill(null);

function getLevel(idx) {
  if(LEVELS[idx]) return LEVELS[idx];
  const size = Math.min(14, 6 + Math.floor(idx/8)); 
  const isBonus = (idx % 10 === 4),
        isBossSurvival = (idx % 20 === 19),
        isBossChase = (idx % 10 === 9 && !isBossSurvival),
        isMiniBoss = (idx % 10 === 6);
  let grid, path, enemies = [], safePath, attempts = 0;
  let surviveTurns = 0;
  if (isBossSurvival) {
    const _b = (typeof getBossForLevel === 'function') ? getBossForLevel(idx) : null;
    surviveTurns = (_b && _b.surviveTurns) || (15 + Math.floor(idx/20)*2);
  }

  do {
    grid = Array(size).fill(0).map(()=>Array(size).fill(0));
    // ── Curva de dificuldade JUSTA e divertida ──
    // Fases iniciais (0-4): mapas quase limpos para o jogador aprender mecânicas.
    // Crescimento suave em mid-game; cap baixo para nunca ficar frustrante.
    // wall: 0.05 → 0.16, spike: 0.01 → 0.05
    let baseWall  = 0.05 + Math.min(0.11, Math.max(0, idx-5) * 0.0014);
    let baseSpike = 0.01 + Math.min(0.04, Math.max(0, idx-8) * 0.0007);
    let wallChance  = attempts > 2 ? 0.04 : baseWall;
    let spikeChance = attempts > 2 ? 0.01 : baseSpike;
    if(isBossSurvival) { wallChance = 0.05 + Math.min(0.04, idx*0.0004); spikeChance = 0; }
    if(isBonus)        { wallChance = 0.06; spikeChance = 0.01; }
    if(isMiniBoss)     { wallChance = baseWall * 0.7; spikeChance = baseSpike * 0.6; }
    
    for(let i=0; i<size*size*wallChance; i++) grid[Math.floor(Math.random()*size)][Math.floor(Math.random()*size)] = 1;
    for(let i=0; i<size*size*spikeChance; i++) grid[Math.floor(Math.random()*size)][Math.floor(Math.random()*size)] = 2;
    if(idx > 5 && !isBonus && !isBossSurvival) for(let i=0; i<size*size*spikeChance; i++) grid[Math.floor(Math.random()*size)][Math.floor(Math.random()*size)] = 3; 
    
    grid[0][0] = 0; grid[0][1] = 0; grid[1][0] = 0; 
    grid[size-1][size-1] = 0; grid[size-1][size-2] = 0; grid[size-2][size-1] = 0;
    if(isBossSurvival) {
       const cx = Math.floor(size/2), cy = Math.floor(size/2);
       grid[cy][cx] = 0; grid[cy+1][cx] = 0; grid[cy-1][cx] = 0; grid[cy][cx+1] = 0; grid[cy][cx-1] = 0;
    }
    
    path = bfsSimple(grid, {x:0,y:0}, {x:size-1,y:size-1}, size);
    if(path) {
      enemies = [];
      if(isBossChase) {
        // Boss principal no centro. Em níveis altos, 1-2 minions secundários.
        enemies.push({x: Math.floor(size/2), y: Math.floor(size/2)});
        if (idx >= 49 && attempts < 3) enemies.push({x: size-1, y: 0});
        if (idx >= 79 && attempts < 3) enemies.push({x: 0, y: size-1});
      }
      else if(isMiniBoss) {
        // Mini-boss: 1 inimigo no centro com persegue agressiva, sem reforços
        enemies.push({x: Math.floor(size/2), y: Math.floor(size/2)});
        if (idx >= 26 && attempts < 3) enemies.push({x: size-1, y: 0});
      }
      else if(!isBonus && !isBossSurvival) {
          if(idx > 3  && attempts < 3) enemies.push({x: size-1, y: 0});
          if(idx > 15 && attempts < 3) enemies.push({x: 0, y: size-1});
          if(idx > 50 && attempts < 3) enemies.push({x: size-1, y: size-1});
      }
      // [BUG 1 FIX] A chamada a spaceTimeBFS(500 iterações) aqui estava a bloquear a main thread
      // até 3 vezes consecutivas antes do fallback do "attempts > 3", causando um freeze de
      // centenas de milissegundos (visível como "congelamento" no nível 6 e seguintes).
      //
      // A validação com spaceTimeBFS durante a geração é desnecessária para a jogabilidade:
      // se houver um caminho estático (bfsSimple), o nível é suficientemente válido.
      // O spaceTimeBFS mais pesado fica reservado para a função de Dica (useHint),
      // onde é chamado fora do loop de geração e com mais iterações (2000).
      safePath = path; // usa directamente o caminho estático já validado pelo bfsSimple
    }
    attempts++;
    
    if (attempts > 3) {
       // Fallback de segurança: grelha totalmente limpa, sempre resolúvel.
       grid = Array(size).fill(0).map(()=>Array(size).fill(0));
       enemies = isBossChase ? [{x: Math.floor(size/2), y: Math.floor(size/2)}] : [];
       safePath = bfsSimple(grid, {x:0,y:0}, {x:size-1,y:size-1}, size);
    }
  } while(!safePath);

  if(isBonus) {
      for(let y=0; y<size; y++){
        for(let x=0; x<size; x++){
            if(grid[y][x] === 0 && !(x===0 && y===0) && !(x===size-1 && y===size-1) && Math.random()>0.7) grid[y][x] = 4;
        }
      }
  }

  // ── CHAVE DO MUNDO ──
  // Em fases normais a partir do nível 5, surge uma chave (tile = 5).
  // O portal só abre quando o jogador a apanha.
  // Apenas fases curadas têm chave (uma fase especial por mundo). Mais raro, mais especial.
  // Mundos: 0..9. Fase-chave dentro de cada mundo é o nível terminado em 7.
  const isKeyLevel = (idx % 10 === 7);
  let needsKey = isKeyLevel && !isBonus && !isBossSurvival && !isBossChase && !isMiniBoss;
  let keyPlaced = false;
  if (needsKey) {
    // Procurar tile 0 a meio caminho — distante do start e do hole, e validar alcance.
    const candidates = [];
    for (let y=0; y<size; y++) for (let x=0; x<size; x++) {
      if (grid[y][x] !== 0) continue;
      if ((x===0 && y===0) || (x===size-1 && y===size-1)) continue;
      const distStart = Math.abs(x) + Math.abs(y);
      const distHole  = Math.abs(size-1-x) + Math.abs(size-1-y);
      candidates.push({ x, y, score: Math.min(distStart, distHole) });
    }
    candidates.sort((a,b) => b.score - a.score);
    for (const c of candidates.slice(0, 8)) {
      if (bfsSimple(grid, {x:0,y:0}, c, size)) {
        grid[c.y][c.x] = 5; keyPlaced = true; break;
      }
    }
    // Se não conseguiu colocar, deixar o portal abrir sozinho
    if (!keyPlaced) needsKey = false;
  }

  let timeL = 0;
  if(isBonus) timeL = safePath.length + 8; else if(isBossChase) timeL = safePath.length * 1.5;

  LEVELS[idx] = {
    size, grid, player:{x:0,y:0}, hole:{x:size-1,y:size-1}, enemies,
    type: isBossSurvival ? 'survival'
        : (isBonus ? 'bonus'
        : (isBossChase ? 'boss'
        : (isMiniBoss ? 'miniboss' : 'normal'))),
    boss: isBossSurvival ? {x: Math.floor(size/2), y: Math.floor(size/2)} : null,
    surviveTurns,
    // Quem precisa de chave começa com portal fechado; restantes (sem survival) abertos.
    exitOpen: !(isBossSurvival || needsKey),
    needsKey: !!needsKey,
    optimal: safePath.length, timeLimit: timeL
  };
  return LEVELS[idx];
}

function bfsSimple(grid, start, end, size) {
  let q = [[start.x, start.y]]; let vis = new Set([`${start.x},${start.y}`]); let parent = {};
  while(q.length > 0) {
    let [x,y] = q.shift();
    if(x===end.x && y===end.y) {
      let p = []; let c = `${x},${y}`;
      while(parent[c]) { p.unshift({x:c.split(',')[0]*1, y:c.split(',')[1]*1}); c = `${parent[c].x},${parent[c].y}`; }
      return p;
    }
    [[0,1],[1,0],[0,-1],[-1,0]].forEach(([dx,dy]) => {
      let nx=x+dx, ny=y+dy;
      if(nx>=0&&ny>=0&&nx<size&&ny<size && grid[ny][nx]!==1 && grid[ny][nx]!==2 && grid[ny][nx]!==3 && !vis.has(`${nx},${ny}`)) {
        vis.add(`${nx},${ny}`); parent[`${nx},${ny}`] = {x,y}; q.push([nx,ny]);
      }
    });
  } return null;
}

// ════════════════════════════════════════
// LOJA BLINDADA E UI 
// ════════════════════════════════════════
let currentLevel = 0, playerPos = {x:0,y:0}, moves = 0, enemies = [], gameState = 'menu';
let hintPath = [], turnCounter = 0, timerValue = 0, timerInterval = null;
let pendingStoryLevel = null;
let anim = { active:false, sx:0, sy:0, tx:0, ty:0, t:0, dur:170 }, lastMoveTime = 0;

// Easing tipo spring — overshoot natural ("mola") sem oscilação visível.
// Sente-se como movimento com peso: acelera, desacelera com pequeno bounce no fim.
function springEase(t) {
  if (t >= 1) return 1;
  if (t <= 0) return 0;
  // Out-back com overshoot mais pronunciado para sensação física.
  const c1 = 2.2, c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}
const canvas = document.getElementById('game-canvas'), ctx = canvas.getContext('2d'), TILE = 56;
let freezeTurns = 0, shieldActive = false, moveHistory = [], petPos = {x:0, y:0};

let isProcessingBuy = false; // Bloqueador de cliques duplos na loja

// Stack de navegação para suportar ESC = voltar atrás.
let _screenStack = [];
function showScreen(id, opts) {
  opts = opts || {};
  // Acumula histórico (a não ser que estejamos a fazer "back")
  const cur = (document.querySelector('.screen.active') || {}).id;
  if (!opts.fromBack && cur && cur !== id) {
    // Evita acumular o mesmo ecrã consecutivamente
    if (_screenStack[_screenStack.length-1] !== cur) _screenStack.push(cur);
    if (_screenStack.length > 20) _screenStack.shift();
  }

  document.querySelectorAll('.screen').forEach(s=>s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  resetButtons(); // garante que botões nunca ficam presos em "A carregar…"

  if(id !== 'game-screen') {
    gameState = 'menu';
    clearInterval(timerInterval);
    timerInterval = null;
    if(Audio.enabled) Audio.startMusic();
  }

  // ── Trilha de fundo por contexto ──
  // (boss-reveal mantém a trilha do título — o leitmotif do boss toca por cima)
  const TRACK_FOR = {
    'title-screen': 'title',
    'profiles-screen': 'profiles',
    'shop-screen': 'shop',
    'achievements-screen': 'missions',
    'level-screen': 'title',
    'story-screen': 'missions',
    'boss-reveal-screen': 'title',
    'game-screen': 'game',
    'end-screen': 'title',
    'final-screen': 'title',
    'omen-screen': 'missions',
    'world-transition-screen': 'title',
    'planet-story-screen': 'missions'
  };
  if (Audio.enabled && TRACK_FOR[id]) Audio.playTrack(TRACK_FOR[id]);

  if(id==='profiles-screen') renderProfiles();
  if(id==='level-screen') renderLevelSelect();
  if(id==='shop-screen') renderShop();
  if(id==='achievements-screen') renderAchievements();
  if(id==='stats-screen') renderStats();
  if(id==='title-screen') { previewCanvas = null; drawPreviewBlob(); updateTitleSubtitle(); } // Reset da preview ao entrar

  // ── Tracking de tempo de jogo: liga/desliga conforme entras/sais do game-screen ──
  if (id === 'game-screen') startGameTimer();
  else stopGameTimer();
}

function renderShop() {
  const renderCategory = (cat, gridId) => {
    const grid = document.getElementById(gridId); grid.innerHTML = '';
    CATALOG[cat].forEach((item, i) => {
      if(cat==='skin' && item.exclusive && !Save.unlocked.skin.includes(i)) return; 
      
      let isUnlocked = false, isEq = false;
      if(cat === 'gadget') isUnlocked = true; 
      else {
        isUnlocked = item.cost === 0 || Save.unlocked[cat].includes(i);
        isEq = Save.equipped[cat] === i;
      }
      
      const d = document.createElement('div'); d.className = `skin-card ${isUnlocked?'':'locked'} ${isEq?'selected':''}`;
      
      let visual = '';
      if(cat==='skin') {
          if(item.isRainbow) visual = `<div style="width:30px;height:30px;border-radius:50%;background:linear-gradient(45deg, red, yellow, green, blue, purple)"></div>`;
          else visual = `<div style="width:30px;height:30px;border-radius:50%;background:radial-gradient(circle at 30% 30%, ${item.c1}, ${item.c2})"></div>`;
      }
      if(cat==='acc' || cat==='pet') visual = `<div style="font-size:1.5rem">${item.emoji||'🚫'}</div>`;
      if(cat==='trail') visual = `<div style="width:25px;height:10px;border-radius:5px;background:${item.color==='theme'?'var(--accent)':item.color}"></div>`;
      if(cat==='shape') {
          const SHAPE_ICONS = {
            circle:'⚫', square:'⬛', triangle:'▲', star:'⭐', poly:'⬢',
            diamond:'🔶', heart:'❤️', pill:'💊'
          };
          const sIcon = SHAPE_ICONS[item.type] || '⬟';
          visual = `<div style="font-size:1.4rem">${sIcon}</div>`;
      }
      if(cat==='face') {
          const FACE_ICONS = {
            'Sorriso':'🙂','Sério':'😐','Zangado':'😠','Óculos':'🤓','Sono':'😴','Pirata':'🏴‍☠️',
            'Apaixonado':'😍','Surpreso':'😲','Travesso':'😜','Cool':'😎','Choroso':'😢','Bigode':'😎'
          };
          const fIcon = FACE_ICONS[item.name] || '😐';
          visual = `<div style="font-size:1.4rem">${fIcon}</div>`;
      }
      if(cat==='hair') {
          // Mostra um "cabelo" estilizado em mini: arco com a cor.
          let bg = item.color === 'rainbow'
              ? 'linear-gradient(135deg,#ff5577,#ffcc44,#44ee88,#5577ff)'
              : (item.color === 'transparent' ? 'transparent' : item.color);
          const styleIcons = { short:'💇', long:'💇‍♀️', mohawk:'⚡', curly:'🌀', braid:'🎀', spiky:'⚡', bald:'🥚' };
          const ic = styleIcons[item.style] || '✂️';
          if (item.color === 'transparent') {
            visual = `<div style="font-size:1.4rem">${ic}</div>`;
          } else {
            visual = `<div style="display:flex;align-items:center;gap:4px">
              <div style="width:22px;height:14px;border-radius:11px 11px 4px 4px;background:${bg};border:1.5px solid #1a0a14"></div>
              <span style="font-size:0.9rem">${ic}</span>
            </div>`;
          }
      }
      if(cat==='outfit') {
          const bg = item.primary;
          const ac = item.accent;
          visual = `<div style="display:flex;align-items:center;gap:3px">
            <div style="width:18px;height:22px;border-radius:4px 4px 8px 8px;background:${bg};border:1.5px solid #1a0a14;position:relative">
              <div style="position:absolute;top:6px;left:50%;transform:translateX(-50%);width:6px;height:6px;border-radius:50%;background:${ac}"></div>
            </div>
          </div>`;
      }
      if(cat==='acc' && (item.kind === 'antenna' || item.kind === 'wings' || item.kind === 'helmet')) {
          const ACC_ICONS = { antenna:'📡', wings:'🪽', helmet:'⛑️' };
          visual = `<div style="font-size:1.5rem">${ACC_ICONS[item.kind]}</div>`;
      }
      if(cat==='gadget') visual = `<div style="font-size:1.5rem">${item.emoji}</div>`;

      let lowerText = '';
      if(cat === 'gadget') lowerText = `<div class="skin-cost">🪙${item.cost}</div><div class="gadget-qt">Tens: ${Save.gadgets[item.id]}</div>`;
      else lowerText = `<div class="skin-cost">${isUnlocked?(item.exclusive?'Exclusivo':'Adquirido'):'🪙'+item.cost}</div>`;

      d.innerHTML = `${visual}<div>${item.name}</div>${lowerText}`;
      
      d.onclick = () => {
        if(isProcessingBuy) return;
        isProcessingBuy = true;
        
        if(cat === 'gadget') {
          if(Save.coins >= item.cost) {
            Save.coins -= item.cost;
            Save.gadgets[item.id]++;
            updateBank();
            Audio.buy();
            saveData();
            showToast(`Compraste ${item.name}!`);
            // ── Missão Economista: 1 compra ──
            missionAdd('economista', 1);
            requestAnimationFrame(renderShop);
          } else { showToast('Moedas insuficientes!'); Audio.bump(); }
        } else {
          if(isUnlocked) {
            Save.equipped[cat] = i;
            saveData();
            requestAnimationFrame(renderShop);
            Audio.ui();
          } else if(Save.coins >= item.cost) {
            Save.unlocked[cat].push(i);
            Save.coins -= item.cost;
            updateBank();
            Audio.buy();
            Save.equipped[cat] = i;
            saveData();
            checkAchievements(false);
            showToast('Comprado com sucesso!');
            // ── Missões: Economista (1 compra) e Estilista (item desbloqueado) ──
            missionAdd('economista', 1);
            refreshDerivedMissions(); // recalcula estilista (total de unlocked)
            requestAnimationFrame(renderShop);
          } else { showToast('Moedas insuficientes!'); Audio.bump(); }
        }
        
        setTimeout(() => { isProcessingBuy = false; }, 300);
      };
      grid.appendChild(d);
    });
  };
  renderCategory('skin',   'skin-grid');
  renderCategory('hair',   'hair-grid');
  renderCategory('outfit', 'outfit-grid');
  renderCategory('face',   'face-grid');
  renderCategory('acc',    'acc-grid');
  renderCategory('trail',  'trail-grid');
  renderCategory('pet',    'pet-grid');
  renderCategory('gadget', 'gadget-grid');
}

function renderLevelSelect() {
  // Painel de Luzes/Planetas salvos (uma por mundo)
  renderLightsPanel();

  const g = document.getElementById('level-grid'); g.innerHTML = '';
  for(let i=0; i<100; i++){
    const stars = Save.progress[i]; const locked = stars === null;
    let cls = 'level-card ' + (locked?'locked':''), icon = i+1;
    if(i%20===19) { cls += ' boss'; icon = '☠️'; }
    else if(i%10===9) { cls += ' boss'; icon = '😈'; }
    else if(i%10===6) { cls += ' miniboss'; icon = '⚔️'; }
    else if(i%10===4) { cls += ' bonus'; icon = '💰'; }
    else if(i%10===7) { cls += ' keylevel'; icon = '🗝️'; }

    // Marca o início de cada mundo: dá um separador visual a cada 10 fases.
    if(i % 10 === 0 && i > 0) cls += ' world-start';

    const d = document.createElement('div'); d.className = cls;
    d.innerHTML = `<div class="card-num">${icon}</div>${locked ? '🔒' : `<div class="card-stars">${'⭐'.repeat(stars)}</div>`}`;
    if(!locked) d.onclick = ()=> { applyTheme(i); if(!checkStory(i)) {
         d.textContent = '...'; setTimeout(() => startLevel(i), 50); // Feedback imediato de carregamento
    }};
    g.appendChild(d);
  }
}

function renderLightsPanel() {
  let panel = document.getElementById('lights-panel');
  if(!panel) {
    panel = document.createElement('div');
    panel.id = 'lights-panel';
    panel.className = 'lights-panel';
    const grid = document.getElementById('level-grid');
    grid.parentNode.insertBefore(panel, grid);
  }
  let html = `<div class="lights-title">✨ Planetas Salvos · ${Save.lights.length}/10</div><div class="lights-row">`;
  for(let i=0; i<10; i++) {
    const t = THEMES[i];
    const saved = Save.lights.includes(i);
    const onClick = saved ? `onclick="openPlanetStory(${i})"` : '';
    html += `<div class="light-slot ${saved?'saved':''}" title="${t.name} — ${t.subtitle}" ${onClick}
              style="${saved?`--light-c:${t.lightColor};`:''}">
              <span class="light-emoji">${saved? t.lightEmoji : '·'}</span>
              <span class="light-name">${saved? t.name : '?'}</span>
            </div>`;
  }
  html += `</div>`;
  panel.innerHTML = html;
}

// ── HISTÓRIAS DE GRATIDÃO DOS PLANETAS SALVOS ──
const PLANET_STORIES = {
  0: "Em Lumina, as cidades de cristal voltaram a cantar. Crianças plantam flores luminosas onde o medo crescia. \"Yuta deu-nos de volta o céu\", dizem os anciãos. \"Onde havia silêncio, há agora luz.\"",
  1: "As florestas de Verdana respiram outra vez. As raízes deixaram de ferver, os rios voltaram a correr azuis. Os habitantes-folha cantam o teu nome em coro: \"Yuta, semente do amanhecer.\"",
  2: "Os gigantes de gelo de Glaciar acordaram. As suas estátuas, há mil anos congeladas, sorriem agora ao Sol. Eles forjaram um cetro de cristal em tua honra — guardado no centro do planeta.",
  3: "Em Solara, a areia dança ao vento como nunca antes. Os reis do deserto declararam um feriado eterno: \"O Dia da Luz Recolhida.\" Os teus passos ficaram gravados nas dunas como rios.",
  4: "Os filhos do oceano de Aquaris voltaram à superfície. As suas canções, antes silenciadas, ecoam agora pelas marés. \"Yuta nadou onde mais ninguém ousava\", dizem as sereias.",
  5: "Os fantasmas de Antiga descansam, finalmente. Os portões há eras fechados abriram-se, e o pó do esquecimento foi varrido. Eles deixaram-te uma mensagem nas paredes: \"Lembramo-nos de ti.\"",
  6: "Em Mecanis, as engrenagens já não rangem de dor — cantam. Os robôs construíram uma estátua tua a cada esquina, todas a apontar para o céu. \"Que nunca mais saibamos o que é ferrugem.\"",
  7: "A Rainha de Prismata foi liberta da sua própria luz. Os mil cristais agora refletem-te a ti, em vez de cegar. O ar canta arco-íris e o povo dança sobre arco-íris.",
  8: "Em Pyros, o magma voltou a ser apenas magma — não fome. As crianças de chama brincam onde antes só havia destruição. Acendem velas com o teu nome todos os solstícios.",
  9: "O Buraco Negro fechou-se, mas algo sobreviveu: as memórias de tudo o que ele engoliu. Hoje, o universo inteiro conhece um só nome — Yuta. As dez Luzes giram ao teu redor para sempre."
};

function openPlanetStory(worldIdx) {
  const t = THEMES[worldIdx]; if (!t) return;
  if (!Save.lights.includes(worldIdx)) return;
  document.getElementById('ps-icon').textContent = t.icon;
  document.getElementById('ps-name').textContent = t.title;
  document.getElementById('ps-sub').textContent  = t.subtitle;
  document.getElementById('ps-text').textContent = PLANET_STORIES[worldIdx] || 'O povo agradece.';
  // aplica paleta do mundo na variável CSS
  document.documentElement.style.setProperty('--world-light', t.lightColor);
  showScreen('planet-story-screen');
  if (Audio.enabled) Audio.power();
}

// ════════════════════════════════════════
// GAMEPLAY & TRANSIÇÕES FLUIDAS
// ════════════════════════════════════════
function startLevel(idx) {
  if(Audio.enabled && Audio.ctx && Audio.ctx.state === 'suspended') Audio.ctx.resume();
  LEVELS[idx] = null;
  currentLevel = idx; const lvl = getLevel(idx); applyTheme(idx);
  
  playerPos = {...lvl.player}; petPos = {...lvl.player}; enemies = (lvl.enemies||[]).map(e=>({...e}));
  moves = 0; turnCounter = 0; anim.active = false; gameState = 'play'; hintPath = [];
  
  coinsThisRun = 0; totalCoinsInLevel = lvl.grid.flat().filter(c=>c===4).length;
  Save.stats.deathsThisLevel = 0; Save.stats.hintsThisLevel = 0; Save.stats.usedGadgetThisLevel = false;
  freezeTurns = 0; shieldActive = false; moveHistory = [];
  updateGadgetHUD(); updateBank();
  
  canvas.width = lvl.size * TILE; canvas.height = lvl.size * TILE;
  let titleStr = `Fase ${idx+1}`;
  const boss = getBossForLevel(idx);
  const mb = getMiniBossForLevel(idx);
  if(boss) titleStr = (lvl.type === 'survival' ? '☠️ ' : '😈 ') + boss.name;
  else if(mb) titleStr = `⚔️ ${mb.name}`;
  else if(lvl.type === 'bonus') titleStr = `💰 Bónus`;
  document.getElementById('hud-level').textContent = titleStr;
  
  // Dica: 100🪙 em qualquer fase de boss (chase/survival/miniboss); 20🪙 nas restantes.
  const isBossLevel = (lvl.type === 'boss' || lvl.type === 'survival' || lvl.type === 'miniboss');
  const hintCost = isBossLevel ? 100 : 20;
  document.getElementById('btn-hint').textContent = `💡 Dica (${hintCost}🪙)`;
  
  // Toca o leitmotif do boss à entrada e mantém trilha de combate em loop.
  if (boss) {
    Audio.playBossTheme(boss.idx);
    Audio.currentBossIdx = boss.idx;
    if (Audio.enabled) Audio.playTrack('boss');
  } else {
    // Sair de boss: voltar à trilha do mundo
    if (Audio.currentTrack === 'boss') Audio.playTrack('game');
  }

  clearInterval(timerInterval);
  if(lvl.timeLimit > 0) {
    timerValue = Math.ceil(lvl.timeLimit);
    document.getElementById('hud-timer').style.display = 'block'; document.getElementById('hud-timer').textContent = `⏳ ${timerValue}s`;
    timerInterval = setInterval(() => {
      if(gameState !== 'play') return;
      timerValue--; document.getElementById('hud-timer').textContent = `⏳ ${timerValue}s`;
      if(timerValue <= 0) { gameState = 'lose'; showToast('Tempo Esgotado!'); onDeath(); }
    }, 1000);
  } else { document.getElementById('hud-timer').style.display = 'none'; }

  updateHUD(); showScreen('game-screen');
  // Ao entrar no jogo, o gameState já foi definido como 'play' acima.
  // Forçamos a música a actualizar o estado para parar de tocar (condição na startMusic).
  if(Audio.enabled) Audio.startMusic();

  // ── Tutorial nas primeiras fases ──
  showTutorialFor(idx);
  // ── Som único de entrada de mundo (nas primeiras fases de cada mundo) ──
  if (idx % 10 === 0 && Audio.enabled) playWorldEntrySound(Math.floor(idx/10));
}

// Tutorial — toasts curtos que ensinam mecânicas. Só aparece se ainda não viu (Save.tutoSeen).
function showTutorialFor(idx) {
  if (!Save.tutoSeen) Save.tutoSeen = {};
  const T = Save.tutoSeen;
  const queue = (msgs, key) => {
    if (T[key]) return;
    T[key] = 1; saveData();
    msgs.forEach((m, i) => setTimeout(() => showToast(m), 700 + i*2400));
  };
  if (idx === 0) queue([
    '👋 Olá Yuta! Move-te com WASD ou setas, ou desliza no canvas.',
    '🌟 Apanha estrelas e moedas, e foge para o portal escuro.',
    '🛒 Na Loja podes comprar skins, formas e gadgets úteis.'
  ], 'lvl0');
  else if (idx === 4) queue([
    '💰 Fase Bónus! Apanha o máximo de moedas antes do tempo acabar.',
  ], 'lvl4');
  else if (idx === 6) queue([
    '⚔️ Mini-boss! Mais ágil. Não fiques parado.'
  ], 'lvl6');
  else if (idx === 7) queue([
    '🗝️ Esta é uma fase-chave: apanha a chave para o portal abrir.'
  ], 'lvl7');
  else if (idx === 9) queue([
    '😈 Boss do mundo! Cada um tem o seu padrão único.'
  ], 'lvl9');
  else if (idx === 19) queue([
    '☠️ Sobrevive! Mantém-te a salvo dos lasers até o portal abrir.'
  ], 'lvl19');
}

// Pequeno acorde único ao entrar num mundo — usa a worldScale do tema actual.
function playWorldEntrySound(worldIdx) {
  const w = Audio.worldScales && Audio.worldScales[worldIdx];
  if (!w) return;
  const root = w.root;
  const arpegio = [root, root*w.scale[2], root*w.scale[4], root*w.scale[2]*2];
  arpegio.forEach((f, i) => setTimeout(() => Audio.play(f, w.type, 0.32, 0.16), i*120));
}

function updateGadgetHUD() {
  document.getElementById('badge-freeze').textContent = Save.gadgets.freeze; document.getElementById('badge-shield').textContent = Save.gadgets.shield; document.getElementById('badge-warp').textContent = Save.gadgets.warp;
  document.getElementById('btn-freeze').className = freezeTurns > 0 ? 'gadget-btn active-buff' : 'gadget-btn';
  document.getElementById('btn-shield').className = shieldActive ? 'gadget-btn active-buff' : 'gadget-btn';
}

// ── PAUSA ──
let _pausedTimerSnap = null;
function togglePause() {
  const overlay = document.getElementById('pause-overlay');
  if (!overlay) return;
  const isPaused = overlay.classList.contains('show');
  if (isPaused) {
    // Retomar
    overlay.classList.remove('show');
    if (_pausedTimerSnap !== null) {
      // Recriar o intervalo do timer com o valor guardado
      timerValue = _pausedTimerSnap;
      _pausedTimerSnap = null;
      if (timerValue > 0 && (gameState === 'play' || gameState === 'paused')) {
        clearInterval(timerInterval);
        timerInterval = setInterval(() => {
          if (gameState !== 'play') return;
          timerValue--; document.getElementById('hud-timer').textContent = `⏳ ${timerValue}s`;
          if (timerValue <= 0) { gameState = 'lose'; showToast('Tempo Esgotado!'); onDeath(); }
        }, 1000);
      }
    }
    if (gameState === 'paused') gameState = 'play';
    if (Audio.enabled) Audio.ui();
  } else {
    // Pausar
    if (gameState !== 'play') return;
    gameState = 'paused';
    overlay.classList.add('show');
    _pausedTimerSnap = timerValue;
    clearInterval(timerInterval);
    if (Audio.enabled) Audio.ui();
  }
}

// Mini-loja in-game: aparece sobre o canvas e permite comprar gadgets sem sair da fase.
const IN_GAME_GADGET_PRICES = { freeze: 15, shield: 20, warp: 17 };
function toggleInGameShop() {
  const el = document.getElementById('ingame-shop');
  if (!el) return;
  el.classList.toggle('open');
  if (Audio.enabled) Audio.ui();
}
function buyGadgetInGame(type) {
  const price = IN_GAME_GADGET_PRICES[type];
  if (!price) return;
  if (Save.coins < price) { showToast(`Precisas de ${price}🪙`); Audio.bump(); return; }
  Save.coins -= price;
  Save.gadgets[type] = (Save.gadgets[type] || 0) + 1;
  Audio.buy(); updateBank(); updateGadgetHUD(); saveData();
  showToast(`+1 ${type === 'freeze' ? 'Congelador' : type === 'shield' ? 'Escudo' : 'Salto'}!`);
}

function useGadget(type) {
  if(gameState !== 'play') return;
  if(Save.gadgets[type] <= 0) { showToast('Sem gadgets! Compra na Loja.'); return; }
  Save.stats.usedGadgetThisLevel = true;
  Save.stats.totalGadgetsUsed = (Save.stats.totalGadgetsUsed || 0) + 1;
  
  if(type === 'freeze') {
    if(freezeTurns > 0) return; freezeTurns = 4;
    Save.gadgets.freeze--; Audio.power(); showToast('Inimigos Congelados!');
  } else if(type === 'shield') {
    if(shieldActive) return; shieldActive = true;
    Save.gadgets.shield--; Audio.power(); showToast('Escudo Ativado!');
  } else if(type === 'warp') {
    const lvl = getLevel(currentLevel); let safeSpots = [];
    for(let y=0; y<lvl.size; y++) {
      for(let x=0; x<lvl.size; x++) {
        if(lvl.grid[y][x] === 0 && !enemies.some(e=>e.x===x && e.y===y) && !(x===lvl.hole.x && y===lvl.hole.y)) safeSpots.push({x, y});
      }
    }
    if(safeSpots.length > 0) {
      saveHistoryState();
      let warpTo = safeSpots[Math.floor(Math.random()*safeSpots.length)];
      playerPos = warpTo; petPos = warpTo; moveHistory = []; 
      Save.gadgets.warp--; Audio.power(); spawnParticles(warpTo.x*TILE, warpTo.y*TILE, '#8a5cff'); showToast('Salto Quântico!');
      moves++; turnCounter++; checkSurviveLaserAndEnemies(); updateHUD();
    }
  }
  saveData(); updateGadgetHUD();
}

function saveHistoryState() {
  moveHistory.push({ px: playerPos.x, py: playerPos.y, petx: petPos.x, pety: petPos.y, e: enemies.map(en=>({...en})), moves, turnCounter, freezeTurns, shieldActive, gridMap: JSON.parse(JSON.stringify(getLevel(currentLevel).grid)), coinsThisRun: coinsThisRun });
  if(moveHistory.length > 15) moveHistory.shift();
}

function undoMove() {
  if(gameState !== 'play' || moveHistory.length === 0) return;
  if(Save.coins < 1) { showToast('Precisas de 1🪙 para o Undo!'); return; }
  Save.coins--; saveData(); Audio.undo(); showToast('Tempo Revertido!');
  
  const last = moveHistory.pop();
  playerPos.x = last.px; playerPos.y = last.py; petPos.x = last.petx; petPos.y = last.pety;
  enemies = last.e.map(en=>({...en})); moves = last.moves; turnCounter = last.turnCounter;
  // [BONUS FIX] Chaves corrigidas: o histórico guarda 'freezeTurns' e 'shieldActive',
  // mas o restore estava a ler 'last.freeze' e 'last.shield' (undefined), limpando
  // sempre esses estados ao fazer Undo mesmo quando não devia.
  freezeTurns = last.freezeTurns; shieldActive = last.shieldActive;
  getLevel(currentLevel).grid = last.gridMap;
  coinsThisRun = last.coinsThisRun; updateBank(true);
  
  anim.active = false; hintPath = []; updateHUD(); updateGadgetHUD();
}

function calcStars() {
  const lvl = getLevel(currentLevel);
  if (lvl.type === 'bonus') {
      if (totalCoinsInLevel === 0) return 3;
      let ratio = coinsThisRun / totalCoinsInLevel;
      if (ratio >= 0.9) return 3; if (ratio >= 0.5) return 2; return 1;
  }
  // Fases-chave: estrelas pelo nº de mortes (estratégia, não optimização de passos).
  if (lvl.needsKey) {
    const d = (Save.stats && Save.stats.deathsThisLevel) || 0;
    if (d === 0) return 3;
    if (d === 1) return 2;
    return 1;
  }
  const opt = lvl.optimal; return moves <= opt + 2 ? 3 : (moves <= opt + 5 ? 2 : 1);
}

function updateHUD() {
  const lvl = getLevel(currentLevel);
  const movesEl = document.getElementById('hud-moves');
  if (lvl.type === 'survival') {
    const tLeft = lvl.surviveTurns - turnCounter;
    movesEl.textContent = tLeft > 0 ? `Restam: ${tLeft}` : 'FOGE!';
    movesEl.style.display = '';
  } else if (lvl.needsKey) {
    // Fase-chave: foco em estratégia — esconder o contador de passos
    movesEl.textContent = (lvl.exitOpen ? '🗝️ Portal aberto' : '🗝️ Procura a chave');
    movesEl.style.display = '';
  } else if (lvl.type === 'bonus') {
    movesEl.textContent = `🪙 ${coinsThisRun}/${totalCoinsInLevel}`;
    movesEl.style.display = '';
  } else {
    movesEl.textContent = `${moves} mov`;
    movesEl.style.display = '';
  }
  const s = calcStars();
  document.getElementById('hud-stars').textContent = '⭐'.repeat(s) + '☆'.repeat(3-s);
}

function handleMove(dx, dy, e) {
  if(e && e.cancelable) e.preventDefault();
  if(gameState !== 'play') return;
  const now = performance.now(); if(anim.active || now - lastMoveTime < 60) return;
  lastMoveTime = now;

  const lvl = getLevel(currentLevel); const nx = playerPos.x + dx, ny = playerPos.y + dy;
  if(nx<0||ny<0||nx>=lvl.size||ny>=lvl.size) return;
  
  if(lvl.grid[ny][nx]===1 || (lvl.grid[ny][nx]===3 && turnCounter%2===0)) { shakeTile(nx,ny); Audio.bump(); return; }

  saveHistoryState();
  if(lvl.grid[ny][nx] === 4) { coinsThisRun++; lvl.grid[ny][nx] = 0; updateBank(true); Audio.coin(); }
  else if (lvl.grid[ny][nx] === 5) {
    // Apanhou a Chave do Mundo — abre o portal com efeito grandioso
    lvl.grid[ny][nx] = 0;
    lvl.exitOpen = true;
    // Som duplo: power + arpejo dourado
    Audio.power();
    if (Audio.enabled) {
      [523, 784, 1046, 1568].forEach((f, i) =>
        setTimeout(() => Audio.play(f, 'sine', 0.25, 0.15), i*90));
    }
    // Partículas douradas no local da chave
    spawnParticles(nx*TILE+TILE/2, ny*TILE+TILE/2, '#ffd700');
    spawnParticles(nx*TILE+TILE/2, ny*TILE+TILE/2, '#fff8a0');
    // Brilho explosivo no portal a abrir
    spawnParticles(lvl.hole.x*TILE+TILE/2, lvl.hole.y*TILE+TILE/2, '#7effb2');
    spawnParticles(lvl.hole.x*TILE+TILE/2, lvl.hole.y*TILE+TILE/2, '#ffffff');
    showToast('🗝️ Chave apanhada! Portal aberto.');
  }
  else { Audio.step(); }

  anim.active = true; anim.sx = playerPos.x; anim.sy = playerPos.y; anim.tx = nx; anim.ty = ny;
  anim.t = 0; anim.startTime = performance.now(); petPos.x = playerPos.x; petPos.y = playerPos.y;
  moves++; turnCounter++; playerPos.x = nx; playerPos.y = ny;
  if(freezeTurns > 0) { freezeTurns--; updateGadgetHUD(); }
  
  updateHUD();
  if(hintPath.length && hintPath[0].x===nx && hintPath[0].y===ny) hintPath.shift();
}

function checkSurviveLaserAndEnemies() {
  const lvl = getLevel(currentLevel); let died = false;
  let isSpike = lvl.grid[playerPos.y][playerPos.x] === 2, isAltSpike = lvl.grid[playerPos.y][playerPos.x] === 3 && turnCounter%2!==0; 
  if(isSpike || isAltSpike) died = true;

  if(lvl.type === 'survival' && !died) {
      if(playerPos.x === lvl.boss.x && playerPos.y === lvl.boss.y) died = true;
      else if(isPlayerHitByBossLaser(lvl, playerPos.x, playerPos.y)) { died = true; Audio.laser(); }
      if(turnCounter >= lvl.surviveTurns && !lvl.exitOpen) {
          lvl.exitOpen = true; spawnParticles(lvl.hole.x*TILE, lvl.hole.y*TILE, '#7effb2'); Audio.power(); showToast("Portal Aberto! Foge!"); updateHUD();
      }
  }

  const oldE = enemies.map(e => ({...e}));
  // Traits especiais dos Chase bosses (mundos 0,2,4,6,8 → bosses idx 0,2,4,6,8).
  // Um único helper move o boss segundo o seu trait; os restantes inimigos seguem a lógica padrão.
  if (lvl.type !== 'survival' && freezeTurns === 0) {
      const boss = (lvl.type === 'boss') ? getBossForLevel(currentLevel) : null;
      const trait = boss ? boss.idx : -1;

      // Leviatã (4) e mini-boss movem-se a cada turno; restantes só em turnos ímpares
      const fastMove = (trait === 4) || (lvl.type === 'miniboss');
      if (fastMove || turnCounter % 2 !== 0) {
          let alerted = false;
          enemies.forEach((e, idxE) => {
            const isMainBoss = (idxE === 0 && lvl.type === 'boss');
            let steps = 1;
            if (isMainBoss && trait === 6) steps = 2;     // Ferrum-9000 dá 2 passos
            for (let s=0; s<steps; s++) {
              if (e.x === playerPos.x && e.y === playerPos.y) break;
              let dx = playerPos.x > e.x ? 1 : (playerPos.x < e.x ? -1 : 0);
              let dy = playerPos.y > e.y ? 1 : (playerPos.y < e.y ? -1 : 0);
              const oldEx = e.x, oldEy = e.y;
              if(dx!==0 && isValidEnemyMove(lvl, e.x+dx, e.y)) { e.x += dx; alerted=true; }
              else if(dy!==0 && isValidEnemyMove(lvl, e.x, e.y+dy)) { e.y += dy; alerted=true; }
              else if(dx===0 && dy!==0) { if(isValidEnemyMove(lvl, e.x+1, e.y)) e.x+=1; else if(isValidEnemyMove(lvl, e.x-1, e.y)) e.x-=1; }
              else break;
              // Ignis (8): deixa rasto de fogo (spike) ao mover-se. Cuidado para não bloquear o caminho.
              if (isMainBoss && trait === 8 && lvl.grid[oldEy][oldEx] === 0) {
                lvl.grid[oldEy][oldEx] = 2;
              }
            }
          });
          // Krystallos (2): a cada 3 turnos congela uma tile aleatória vazia, criando uma parede.
          if (trait === 2 && turnCounter > 0 && turnCounter % 3 === 0) {
              const candidates = [];
              for (let y=0; y<lvl.size; y++) for (let x=0; x<lvl.size; x++) {
                  if (lvl.grid[y][x] === 0
                      && !(x===playerPos.x && y===playerPos.y)
                      && !(x===lvl.hole.x && y===lvl.hole.y)
                      && !enemies.some(en => en.x===x && en.y===y)) candidates.push({x,y});
              }
              if (candidates.length > 0) {
                  const c = candidates[Math.floor(Math.random()*candidates.length)];
                  lvl.grid[c.y][c.x] = 1; // parede
                  spawnParticles(c.x*TILE+TILE/2, c.y*TILE+TILE/2, '#aaf0ff');
              }
          }
          if(alerted && Math.random()>0.5) Audio.alert();
      }
  }

  // ── Inimigos morrem em chamas — empurrar bicho para uma chama é estratégia válida ──
  // Após o movimento desta ronda, qualquer inimigo (incluindo o boss principal) que
  // tenha pisado spike (2) ou altSpike-hit (3) morre.
  enemies = enemies.filter(e => {
    const t = lvl.grid[e.y][e.x];
    const onSpike = (t === 2);
    const onAltHit = (t === 3 && turnCounter % 2 !== 0);
    if (onSpike || onAltHit) {
      spawnParticles(e.x*TILE+TILE/2, e.y*TILE+TILE/2, '#ff6622');
      spawnParticles(e.x*TILE+TILE/2, e.y*TILE+TILE/2, '#ffd700');
      Audio.hurt();
      // Em fases de boss-chase: o boss principal é enemies[0]. Se morrer, abrimos o portal.
      if (lvl.type === 'boss') {
        // Não filtramos o resto, mas ao chegar a 0 inimigos, o portal abre como recompensa
      }
      return false; // remove
    }
    return true;
  });
  // Em boss-chase, se derrotaste o boss assim, o portal abre.
  if (lvl.type === 'boss' && enemies.length === 0 && !lvl.exitOpen) {
    lvl.exitOpen = true;
    spawnParticles(lvl.hole.x*TILE+TILE/2, lvl.hole.y*TILE+TILE/2, '#7effb2');
    if (Audio.enabled) Audio.power();
    showToast('💥 Boss derrotado pelas chamas! Portal aberto.');
  }

  let hitEnemy = enemies.some((e, i) => (e.x === playerPos.x && e.y === playerPos.y) || (e.x === anim.sx && e.y === anim.sy && (oldE[i] && oldE[i].x === playerPos.x && oldE[i].y === playerPos.y)));
  if(hitEnemy) died = true;

  if(died) { 
    if(shieldActive) {
      shieldActive = false; updateGadgetHUD(); spawnParticles(playerPos.x*TILE+TILE/2, playerPos.y*TILE+TILE/2, '#ffaa00'); Audio.power(); showToast('O Escudo salvou-te!');
      if(hitEnemy) enemies = enemies.filter(e => !(e.x === playerPos.x && e.y === playerPos.y)); 
    } else { gameState = 'lose'; onDeath(); return; }
  }

  if(lvl.exitOpen && playerPos.x===lvl.hole.x && playerPos.y===lvl.hole.y) {
    gameState = 'win'; clearInterval(timerInterval); spawnParticles(playerPos.x*TILE+TILE/2, playerPos.y*TILE+TILE/2, '#7effb2');

    if(lvl.type === 'boss' && Save.stats.hintsThisLevel === 0 && Save.achievements.intocavel === 0) { Save.achievements.intocavel = 1; showToast("Missão Pronta: Intocável!"); }
    if(lvl.type === 'bonus' && timerValue >= 5 && Save.achievements.speedrunner === 0) { Save.achievements.speedrunner = 1; showToast("Missão Pronta: Speedrunner!"); }
    if(lvl.type === 'survival' && !Save.stats.usedGadgetThisLevel && Save.achievements.sobrevivente === 0) { Save.achievements.sobrevivente = 1; showToast("Missão Pronta: Sobrevivente!"); }

    // ── Missões progressivas: tracking de eventos de fim-de-fase ──
    // Pacifista: vence fase sem ter usado gadget. Não conta bonus (já é livre de risco).
    if (!Save.stats.usedGadgetThisLevel && lvl.type !== 'bonus') {
      missionAdd('pacifista', 1);
    }
    // Intocavel: vence boss sem dicas (acumulado por boss)
    if ((lvl.type === 'boss' || lvl.type === 'survival') && Save.stats.hintsThisLevel === 0) {
      missionAdd('intocavel', 1);
    }
    // Sobrevivente: survival sem gadgets
    if (lvl.type === 'survival' && !Save.stats.usedGadgetThisLevel) {
      missionAdd('sobrevivente', 1);
    }
    // Speedrunner: bónus com 5+ segundos restantes
    if (lvl.type === 'bonus' && timerValue >= 5) {
      missionAdd('speedrunner', 1);
    }
    // Caçador: derrotou mini-boss
    if (lvl.type === 'miniboss') {
      missionAdd('cacador', 1);
    }

    if(lvl.isBoss || lvl.type === 'survival') spawnConfetti();
    Audio.win(); setTimeout(()=>endScreen(true), 400);
  }
}

function isValidEnemyMove(lvl, nx, ny) {
  return nx >= 0 && ny >= 0 && nx < lvl.size && ny < lvl.size && lvl.grid[ny][nx] !== 1;
}

function onMoveEnd() { checkSurviveLaserAndEnemies(); }

function onDeath() {
  Audio.hurt(); spawnParticles(playerPos.x*TILE+TILE/2, playerPos.y*TILE+TILE/2, '#ff0044');
  canvas.classList.add('shake'); setTimeout(()=>canvas.classList.remove('shake'), 400);
  Save.stats.deathsThisLevel++;
  Save.stats.totalDeaths = (Save.stats.totalDeaths || 0) + 1;
  checkAchievements(); coinsThisRun = 0;
  setTimeout(()=>endScreen(false), 500);
}

function endScreen(won) {
  if(won) {
    const lvl = getLevel(currentLevel); const stars = calcStars(); const prev = Save.progress[currentLevel];
    let finalCoinsEarned = coinsThisRun;

    if(prev === null || prev === 0) { finalCoinsEarned += stars; Save.progress[currentLevel] = stars; }
    else if(stars > prev) { finalCoinsEarned += (stars - prev); Save.progress[currentLevel] = stars; }

    if(finalCoinsEarned > 0) { Save.coins += finalCoinsEarned; checkAchievements(); Audio.coin(); }
    // Tracking de stats: 1ª vez que esta fase é completa, conta. Tempo total guardado por stopGameTimer.
    if (prev === null || prev === 0) {
      Save.stats.totalLevelsCompleted = (Save.stats.totalLevelsCompleted || 0) + 1;
    }
    if (stars === 3 && (prev||0) < 3) {
      Save.stats.totalThreeStars = (Save.stats.totalThreeStars || 0) + 1;
    }
    Save.stats.totalCoinsEarned = (Save.stats.totalCoinsEarned || 0) + finalCoinsEarned;
    if(currentLevel+1 < 100 && (Save.progress[currentLevel+1] === null || Save.progress[currentLevel+1] === 0)) Save.progress[currentLevel+1] = 0;

    // ── Luz/Planeta salvo: atribuída ao derrotar um Boss de fim de mundo ──
    let earnedLightWorldIdx = -1;
    const bossInfo = getBossForLevel(currentLevel);
    if(bossInfo) {
      const worldIdx = bossInfo.idx;
      if(!Save.lights.includes(worldIdx)) {
        Save.lights.push(worldIdx);
        earnedLightWorldIdx = worldIdx;
      }
    }
    saveData();

    const isBossWin = !!bossInfo;
    document.getElementById('end-title').textContent = isBossWin ? '👑 Boss Derrotado!' : '🎉 Fase Completa!';
    document.getElementById('end-title').style.color = 'var(--accent)';
    document.getElementById('win-stars').innerHTML = [1,2,3].map(i=>`<span style="font-size:3rem">${i<=stars?'⭐':'☆'}</span>`).join('');

    // Mensagem de Luz recebida ou de moedas ganhas
    let bottomMsg = finalCoinsEarned > 0 ? `+${finalCoinsEarned} 🪙 Moedas!` : 'Luz já recolhida!';
    if(earnedLightWorldIdx >= 0) {
        const t = THEMES[earnedLightWorldIdx];
        bottomMsg = `✨ ${t.lightEmoji} Luz de ${t.name} recolhida!  +${finalCoinsEarned}🪙`;
    } else if (isBossWin) {
        bottomMsg = `Boss já derrotado anteriormente. +${finalCoinsEarned}🪙`;
    }
    document.getElementById('coins-earned').innerHTML = bottomMsg;
    document.getElementById('next-btn').style.display = currentLevel+1<100 ? 'inline-block' : 'none';

    // ── Vitória final: derrotou VÓID, todos os 10 mundos salvos ──
    if (currentLevel === 99 && bossInfo && bossInfo.idx === 9) {
      // Cinemática da última luz e depois tela final.
      if (earnedLightWorldIdx >= 0) {
        playLightCinematic(earnedLightWorldIdx, () => {
          setTimeout(() => showFinalScreen(), 600);
        });
      } else {
        setTimeout(() => showFinalScreen(), 1400);
      }
      return;
    }

    // ── Luz ganha noutro boss qualquer: cinemática antes do end-screen ──
    if (earnedLightWorldIdx >= 0) {
      playLightCinematic(earnedLightWorldIdx, () => showScreen('end-screen'));
      return;
    }
  } else {
    updateBank(); 
    document.getElementById('end-title').textContent = '💀 Foste Destruído!';
    document.getElementById('end-title').style.color = 'var(--danger)';
    document.getElementById('win-stars').innerHTML = '';
    document.getElementById('coins-earned').textContent = '';
    document.getElementById('next-btn').style.display = 'none';
  }
  showScreen('end-screen');
}

// Botões com feedback imediato contra o Lag visual.
// Ao acabar a navegação, resetButtons() é sempre chamado em showScreen para garantir
// que nenhum botão fica preso em "A Carregar..." se algo falhar.
function restartLevelBtn() {
  coinsThisRun = 0;
  const r = document.getElementById('btn-restart');     if(r) r.textContent = 'A carregar…';
  const er = document.getElementById('btn-end-restart');if(er) er.textContent = 'A carregar…';
  setTimeout(() => startLevel(currentLevel), 50);
}
function nextLevelBtn() {
  if (currentLevel+1 < 100) {
    const nb = document.getElementById('next-btn'); if (nb) nb.textContent = 'A carregar…';
    const next = currentLevel + 1;
    // Se o próximo nível for início de novo mundo (idx % 10 === 0), mostrar transição.
    const isWorldChange = (next % 10 === 0);
    if (isWorldChange) {
      setTimeout(() => showWorldTransition(next), 50);
    } else {
      setTimeout(() => startLevel(next), 50);
    }
  }
}

// ── TRANSIÇÃO ENTRE MUNDOS ──
let _wtAnimId = null, _wtTimer = null, _wtTargetLevel = -1;
function showWorldTransition(targetLevel) {
  const worldIdx = Math.floor(targetLevel/10);
  const t = THEMES[worldIdx]; if (!t) { startLevel(targetLevel); return; }
  _wtTargetLevel = targetLevel;
  document.getElementById('wt-icon').textContent = t.icon;
  document.getElementById('wt-name').textContent = t.name;
  document.getElementById('wt-sub').textContent  = t.subtitle;
  document.getElementById('wt-message').textContent = `Agora vamos salvar...`;
  // CSS variável da cor do mundo
  document.documentElement.style.setProperty('--world-light', t.lightColor);
  showScreen('world-transition-screen');
  if (Audio.enabled) {
    // Sopro grave + arpejo de chegada na escala do novo mundo
    [110, 80, 55, 110, 220].forEach((f,i) =>
      setTimeout(() => Audio.play(f, 'sawtooth', 0.5, 0.18), i*200));
    setTimeout(() => {
      const w = Audio.worldScales[worldIdx];
      if (w) [w.root, w.root*w.scale[2], w.root*w.scale[4], w.root*w.scale[2]*2]
        .forEach((f,i) => setTimeout(() => Audio.play(f, w.type, 0.32, 0.16), i*120));
    }, 1100);
  }
  startWtAnimation(worldIdx);
  if (_wtTimer) clearTimeout(_wtTimer);
  _wtTimer = setTimeout(() => finishWorldTransition(), 3800);
}

function skipWorldTransition() { finishWorldTransition(); }

function finishWorldTransition() {
  if (_wtTimer) { clearTimeout(_wtTimer); _wtTimer = null; }
  if (_wtAnimId) { cancelAnimationFrame(_wtAnimId); _wtAnimId = null; }
  const target = _wtTargetLevel;
  _wtTargetLevel = -1;
  if (target >= 0) startLevel(target);
}

function startWtAnimation(worldIdx) {
  const cnv = document.getElementById('wt-canvas');
  if (!cnv) return;
  const ctx2 = cnv.getContext('2d');
  const W = cnv.width, H = cnv.height, cx = W/2, cy = H/2;
  const t = THEMES[worldIdx];
  const start = performance.now();
  if (_wtAnimId) cancelAnimationFrame(_wtAnimId);

  function frame(ts) {
    const screen = document.querySelector('.screen.active');
    if (!screen || screen.id !== 'world-transition-screen') { _wtAnimId = null; return; }
    const elapsed = ts - start;
    const T = Math.min(1, elapsed / 3500);
    ctx2.clearRect(0, 0, W, H);

    // Estrelas a passar (efeito hyperspace)
    ctx2.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 50; i++) {
      const seed = i * 137;
      const ang = (seed % 360) * Math.PI / 180;
      const dist0 = (seed * 31) % 200;
      const dist = (dist0 + ts * 0.25) % 240;
      const x = cx + Math.cos(ang) * dist;
      const y = cy + Math.sin(ang) * dist;
      const r = Math.max(0.4, dist / 80);
      ctx2.globalAlpha = Math.min(1, dist/40);
      ctx2.beginPath(); ctx2.arc(x, y, r, 0, Math.PI*2); ctx2.fill();
    }
    ctx2.globalAlpha = 1;

    // Buraco negro central (encolhe à medida que se atravessa)
    const holeR = 100 - 75 * T;
    if (holeR > 4) {
      const grd = ctx2.createRadialGradient(cx, cy, 4, cx, cy, holeR*1.4);
      grd.addColorStop(0, '#000');
      grd.addColorStop(0.65, '#000');
      grd.addColorStop(1, 'rgba(170,68,255,0)');
      ctx2.fillStyle = grd;
      ctx2.beginPath(); ctx2.arc(cx, cy, holeR*1.4, 0, Math.PI*2); ctx2.fill();
      // anel de distorção roxo
      for (let i=0;i<3;i++) {
        ctx2.strokeStyle = `rgba(170,68,255,${0.2+0.2*i})`;
        ctx2.lineWidth = 1.5;
        ctx2.beginPath();
        ctx2.arc(cx, cy, holeR + i*8 + Math.sin(ts*0.005+i)*3, 0, Math.PI*2);
        ctx2.stroke();
      }
    }

    // Yuta atravessa: sai do centro, cresce, vai para a saída (direita)
    if (T > 0.25) {
      const yt = (T - 0.25) / 0.75;
      const yutaX = cx + (W*0.45) * yt;
      const yutaY = cy;
      const yutaR = 14 + 16 * yt;
      drawYuta(ctx2, yutaX, yutaY, yutaR, ts, false);
    }

    // Planeta destino aparece à direita conforme T cresce (sai do escuro)
    if (T > 0.55) {
      const pt = (T - 0.55) / 0.45;
      const planetR = 8 + 28 * pt;
      const planetX = W * (0.78 + 0.05 * (1-pt));
      const planetY = cy;
      const grd = ctx2.createRadialGradient(planetX, planetY, planetR*0.3, planetX, planetY, planetR*1.4);
      grd.addColorStop(0, t.lightColor + 'cc');
      grd.addColorStop(1, 'rgba(0,0,0,0)');
      ctx2.fillStyle = grd;
      ctx2.beginPath(); ctx2.arc(planetX, planetY, planetR*1.4, 0, Math.PI*2); ctx2.fill();
      const bodyG = ctx2.createRadialGradient(planetX-planetR*0.3, planetY-planetR*0.3, planetR*0.1, planetX, planetY, planetR);
      bodyG.addColorStop(0, t.lightColor);
      bodyG.addColorStop(0.6, t.accent);
      bodyG.addColorStop(1, t.wallColor || '#000');
      ctx2.fillStyle = bodyG;
      ctx2.beginPath(); ctx2.arc(planetX, planetY, planetR, 0, Math.PI*2); ctx2.fill();
      ctx2.font = `${planetR*0.7}px Arial`;
      ctx2.textAlign = 'center'; ctx2.textBaseline = 'middle';
      ctx2.globalAlpha = pt;
      ctx2.fillText(t.icon, planetX, planetY);
      ctx2.globalAlpha = 1;
    }

    // Vinheta nas bordas
    const vig = ctx2.createRadialGradient(cx, cy, H*0.2, cx, cy, H*0.7);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, `rgba(0,0,0,0.45)`);
    ctx2.fillStyle = vig; ctx2.fillRect(0, 0, W, H);

    _wtAnimId = requestAnimationFrame(frame);
  }
  _wtAnimId = requestAnimationFrame(frame);
}
function resetButtons() {
  const map = {
    'btn-restart':     '↺ Repetir',
    'btn-end-restart': '↺ Repetir',
    'next-btn':        'Próxima →'
  };
  for (const id in map) {
    const el = document.getElementById(id);
    if (el) el.textContent = map[id];
  }
}

// ════════════════════════════════════════
// ESTATÍSTICAS DO JOGADOR — render e tracking
// ════════════════════════════════════════
function formatTimeMs(ms) {
  const total = Math.floor(ms/1000);
  const h = Math.floor(total/3600), m = Math.floor((total%3600)/60), s = total%60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

function renderStats() {
  if (!Save || !Save.stats) return;
  const grid = document.getElementById('stats-grid');
  document.getElementById('stats-name').textContent =
      `Perfil: ${GlobalData.profiles[currentProfileIdx].name}`;

  const totalStars = (Save.progress || []).reduce((a,s)=>a+(s||0),0);
  const completed = (Save.progress || []).filter(s => s>0).length;
  const threeStars = (Save.progress || []).filter(s => s===3).length;
  const lights = (Save.lights || []).length;
  const bossesBeaten = [9,19,29,39,49,59,69,79,89,99]
      .filter(i => (Save.progress[i] || 0) > 0).length;

  const cards = [
    { icon:'⭐',  value: totalStars,                                  label: 'Estrelas Totais' },
    { icon:'🪙',  value: Save.coins,                                  label: 'Moedas Atuais' },
    { icon:'✅',  value: `${completed}/100`,                          label: 'Fases Completas' },
    { icon:'🌟',  value: `${threeStars}/100`,                         label: 'Fases a 3⭐' },
    { icon:'✨',  value: `${lights}/10`,                              label: 'Luzes Recolhidas' },
    { icon:'☠️',  value: bossesBeaten,                                label: 'Bosses Derrotados' },
    { icon:'💀',  value: Save.stats.totalDeaths || 0,                 label: 'Mortes Totais' },
    { icon:'💡',  value: Save.stats.totalHintsUsed || 0,              label: 'Dicas Usadas' },
    { icon:'🎒',  value: Save.stats.totalGadgetsUsed || 0,            label: 'Gadgets Usados' },
    { icon:'💰',  value: Save.stats.totalCoinsEarned || 0,            label: 'Moedas Ganhas (vida)' },
    { icon:'⏱️',  value: formatTimeMs(Save.stats.totalPlayTimeMs||0), label: 'Tempo Jogado', wide: true }
  ];

  grid.innerHTML = cards.map(c =>
    `<div class="stat-card ${c.wide?'wide':''}">
       <div class="stat-icon">${c.icon}</div>
       <div class="stat-value">${c.value}</div>
       <div class="stat-label">${c.label}</div>
     </div>`).join('');
}

// Tempo de jogo: começa quando entras no game-screen, pára quando sais.
let _gameTimerStart = 0, _gameTimerActive = false;
function startGameTimer() {
  if (_gameTimerActive) return;
  _gameTimerActive = true;
  _gameTimerStart = performance.now();
}
function stopGameTimer() {
  if (!_gameTimerActive) return;
  _gameTimerActive = false;
  const dur = performance.now() - _gameTimerStart;
  if (Save && Save.stats) {
    Save.stats.totalPlayTimeMs = (Save.stats.totalPlayTimeMs || 0) + dur;
  }
}

// ════════════════════════════════════════
// CINEMÁTICA "LUZ RECOLHIDA" — animação ao derrotar boss e ganhar a luz do mundo
// ════════════════════════════════════════
function playLightCinematic(worldIdx, callback) {
  const t = THEMES[worldIdx]; if (!t) { if(callback) callback(); return; }
  const overlay = document.getElementById('light-cinematic');
  if (!overlay) { if(callback) callback(); return; }

  document.getElementById('lc-name').textContent = t.name;
  const lightEl = document.getElementById('lc-light');
  lightEl.textContent = t.lightEmoji;
  lightEl.style.color = t.lightColor;
  lightEl.style.textShadow = `0 0 30px ${t.lightColor}, 0 0 60px ${t.lightColor}, 0 0 90px ${t.lightColor}`;

  // Reset (forçar reflow para reiniciar animações CSS)
  overlay.classList.remove('active');
  void overlay.offsetWidth;
  overlay.classList.add('active');

  // Som épico — arpejo ascendente + sustentado
  if (Audio.enabled) {
    [523, 659, 784, 1046, 1318, 1568, 2093].forEach((f,i) =>
      setTimeout(() => Audio.play(f, 'sine', 0.32, 0.16), i*120));
  }
  // Confetti adicional para reforçar o momento
  spawnConfetti();

  setTimeout(() => {
    overlay.classList.remove('active');
    if (callback) callback();
  }, 2400);
}

// ════════════════════════════════════════
// TELA FINAL — UNIVERSO RESTAURADO
// 10 luzes orbitam Yuta. Aparece após derrotar VÓID (fase 100).
// ════════════════════════════════════════
let finalAnimId = null;
function showFinalScreen() {
  showScreen('final-screen');
  // Confettis de celebração + tema vitorioso
  spawnConfetti();
  if (Audio.enabled) {
    [523, 659, 783, 1046, 1318, 1046, 783, 1046, 1318, 1568].forEach((f,i) =>
      setTimeout(() => Audio.play(f, 'triangle', 0.35, 0.18), i*180));
  }
  startFinalAnimation();
}

function closeFinalScreen() {
  if (finalAnimId) cancelAnimationFrame(finalAnimId);
  finalAnimId = null;
  showScreen('title-screen');
}

function startFinalAnimation() {
  const cnv = document.getElementById('final-canvas');
  if (!cnv) return;
  if (finalAnimId) cancelAnimationFrame(finalAnimId);
  const fctx = cnv.getContext('2d');
  const W = cnv.width, H = cnv.height, cx = W/2, cy = H/2;

  function frame(ts) {
    const screen = document.querySelector('.screen.active');
    if (!screen || screen.id !== 'final-screen') { finalAnimId = null; return; }
    fctx.clearRect(0,0,W,H);

    // Fundo: gradiente radial cósmico
    const bgg = fctx.createRadialGradient(cx, cy, 20, cx, cy, W*0.7);
    bgg.addColorStop(0, 'rgba(80,40,140,0.55)');
    bgg.addColorStop(1, 'rgba(0,0,0,0)');
    fctx.fillStyle = bgg; fctx.fillRect(0,0,W,H);

    // Estrelas distantes
    fctx.fillStyle = 'rgba(255,255,255,0.6)';
    for (let i=0;i<40;i++) {
      const sx = ((i*97 + ts*0.02) % W);
      const sy = ((i*53) % H);
      const sr = (i%5===0) ? 1.5 : 0.6;
      fctx.globalAlpha = 0.4 + 0.6*Math.abs(Math.sin(ts*0.001 + i));
      fctx.beginPath(); fctx.arc(sx, sy, sr, 0, Math.PI*2); fctx.fill();
    }
    fctx.globalAlpha = 1;

    // 10 Luzes a orbitar em torno de Yuta
    THEMES.forEach((t, i) => {
      const speed = 0.0006 + i*0.00008;
      const r = 70 + (i%3)*22;            // 3 anéis concêntricos
      const angle = ts * speed + i * (Math.PI*2/10);
      const x = cx + Math.cos(angle) * r;
      const y = cy + Math.sin(angle) * r * 0.85;  // ligeiramente elíptico
      // Halo
      fctx.shadowColor = t.lightColor; fctx.shadowBlur = 18;
      fctx.fillStyle = t.lightColor;
      fctx.beginPath(); fctx.arc(x, y, 6, 0, Math.PI*2); fctx.fill();
      fctx.shadowBlur = 0;
      // Emoji do mundo
      fctx.font = '14px Arial'; fctx.textAlign = 'center'; fctx.textBaseline = 'middle';
      fctx.fillText(t.lightEmoji, x, y);
    });

    // Yuta no centro com aura forte
    const auraR = 50 + Math.sin(ts*0.003)*4;
    const grd = fctx.createRadialGradient(cx, cy, 10, cx, cy, auraR);
    grd.addColorStop(0, 'rgba(255,255,255,0.9)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    fctx.fillStyle = grd; fctx.beginPath(); fctx.arc(cx, cy, auraR, 0, Math.PI*2); fctx.fill();
    drawYuta(fctx, cx, cy, 30, ts, true);

    finalAnimId = requestAnimationFrame(frame);
  }
  finalAnimId = requestAnimationFrame(frame);
}

// ════════════════════════════════════════
// DICA E ECONOMIA DE DICAS
// ════════════════════════════════════════
function useHint() {
  const lvl = getLevel(currentLevel);
  // 100🪙 em fases de boss (chase/survival/miniboss), 20🪙 nas restantes.
  const isBossLevel = (lvl.type === 'boss' || lvl.type === 'survival' || lvl.type === 'miniboss');
  const hintCost = isBossLevel ? 100 : 20;
  if (Save.coins < hintCost) { showToast(`Precisas de ${hintCost}🪙 para a dica!`); return; }

  // Passar o estado actual: já tem chave? tem escudo?
  let alreadyHasKey = false;
  if (lvl.needsKey) {
    let keyOnMap = false;
    for (let y=0;y<lvl.size && !keyOnMap;y++) for (let x=0;x<lvl.size;x++) if (lvl.grid[y][x] === 5) { keyOnMap = true; break; }
    alreadyHasKey = !keyOnMap; // se já não há chave no mapa, é porque foi apanhada
    if (lvl.exitOpen) alreadyHasKey = true; // portal aberto = chave concluída
  }

  const result = spaceTimeBFS(lvl, playerPos, enemies, turnCounter, 4000, alreadyHasKey, !!shieldActive);

  if(!result || result.length === 0) {
    showToast("Sem saída clara! Tenta recuar com 'Tentar de novo'.");
    return;
  }
  Save.coins -= hintCost;
  Save.stats.hintsThisLevel++;
  Save.stats.totalHintsUsed = (Save.stats.totalHintsUsed || 0) + 1;
  saveData(); updateBank(true);
  hintPath = result;
  showToast(`💡 Dica Ativada! (-${hintCost}🪙)`);
}

// BFS no espaço-tempo. Considera:
//   • paredes/spikes/altSpike sincronizado com turn,
//   • inimigos (chase) que perseguem em turnos ímpares,
//   • chave do mundo (tile 5) — vencer = ter chave + estar no portal,
//   • survival — sobreviver `surviveTurns` e estar no portal SEM laser ativo,
//   • freeze e shield activos no momento da chamada.
// startKey: indica se já temos chave neste estado (passa como true se já apanhada antes).
function spaceTimeBFS(lvl, startP, startE, startT, maxIters = 4000, startKey = false, startShield = false) {
  const hasKeyNeed = !!lvl.needsKey;
  const isSurvival = lvl.type === 'survival';
  const freezeAtStart = freezeTurns;

  // Estado inicial — se a chave já não está no grid (jogador apanhou-a), startKey deve ser true.
  let initialKey = startKey;
  if (hasKeyNeed && !initialKey) {
    // Detectar se ainda há tile 5 no grid; se não houver, é porque já foi apanhada.
    let keyOnMap = false;
    for (let y=0;y<lvl.size && !keyOnMap;y++) for (let x=0;x<lvl.size;x++) if (lvl.grid[y][x] === 5) { keyOnMap = true; break; }
    if (!keyOnMap) initialKey = true;
  }

  const start = { p: {...startP}, e: startE.map(en=>({...en})), t: startT, path: [], k: initialKey, sh: startShield };
  const q = [start];
  const vis = new Set();
  let iterations = 0;

  // Para survival: precisamos de chegar ao portal DEPOIS de surviveTurns. exitOpen é abrir aos surviveTurns.
  const exitOpenAt = isSurvival ? (lvl.surviveTurns || 0) : 0;

  while (q.length > 0 && iterations < maxIters) {
    iterations++;
    const curr = q.shift();

    // Vitória ──
    const atHole = (curr.p.x === lvl.hole.x && curr.p.y === lvl.hole.y);
    if (atHole) {
      if (isSurvival) {
        if (curr.t >= startT + exitOpenAt) return curr.path; // portal abriu
      } else if (hasKeyNeed && !curr.k) {
        // precisa da chave primeiro — não pode vencer sem
      } else {
        return curr.path;
      }
    }

    [[0,1],[1,0],[0,-1],[-1,0],[0,0]].forEach(([dx,dy]) => {
      const nx = curr.p.x + dx, ny = curr.p.y + dy, nt = curr.t + 1;
      if (nx<0||ny<0||nx>=lvl.size||ny>=lvl.size) return;
      const tile = lvl.grid[ny][nx];
      const isWall = tile === 1;
      const isSpike = tile === 2;
      const isAltSpikeHit  = tile === 3 && (nt % 2 !== 0);
      const isAltSpikeWall = tile === 3 && (curr.t % 2 === 0);
      if (isWall || isSpike || isAltSpikeHit || isAltSpikeWall) return;

      // Inimigos seguem o player em turnos ímpares (a não ser que freeze esteja activo)
      let simE;
      const turnsSinceFreeze = (nt - startT);
      const stillFrozen = freezeAtStart > 0 && turnsSinceFreeze <= freezeAtStart;
      if (nt % 2 === 0 || stillFrozen) {
        simE = curr.e.map(en => ({x: en.x, y: en.y}));
      } else {
        simE = curr.e.map(en => {
          let nex = en.x, ney = en.y;
          const edx = nx > nex ? 1 : (nx < nex ? -1 : 0);
          const edy = ny > ney ? 1 : (ny < ney ? -1 : 0);
          if (edx!==0 && isValidEnemyMove(lvl, nex+edx, ney)) nex+=edx;
          else if (edy!==0 && isValidEnemyMove(lvl, nex, ney+edy)) ney+=edy;
          else if (edx===0 && edy!==0) {
            if (isValidEnemyMove(lvl, nex+1, ney)) nex+=1;
            else if (isValidEnemyMove(lvl, nex-1, ney)) nex-=1;
          }
          return { x: nex, y: ney };
        });
      }
      // Colisão com inimigos (target ou troca)
      if (simE.some(en => en.x === nx && en.y === ny)) return;
      if (curr.e.some((en, i) => en.x === nx && en.y === ny && simE[i].x === curr.p.x && simE[i].y === curr.p.y)) return;

      // Survival: laser ATTACK no turn 'nt' mata o jogador (a não ser que tenha shield)
      let consumedShield = false;
      if (isSurvival) {
        // Reusa a função existente de laser — mas com turnCounter substituído pelo nt simulado.
        const tilesAtt = (function() {
          const pattern = (typeof BOSS_PATTERN_VARIANTS !== 'undefined') ? getBossPatternForTurn(lvl, nt) : null;
          if (!pattern) return new Set();
          const phase = nt % 4;
          const step = pattern[phase];
          if (!step || step.m !== 'attack' || nt === 0) return new Set();
          return getLaserTiles(step.s, lvl.boss.x, lvl.boss.y, lvl.size);
        })();
        if (tilesAtt.has(`${nx},${ny}`)) {
          if (curr.sh) consumedShield = true;
          else return; // morte
        }
        // Não pode entrar na tile do boss
        if (nx === lvl.boss.x && ny === lvl.boss.y) return;
      }

      // Chave do mundo: passar pela tile 5 marca hasKey = true.
      let nk = curr.k;
      if (hasKeyNeed && tile === 5) nk = true;

      const newSh = curr.sh && !consumedShield;
      const stateKey = `${nx},${ny}|${simE.map(e=>`${e.x},${e.y}`).join('-')}|${nt%4}|${nk?1:0}|${newSh?1:0}`;
      if (!vis.has(stateKey)) {
        vis.add(stateKey);
        q.push({ p: {x:nx,y:ny}, e: simE, t: nt, path: [...curr.path, {x:nx,y:ny}], k: nk, sh: newSh });
      }
    });
  }
  return null;
}

// Helper: dado um turn simulado, devolve o pattern atual do boss (rotação a cada 4 turns).
function getBossPatternForTurn(lvl, turn) {
  const boss = (typeof getBossForLevel === 'function') ? getBossForLevel(currentLevel) : null;
  if (!boss) return null;
  const variants = (typeof BOSS_PATTERN_VARIANTS !== 'undefined') ? BOSS_PATTERN_VARIANTS[boss.idx] : null;
  if (!variants || variants.length === 0) return null;
  const round = Math.floor(turn / 4);
  return variants[round % variants.length];
}

// ════════════════════════════════════════
// RENDERIZAÇÃO E RASTOS
// ════════════════════════════════════════
let shakeTiles = []; function shakeTile(x,y) { shakeTiles.push({x,y,t:0}); }

// [BONUS FIX] Fuga de memória crítica: a versão anterior criava um novo elemento <canvas>
// e chamava t.innerHTML='' a cada frame (~60x/seg) no ecrã de título.
// Ao fim de poucos segundos, centenas de canvases eram criados e destruídos,
// ocupando memória e causando reflows no DOM.
// Solução: canvas persistente, criado apenas uma vez. Só redesenhamos o conteúdo.
let previewCanvas = null;
function drawPreviewBlob() {
    const t = document.getElementById('title-yuta-preview');
    if(!previewCanvas || !t.contains(previewCanvas)) {
        previewCanvas = document.createElement('canvas');
        previewCanvas.width = 90; previewCanvas.height = 90;
        t.innerHTML = '';
        t.appendChild(previewCanvas);
        // ── Easter egg: clica 7 vezes no Yuta para uma surpresa ──
        t.addEventListener('click', onYutaPokeClick);
        t.style.cursor = 'pointer';
    }
    const pctxP = previewCanvas.getContext('2d');
    pctxP.clearRect(0, 0, 90, 90);
    drawYuta(pctxP, 45, 45, TILE * 0.7, performance.now());
}

let _yutaPokeCount = 0, _yutaPokeTimer = null;
function onYutaPokeClick() {
  _yutaPokeCount++;
  // Pequeno hop visual + som
  if (Audio.enabled) Audio.play(400 + _yutaPokeCount*60, 'sine', 0.08, 0.12);
  const t = document.getElementById('title-yuta-preview');
  if (t) { t.style.transform = 'scale(1.15)'; setTimeout(() => { t.style.transform = ''; }, 120); }
  if (_yutaPokeTimer) clearTimeout(_yutaPokeTimer);
  _yutaPokeTimer = setTimeout(() => { _yutaPokeCount = 0; }, 2500);
  if (_yutaPokeCount >= 7) {
    _yutaPokeCount = 0;
    triggerYutaSurprise();
  } else if (_yutaPokeCount >= 4) {
    showToast(`🎉 ${7 - _yutaPokeCount} mais para uma surpresa…`);
  }
}

function triggerYutaSurprise() {
  spawnConfetti();
  if (Audio.enabled) {
    [523, 659, 784, 1046, 1318, 1568, 2093].forEach((f,i) =>
      setTimeout(() => Audio.play(f, 'triangle', 0.22, 0.18), i*100));
  }
  // Recompensa: 25 moedas + skin Lendária se ainda não tiver
  Save.coins = (Save.coins || 0) + 25;
  if (Save.unlocked && Array.isArray(Save.unlocked.skin) && !Save.unlocked.skin.includes(6)) {
    Save.unlocked.skin.push(6);
    showToast('✨ +25🪙 e Skin Lendária desbloqueada! Yuta agradece o carinho.');
  } else {
    showToast('💜 +25🪙 — Yuta gosta de festinhas.');
  }
  saveData(); updateBank();
}

function loop(ts) {
  requestAnimationFrame(loop);
  const screen = document.querySelector('.screen.active');
  if(screen && screen.id==='title-screen') drawPreviewBlob();
  if(!screen || screen.id!=='game-screen') return;

  if(anim.active) {
    const elapsed = ts - anim.startTime; anim.t = Math.min(elapsed/anim.dur, 1);
    if(anim.t>=1){ anim.active=false; onMoveEnd(); }
  }
  shakeTiles = shakeTiles.filter(s=>{ s.t+=0.08; return s.t<1; }); drawFrame(ts);
}

function drawFrame(ts) {
  const lvl = getLevel(currentLevel); const S = lvl.size; const W = canvas.width, H = canvas.height;
  const theme = THEMES[Math.floor(currentLevel/10) % THEMES.length]; ctx.clearRect(0,0,W,H);

  for(let y=0;y<S;y++) {
    for(let x=0;x<S;x++) {
      const tx=x*TILE, ty=y*TILE;
      if(lvl.grid[y][x]===1) {
        const shake = shakeTiles.find(s=>s.x===x&&s.y===y), sOff = shake ? Math.sin(shake.t*Math.PI*4)*(1-shake.t)*5 : 0; drawWall(ctx, tx+sOff, ty, theme, x, y);
      } else {
        drawFloor(ctx, tx, ty, x, y, theme);
        if(lvl.grid[y][x]===2) drawSpike(ctx, tx, ty, ts, true);
        if(lvl.grid[y][x]===3) drawAltSpike(ctx, tx, ty, ts, x, y);
        if(lvl.grid[y][x]===4) drawCoin(ctx, tx, ty, ts);
        if(lvl.grid[y][x]===5) drawKey(ctx, tx, ty, ts);
        
        if(x===lvl.hole.x && y===lvl.hole.y) { if(lvl.exitOpen) drawHole(ctx, tx, ty, ts, true); else drawHole(ctx, tx, ty, ts, false); }
        if(hintPath.find(h=>h.x===x&&h.y===y)) { ctx.fillStyle='rgba(255,200,0,0.5)'; ctx.beginPath(); ctx.arc(tx+TILE/2, ty+TILE/2, 6, 0, Math.PI*2); ctx.fill(); }
      }
    }
  }

  if(lvl.type === 'survival' && !anim.active) drawLasers(ctx, lvl.boss, S, ts);

  // ── RASTO ──
  // O rastro segue ATRÁS do Yuta. Durante a animação, termina na posição visual
  // interpolada do personagem (não no destino final), evitando que apareça "à frente".
  if (moveHistory.length > 0 || anim.active) {
    const trailData = CATALOG.trail[Save.equipped.trail] || CATALOG.trail[0];
    const tColor = trailData.color === 'theme' ? theme.accent : trailData.color;

    // Calcular posição final do rastro (= posição visual atual do Yuta)
    let endX, endY;
    if (anim.active) {
      const e = springEase(anim.t);
      endX = (anim.sx + (anim.tx - anim.sx)*e)*TILE + TILE/2;
      endY = (anim.sy + (anim.ty - anim.sy)*e)*TILE + TILE/2;
    } else {
      endX = playerPos.x*TILE + TILE/2;
      endY = playerPos.y*TILE + TILE/2;
    }

    // Pontos antigos: máximo 6 últimos passos
    const tail = moveHistory.slice(-6);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.lineWidth = TILE * 0.15;

    // Desenhar com gradiente de transparência (mais fraco no início, mais forte no fim)
    if (tail.length > 0) {
      // Vamos desenhar segmento por segmento com alpha crescente
      const points = tail.map(h => ({ x: h.px*TILE+TILE/2, y: h.py*TILE+TILE/2 }));
      points.push({ x: endX, y: endY });
      for (let i=0; i < points.length - 1; i++) {
        const a = 0.12 + (0.5 * (i+1) / points.length);
        ctx.globalAlpha = a;
        ctx.strokeStyle = tColor;
        ctx.beginPath();
        ctx.moveTo(points[i].x,   points[i].y);
        ctx.lineTo(points[i+1].x, points[i+1].y);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1.0;
  }

  if(lvl.type === 'survival') {
    drawBossCenter(ctx, lvl.boss.x*TILE+TILE/2, lvl.boss.y*TILE+TILE/2, ts, theme);
  } else if(lvl.type === 'boss') {
    enemies.forEach((e, i) => {
        const ecx = e.x*TILE+TILE/2, ecy = e.y*TILE+TILE/2;
        if(i === 0) drawBossCenter(ctx, ecx, ecy, ts, theme);
        else drawEnemy(ctx, ecx, ecy, ts, freezeTurns > 0, theme);
    });
  } else if(lvl.type === 'miniboss') {
    // Mini-boss: visual próprio (eco do boss do mundo); restantes inimigos normais
    enemies.forEach((e, i) => {
        const ecx = e.x*TILE+TILE/2, ecy = e.y*TILE+TILE/2;
        if(i === 0) drawMiniBoss(ctx, ecx, ecy, ts, theme);
        else drawEnemy(ctx, ecx, ecy, ts, freezeTurns > 0, theme);
    });
  } else {
    enemies.forEach(e => drawEnemy(ctx, e.x*TILE+TILE/2, e.y*TILE+TILE/2, ts, freezeTurns > 0, theme));
  }

  if(gameState !== 'lose') {
    let px, py, pex, pey;
    if(anim.active) {
      const e = springEase(anim.t);
      px = (anim.sx + (anim.tx - anim.sx)*e)*TILE; py = (anim.sy + (anim.ty - anim.sy)*e)*TILE;
      pex = (petPos.x + (anim.sx - petPos.x)*anim.t)*TILE; pey = (petPos.y + (anim.sy - petPos.y)*anim.t)*TILE;
    } else { px = playerPos.x*TILE; py = playerPos.y*TILE; pex = petPos.x*TILE; pey = petPos.y*TILE; }
    if(Save.equipped.pet > 0 && (pex !== px || pey !== py || moves === 0)) drawPet(ctx, pex+TILE/2, pey+TILE/2, TILE*0.25, ts);
    drawYuta(ctx, px+TILE/2, py+TILE/2, TILE*0.37, ts, shieldActive);
  }

  // ── PÓS-PROCESSAMENTO: BLOOM + COLOR GRADING ──
  applyBloomAndGrading(theme);
}

// ── BLOOM em half-res + COLOR GRADING por mundo ──
// Estratégia performante: copiar canvas para offscreen 1/4 do tamanho,
// destacar pixels brilhantes via filter, fazer blur, e desenhar de volta com `lighter`.
let _bloomCanvas = null, _bloomCtx = null;
let _bloomCanvas2 = null, _bloomCtx2 = null;
function applyBloomAndGrading(theme) {
  const W = canvas.width, H = canvas.height;
  // Half-resolution para performance — preserva ~95% da qualidade visual.
  const bw = Math.max(64, Math.floor(W/4)), bh = Math.max(64, Math.floor(H/4));

  if (!_bloomCanvas || _bloomCanvas.width !== bw) {
    _bloomCanvas  = document.createElement('canvas'); _bloomCanvas.width  = bw; _bloomCanvas.height = bh;
    _bloomCanvas2 = document.createElement('canvas'); _bloomCanvas2.width = bw; _bloomCanvas2.height = bh;
    _bloomCtx  = _bloomCanvas .getContext('2d');
    _bloomCtx2 = _bloomCanvas2.getContext('2d');
  }
  // 1) Copiar canvas para metade da resolução — brilhos saturados, escuros suprimidos
  _bloomCtx.clearRect(0, 0, bw, bh);
  _bloomCtx.filter = 'brightness(1.6) saturate(1.4) contrast(2.6)';
  _bloomCtx.drawImage(canvas, 0, 0, bw, bh);
  _bloomCtx.filter = 'none';
  // 2) Aplicar blur multipasse com filter (blur de 6 → 12 → 18)
  _bloomCtx2.clearRect(0, 0, bw, bh);
  _bloomCtx2.filter = 'blur(6px)';
  _bloomCtx2.drawImage(_bloomCanvas, 0, 0);
  _bloomCtx.clearRect(0, 0, bw, bh);
  _bloomCtx.filter = 'blur(10px)';
  _bloomCtx.drawImage(_bloomCanvas2, 0, 0);
  _bloomCtx.filter = 'none';

  // 3) Compor de volta no canvas principal com adição luminosa
  // Em momentos de ação, glow intenso; em calma absoluta, suave (não é frenesi).
  const calm = (typeof _calmLevel === 'number') ? _calmLevel : 0.5;
  const bloomAlpha = 0.35 + (1 - calm) * 0.30;  // 0.35 (calmo) a 0.65 (acção)
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = bloomAlpha;
  ctx.drawImage(_bloomCanvas, 0, 0, W, H);
  ctx.restore();

  // 4) Color grading — overlay subtil na cor de acento do mundo
  if (theme && theme.accent) {
    ctx.save();
    ctx.globalCompositeOperation = 'overlay';
    ctx.globalAlpha = 0.10;
    ctx.fillStyle = theme.accent;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
    // Vinheta nas bordas para foco
    const grd = ctx.createRadialGradient(W/2, H/2, Math.min(W,H)*0.35, W/2, H/2, Math.min(W,H)*0.7);
    grd.addColorStop(0, 'rgba(0,0,0,0)');
    grd.addColorStop(1, 'rgba(0,0,0,0.35)');
    ctx.save(); ctx.fillStyle = grd; ctx.fillRect(0, 0, W, H); ctx.restore();
  }
}

// ════════════════════════════════════════
// PADRÕES DE LASERS — um por Boss survival.
// Para cada fase do ciclo (turn%4 = 1,2,3,0) define-se: warn ou attack + shape.
// ════════════════════════════════════════
// Cada boss tem MÚLTIPLAS variantes de padrão. A cada ronda de 4 turns,
// muda para a variante seguinte — o jogador não consegue prever cegamente.
const BOSS_PATTERN_VARIANTS = {
  1: [ // Veridis
    { 1:{m:'warn',s:'cross'}, 2:{m:'attack',s:'cross'}, 3:{m:'rest'},           0:{m:'rest'}            },
    { 1:{m:'warn',s:'diag'},  2:{m:'attack',s:'diag'},  3:{m:'rest'},           0:{m:'rest'}            }
  ],
  3: [ // Solúfar
    { 1:{m:'warn',s:'cross'}, 2:{m:'attack',s:'cross'}, 3:{m:'warn', s:'diag'}, 0:{m:'attack',s:'diag'} },
    { 1:{m:'warn',s:'diag'},  2:{m:'attack',s:'diag'},  3:{m:'warn', s:'cross'},0:{m:'attack',s:'cross'}},
    { 1:{m:'warn',s:'star'},  2:{m:'attack',s:'star'},  3:{m:'rest'},           0:{m:'rest'}            }
  ],
  5: [ // Necrarch
    { 1:{m:'warn',s:'ring'},  2:{m:'attack',s:'ring'},  3:{m:'warn', s:'cross'},0:{m:'attack',s:'cross'}},
    { 1:{m:'warn',s:'cross'}, 2:{m:'attack',s:'cross'}, 3:{m:'warn', s:'ring'}, 0:{m:'attack',s:'ring'} },
    { 1:{m:'warn',s:'diag'},  2:{m:'attack',s:'diag'},  3:{m:'warn', s:'ring'}, 0:{m:'attack',s:'ring'} }
  ],
  7: [ // Reina
    { 1:{m:'warn',s:'star'},  2:{m:'attack',s:'star'},  3:{m:'rest'},           0:{m:'rest'}            },
    { 1:{m:'warn',s:'cross'}, 2:{m:'attack',s:'cross'}, 3:{m:'warn', s:'diag'}, 0:{m:'attack',s:'diag'} },
    { 1:{m:'warn',s:'ring'},  2:{m:'attack',s:'ring'},  3:{m:'warn', s:'star'}, 0:{m:'attack',s:'star'} }
  ],
  9: [ // VÓID
    { 1:{m:'warn',s:'all'},   2:{m:'attack',s:'all'},   3:{m:'rest'},           0:{m:'rest'}            },
    { 1:{m:'warn',s:'star'},  2:{m:'attack',s:'star'},  3:{m:'warn', s:'ring'}, 0:{m:'attack',s:'ring'} },
    { 1:{m:'warn',s:'cross'}, 2:{m:'attack',s:'cross'}, 3:{m:'warn', s:'diag'}, 0:{m:'attack',s:'diag'} }
  ]
};

function getLaserTiles(shape, bx, by, size) {
  // Devolve um Set<"x,y"> com as tiles afectadas pela forma `shape` centrada em (bx,by).
  const set = new Set();
  const add = (x,y) => { if(x>=0 && x<size && y>=0 && y<size) set.add(`${x},${y}`); };
  const wantsCross = (shape==='cross' || shape==='star' || shape==='all');
  const wantsDiag  = (shape==='diag'  || shape==='star' || shape==='all');
  const wantsRing  = (shape==='ring'  || shape==='all');
  if (wantsCross) for(let i=0;i<size;i++){ add(bx,i); add(i,by); }
  if (wantsDiag)  for(let i=-size;i<size;i++){ add(bx+i,by+i); add(bx+i,by-i); }
  if (wantsRing) {
    const R = 2;
    for(let dx=-R; dx<=R; dx++) for(let dy=-R; dy<=R; dy++)
      if (Math.abs(dx)===R || Math.abs(dy)===R) add(bx+dx, by+dy);
  }
  return set;
}

function getBossPattern(levelIdx) {
  const boss = getBossForLevel(levelIdx);
  const fallback = BOSS_PATTERN_VARIANTS[3][0];
  if (!boss) return fallback;
  const variants = BOSS_PATTERN_VARIANTS[boss.idx];
  if (!variants || variants.length === 0) return fallback;
  // Roda padrão a cada 4 turns (uma "ronda" completa)
  const round = Math.floor(turnCounter / 4);
  return variants[round % variants.length];
}

function drawLasers(ctx, boss, size, ts) {
  const pattern = getBossPattern(currentLevel);
  const phase = turnCounter % 4;
  const warnColor = `rgba(255, 0, 0, ${0.2 + Math.abs(Math.sin(ts*0.01))*0.2})`;
  const attColor  = `rgba(255, 50, 0, 0.8)`;
  const step = pattern[phase]; if (!step) return;
  // Não dispara nada no turn 0 inicial para dar tempo ao jogador
  if (turnCounter === 0) return;
  ctx.fillStyle = step.m === 'attack' ? attColor : warnColor;
  const tiles = getLaserTiles(step.s, boss.x, boss.y, size);
  tiles.forEach(k => { const [x,y] = k.split(',').map(Number); ctx.fillRect(x*TILE, y*TILE, TILE, TILE); });
}

// True se o jogador está em tile de ATAQUE neste turno (deve morrer).
function isPlayerHitByBossLaser(lvl, px, py) {
  const pattern = getBossPattern(currentLevel);
  const phase = turnCounter % 4;
  const step = pattern[phase]; if (!step || step.m !== 'attack') return false;
  if (turnCounter === 0) return false;
  const tiles = getLaserTiles(step.s, lvl.boss.x, lvl.boss.y, lvl.size);
  return tiles.has(`${px},${py}`);
}

// Mini-boss: silhueta de "eco" do boss do mundo, mais pequena e ágil.
function drawMiniBoss(ctx, cx, cy, ts, theme) {
  const r = TILE * 0.38 + Math.sin(ts*0.008)*2;
  ctx.save(); ctx.translate(cx, cy);
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3;

  // Aro externo na cor do mundo
  const grd = ctx.createRadialGradient(0,0,r*0.3, 0,0,r);
  grd.addColorStop(0, theme.accent);
  grd.addColorStop(1, theme.wallColor || '#000');
  ctx.fillStyle = grd;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI*2); ctx.fill();
  ctx.shadowColor = 'transparent';

  // Núcleo escuro
  ctx.fillStyle = '#0a0a14';
  ctx.beginPath(); ctx.arc(0, 0, r*0.7, 0, Math.PI*2); ctx.fill();

  // Olho que segue
  const eyeOff = Math.sin(ts*0.005)*r*0.2;
  ctx.fillStyle = theme.accent;
  ctx.beginPath(); ctx.arc(eyeOff, -r*0.05, r*0.28, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = '#000';
  ctx.beginPath(); ctx.arc(eyeOff, -r*0.05, r*0.13, 0, Math.PI*2); ctx.fill();

  // Pequenos cornes/picos
  ctx.fillStyle = theme.accent;
  ctx.beginPath();
  ctx.moveTo(-r*0.55,-r*0.55); ctx.lineTo(-r*0.35,-r*0.95); ctx.lineTo(-r*0.15,-r*0.55);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo( r*0.55,-r*0.55); ctx.lineTo( r*0.35,-r*0.95); ctx.lineTo( r*0.15,-r*0.55);
  ctx.closePath(); ctx.fill();

  ctx.restore();
}

// Desenha um Boss único por mundo (10 visuais distintos).
// O parâmetro opcional `rOverride` permite renderizar o boss em qualquer tamanho
// (útil para a tela de revelação onde queremos um boss imponente, não miniatura).
function drawBossCenter(ctx, cx, cy, ts, theme, rOverride) {
    const boss = getBossForLevel(currentLevel);
    const shape = boss ? boss.shape : 'eye';
    const color = boss ? boss.color : (theme.eColor || '#ff0044');
    const pulse = Math.sin(ts*0.01)*2;
    const r = (rOverride || TILE*0.48) + pulse;
    ctx.save(); ctx.translate(cx, cy);
    ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 4;

    if (shape === 'alien') {
        // ── Xharo, o Devorador ── corpo de massa escura com olho ciano hipnótico,
        // halo aural ciano e tentáculos a balouçar.
        const aura = ctx.createRadialGradient(0,0,r*0.5, 0,0,r*1.4);
        aura.addColorStop(0, color+'88'); aura.addColorStop(1,'rgba(0,0,0,0)');
        ctx.fillStyle = aura; ctx.beginPath(); ctx.arc(0,0,r*1.4,0,Math.PI*2); ctx.fill();
        // Tentáculos atrás
        ctx.strokeStyle = color; ctx.lineWidth = r*0.13; ctx.lineCap='round';
        for (let i=-2;i<=2;i++) {
          const wob = Math.sin(ts*0.004 + i)*r*0.1;
          ctx.beginPath(); ctx.moveTo(i*r*0.32, r*0.5);
          ctx.quadraticCurveTo(i*r*0.55+wob, r*0.95, i*r*0.4, r*1.25);
          ctx.stroke();
        }
        // Corpo
        const body = ctx.createRadialGradient(-r*0.2,-r*0.3,0, 0,0,r);
        body.addColorStop(0,'#1a0033'); body.addColorStop(1,'#000');
        ctx.fillStyle = body; ctx.beginPath(); ctx.arc(0,0,r,0,Math.PI*2); ctx.fill();
        ctx.shadowColor = 'transparent';
        // Olho gigante ciano
        ctx.fillStyle = '#003a3a';
        ctx.beginPath(); ctx.arc(0, -r*0.05, r*0.62, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = color;
        ctx.beginPath(); ctx.arc(0, -r*0.05, r*0.5, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = '#000';
        ctx.beginPath(); ctx.arc(Math.sin(ts*0.003)*r*0.18, -r*0.05, r*0.24, 0, Math.PI*2); ctx.fill();
        // Reflexo branco
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.beginPath(); ctx.arc(-r*0.15, -r*0.18, r*0.08, 0, Math.PI*2); ctx.fill();
    }
    else if (shape === 'flower') {
        // ── Mãe-Raiz Veridis ── flor carnívora com pétalas em camadas e mandíbula
        ctx.shadowColor = '#330000'; ctx.shadowBlur = 18;
        // Pétalas exteriores (escuras)
        ctx.fillStyle = '#882200';
        for (let i=0;i<8;i++){
          const a = i*Math.PI/4 + ts*0.0003;
          ctx.beginPath();
          ctx.ellipse(Math.cos(a)*r*0.7, Math.sin(a)*r*0.7, r*0.55, r*0.22, a, 0, Math.PI*2);
          ctx.fill();
        }
        // Pétalas internas (cor primária)
        ctx.fillStyle = color;
        for (let i=0;i<6;i++){
          const a = i*Math.PI/3 + ts*0.0006;
          ctx.beginPath();
          ctx.ellipse(Math.cos(a)*r*0.45, Math.sin(a)*r*0.45, r*0.42, r*0.20, a, 0, Math.PI*2);
          ctx.fill();
        }
        ctx.shadowColor = 'transparent';
        // Boca/centro escuro
        const mouthOpen = (Math.sin(ts*0.003)*0.5 + 0.5);
        ctx.fillStyle = '#0a0a00';
        ctx.beginPath(); ctx.arc(0,0,r*0.42,0,Math.PI*2); ctx.fill();
        // Dentes
        ctx.fillStyle = '#fff8a0';
        for (let i=0;i<8;i++){
          const a = i*Math.PI/4;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a)*r*0.42, Math.sin(a)*r*0.42);
          ctx.lineTo(Math.cos(a+0.15)*r*0.34, Math.sin(a+0.15)*r*0.34);
          ctx.lineTo(Math.cos(a-0.15)*r*0.34, Math.sin(a-0.15)*r*0.34);
          ctx.closePath(); ctx.fill();
        }
        // Pólen central pulsante
        ctx.fillStyle = '#ffff66';
        ctx.beginPath(); ctx.arc(0,0,r*0.13*(0.6+mouthOpen*0.4),0,Math.PI*2); ctx.fill();
    }
    else if (shape === 'crystal') {
        // ── Krystallos, o Frio ── titã de gelo com facetas refletindo luz
        // Halo gelado
        const aura = ctx.createRadialGradient(0,0,r*0.4, 0,0,r*1.5);
        aura.addColorStop(0, '#aaeeff66'); aura.addColorStop(1,'rgba(0,0,0,0)');
        ctx.fillStyle = aura; ctx.beginPath(); ctx.arc(0,0,r*1.5,0,Math.PI*2); ctx.fill();
        // Diamante exterior — mais pontas
        const points = 6;
        ctx.fillStyle = '#0066aa';
        ctx.beginPath();
        for (let i=0;i<points*2;i++){
          const a = (i*Math.PI/points) - Math.PI/2;
          const rr = (i%2===0) ? r*1.05 : r*0.55;
          ctx.lineTo(Math.cos(a)*rr, Math.sin(a)*rr);
        }
        ctx.closePath(); ctx.fill();
        // Diamante interior brilhante
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(0,-r*0.85); ctx.lineTo(r*0.6,-r*0.15); ctx.lineTo(r*0.4,r*0.85);
        ctx.lineTo(-r*0.4,r*0.85); ctx.lineTo(-r*0.6,-r*0.15);
        ctx.closePath(); ctx.fill();
        ctx.shadowColor = 'transparent';
        // Reflexos brancos
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.beginPath(); ctx.moveTo(0,-r*0.85); ctx.lineTo(r*0.6,-r*0.15); ctx.lineTo(0,0);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.3)';
        ctx.beginPath(); ctx.moveTo(0,r*0.85); ctx.lineTo(r*0.4,r*0.85); ctx.lineTo(0,0);
        ctx.closePath(); ctx.fill();
        // Olhos azul-gelados
        ctx.fillStyle = '#001a3a';
        ctx.beginPath(); ctx.arc(-r*0.22, -r*0.15, r*0.10, 0, Math.PI*2); ctx.fill();
        ctx.beginPath(); ctx.arc( r*0.22, -r*0.15, r*0.10, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = '#aaddff';
        ctx.beginPath(); ctx.arc(-r*0.18, -r*0.18, r*0.04, 0, Math.PI*2); ctx.fill();
        ctx.beginPath(); ctx.arc( r*0.18, -r*0.18, r*0.04, 0, Math.PI*2); ctx.fill();
    }
    else if (shape === 'eye') {
        // ── Solúfar, Rei das Areias ── olho colossal flutuante com íris ardente
        // Halo solar
        const aura = ctx.createRadialGradient(0,0,r*0.3, 0,0,r*1.3);
        aura.addColorStop(0, '#ffaa0088'); aura.addColorStop(1,'rgba(0,0,0,0)');
        ctx.fillStyle = aura; ctx.beginPath(); ctx.arc(0,0,r*1.3,0,Math.PI*2); ctx.fill();
        // Raios solares fixos atrás
        ctx.strokeStyle = '#ff880088'; ctx.lineWidth = r*0.05;
        for (let i=0;i<12;i++){
          const a = i*Math.PI/6 + ts*0.0003;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a)*r*0.95, Math.sin(a)*r*0.95);
          ctx.lineTo(Math.cos(a)*r*1.4, Math.sin(a)*r*1.4);
          ctx.stroke();
        }
        // Esférico exterior dourado
        const outer = ctx.createRadialGradient(-r*0.3,-r*0.3,r*0.1, 0,0,r);
        outer.addColorStop(0,'#fffacc'); outer.addColorStop(1,color);
        ctx.fillStyle = outer; ctx.beginPath(); ctx.arc(0,0,r,0,Math.PI*2); ctx.fill();
        ctx.shadowColor = 'transparent';
        // Esclera (branco)
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.ellipse(0,0,r*0.78,r*0.55,0,0,Math.PI*2); ctx.fill();
        // Íris vermelha em movimento
        const irisX = Math.sin(ts*0.0035)*r*0.22;
        const ir = ctx.createRadialGradient(irisX,0,r*0.05, irisX,0,r*0.32);
        ir.addColorStop(0,'#ff8866'); ir.addColorStop(0.5,'#cc1100'); ir.addColorStop(1,'#330000');
        ctx.fillStyle = ir; ctx.beginPath(); ctx.arc(irisX,0,r*0.32,0,Math.PI*2); ctx.fill();
        // Pupila
        ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(irisX,0,r*0.13,0,Math.PI*2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.beginPath(); ctx.arc(irisX-r*0.05,-r*0.05,r*0.05,0,Math.PI*2); ctx.fill();
    }
    else if (shape === 'tentacle') {
        // ── Leviatã Abissal ── massa orgânica com 8 tentáculos longos curvos
        // Tentáculos atrás (mais longos, sinuosos)
        ctx.strokeStyle = color; ctx.lineWidth = r*0.16; ctx.lineCap='round';
        for (let i=0;i<8;i++){
          const a = i*Math.PI/4 + ts*0.0006;
          const wob = Math.sin(ts*0.003 + i*1.2)*r*0.15;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a)*r*0.4, Math.sin(a)*r*0.4);
          ctx.bezierCurveTo(
            Math.cos(a)*r*1.0 + wob, Math.sin(a)*r*1.0,
            Math.cos(a+0.3)*r*1.4, Math.sin(a+0.3)*r*1.4,
            Math.cos(a+0.5)*r*1.55, Math.sin(a+0.5)*r*1.55
          );
          ctx.stroke();
          // Ventosas (3 pontos por tentáculo)
          ctx.fillStyle = '#cc0066';
          for (let s=0; s<3; s++) {
            const t = 0.4 + s*0.3;
            const sx = Math.cos(a+0.15)*r*(0.7+t);
            const sy = Math.sin(a+0.15)*r*(0.7+t);
            ctx.beginPath(); ctx.arc(sx, sy, r*0.05, 0, Math.PI*2); ctx.fill();
          }
          ctx.strokeStyle = color;
        }
        // Corpo bulboso central
        const body = ctx.createRadialGradient(-r*0.2,-r*0.3,r*0.1, 0,0,r*0.85);
        body.addColorStop(0,'#330033'); body.addColorStop(1,'#0a0014');
        ctx.fillStyle = body; ctx.beginPath(); ctx.arc(0,0,r*0.85,0,Math.PI*2); ctx.fill();
        ctx.shadowColor = 'transparent';
        // Bioluminescência — pontos a brilhar
        for (let i=0;i<6;i++){
          const a = i*Math.PI/3 + ts*0.001;
          const px = Math.cos(a)*r*0.55;
          const py = Math.sin(a)*r*0.55;
          ctx.shadowColor = color; ctx.shadowBlur = 8;
          ctx.fillStyle = color;
          ctx.beginPath(); ctx.arc(px, py, r*0.06, 0, Math.PI*2); ctx.fill();
        }
        ctx.shadowColor = 'transparent';
        // Olhos
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(-r*0.25,-r*0.15,r*0.13,0,Math.PI*2);
        ctx.arc( r*0.25,-r*0.15,r*0.13,0,Math.PI*2); ctx.fill();
        ctx.fillStyle = '#000';
        ctx.beginPath(); ctx.arc(-r*0.25,-r*0.15,r*0.06,0,Math.PI*2);
        ctx.arc( r*0.25,-r*0.15,r*0.06,0,Math.PI*2); ctx.fill();
    }
    else if (shape === 'skull') {
        // ── Necrarch, o Esquecido ── caveira com coroa e chamas verdes
        // Aura espectral
        const aura = ctx.createRadialGradient(0,0,r*0.3, 0,0,r*1.3);
        aura.addColorStop(0, color+'66'); aura.addColorStop(1,'rgba(0,0,0,0)');
        ctx.fillStyle = aura; ctx.beginPath(); ctx.arc(0,0,r*1.3,0,Math.PI*2); ctx.fill();
        // Crânio (parte de cima)
        ctx.fillStyle = '#e8e8e0';
        ctx.beginPath(); ctx.arc(0,-r*0.05,r*0.85,Math.PI*0.95,Math.PI*0.05,false); ctx.fill();
        ctx.fillRect(-r*0.6, -r*0.05, r*1.2, r*0.55);
        // Mandíbula
        ctx.beginPath(); ctx.moveTo(-r*0.55, r*0.5);
        ctx.lineTo(-r*0.4, r*0.85); ctx.lineTo(r*0.4, r*0.85);
        ctx.lineTo(r*0.55, r*0.5); ctx.closePath(); ctx.fill();
        ctx.shadowColor = 'transparent';
        // Sombras
        ctx.fillStyle = '#a8a89a';
        ctx.fillRect(-r*0.6, r*0.4, r*1.2, r*0.08);
        // Cavidades dos olhos
        ctx.fillStyle = '#000';
        ctx.beginPath(); ctx.ellipse(-r*0.3, -r*0.05, r*0.18, r*0.22, 0, 0, Math.PI*2); ctx.fill();
        ctx.beginPath(); ctx.ellipse( r*0.3, -r*0.05, r*0.18, r*0.22, 0, 0, Math.PI*2); ctx.fill();
        // Chamas verdes nos olhos
        const flick = Math.abs(Math.sin(ts*0.008));
        ctx.shadowColor = color; ctx.shadowBlur = 12;
        ctx.fillStyle = color;
        ctx.beginPath(); ctx.arc(-r*0.3, -r*0.05, r*0.08*(0.7+flick*0.3), 0, Math.PI*2); ctx.fill();
        ctx.beginPath(); ctx.arc( r*0.3, -r*0.05, r*0.08*(0.7+flick*0.3), 0, Math.PI*2); ctx.fill();
        ctx.shadowColor = 'transparent';
        // Nariz triangular
        ctx.fillStyle = '#000';
        ctx.beginPath(); ctx.moveTo(0,r*0.05);
        ctx.lineTo(-r*0.06,r*0.32); ctx.lineTo(r*0.06,r*0.32); ctx.closePath(); ctx.fill();
        // Dentes (mais detalhe)
        ctx.fillStyle = '#fff';
        for (let i=-2;i<=2;i++) {
          ctx.fillRect(i*r*0.15-r*0.05, r*0.5, r*0.10, r*0.18);
        }
        // Coroa antiga em cima
        ctx.fillStyle = '#ddaa00';
        ctx.beginPath();
        ctx.moveTo(-r*0.45, -r*0.6);
        ctx.lineTo(-r*0.3, -r*0.85);
        ctx.lineTo(-r*0.15, -r*0.7);
        ctx.lineTo(0, -r*0.95);
        ctx.lineTo(r*0.15, -r*0.7);
        ctx.lineTo(r*0.3, -r*0.85);
        ctx.lineTo(r*0.45, -r*0.6);
        ctx.lineTo(-r*0.45, -r*0.6);
        ctx.closePath(); ctx.fill();
        // Gemas na coroa
        ctx.fillStyle = '#ff0066';
        ctx.beginPath(); ctx.arc(0, -r*0.7, r*0.06, 0, Math.PI*2); ctx.fill();
    }
    else if (shape === 'robot') {
        // ── Ferrum-9000 ── caixa metálica industrial com luzes em movimento
        ctx.shadowColor = 'rgba(0,0,0,0.7)';
        ctx.shadowBlur = 12;
        // Corpo metálico com gradiente
        const body = ctx.createLinearGradient(0,-r,0,r);
        body.addColorStop(0,'#aa6622'); body.addColorStop(0.5,'#552200'); body.addColorStop(1,'#220a00');
        ctx.fillStyle = body; rrect(ctx, -r*1.05, -r*1.05, r*2.1, r*2.1, r*0.12); ctx.fill();
        ctx.shadowColor = 'transparent';
        // Painel superior (tela LED)
        ctx.fillStyle = '#000';
        rrect(ctx, -r*0.85, -r*0.85, r*1.7, r*0.4, r*0.06); ctx.fill();
        // LEDs do painel — varrem em sequência
        const sweep = Math.floor(ts/200) % 6;
        for (let i=0;i<6;i++){
          ctx.fillStyle = (i === sweep) ? color : '#332200';
          ctx.beginPath(); ctx.arc(-r*0.6 + i*r*0.24, -r*0.65, r*0.07, 0, Math.PI*2); ctx.fill();
        }
        // Mil olhos (matriz)
        for (let yy=-1; yy<=2; yy++) for (let xx=-2; xx<=2; xx++){
          ctx.fillStyle = ((xx+yy*2+Math.floor(ts/250))%4===0) ? color : '#220a00';
          ctx.beginPath();
          ctx.arc(xx*r*0.32, yy*r*0.32 + r*0.05, r*0.07, 0, Math.PI*2); ctx.fill();
        }
        // Antenas no topo
        ctx.strokeStyle = '#888'; ctx.lineWidth = r*0.05;
        ctx.beginPath(); ctx.moveTo(-r*0.7, -r*1.05); ctx.lineTo(-r*0.7, -r*1.4); ctx.stroke();
        ctx.beginPath(); ctx.moveTo( r*0.7, -r*1.05); ctx.lineTo( r*0.7, -r*1.4); ctx.stroke();
        ctx.fillStyle = '#ff3355';
        ctx.beginPath(); ctx.arc(-r*0.7, -r*1.4, r*0.08, 0, Math.PI*2); ctx.fill();
        ctx.beginPath(); ctx.arc( r*0.7, -r*1.4, r*0.08, 0, Math.PI*2); ctx.fill();
        // Parafusos
        ctx.fillStyle = '#aa6622';
        for (const [x,y] of [[-1,-1],[1,-1],[-1,1],[1,1]]) {
          ctx.beginPath(); ctx.arc(x*r*0.92, y*r*0.92, r*0.06, 0, Math.PI*2); ctx.fill();
        }
    }
    else if (shape === 'gem') {
        // ── Reina de Prismata ── gema multifacetada com prismas de luz
        ctx.shadowColor = color; ctx.shadowBlur = 18;
        // Brilhos prismáticos (raios coloridos)
        for (let i=0;i<6;i++){
          const a = i*Math.PI/3 + ts*0.0008;
          const colors = ['#ff0088','#ff8800','#ffff00','#00ff88','#0088ff','#aa00ff'];
          ctx.strokeStyle = colors[i] + '66';
          ctx.lineWidth = r*0.06;
          ctx.beginPath();
          ctx.moveTo(0,0);
          ctx.lineTo(Math.cos(a)*r*1.5, Math.sin(a)*r*1.5);
          ctx.stroke();
        }
        // Gema exterior (12 facetas)
        ctx.fillStyle = color;
        ctx.beginPath();
        for (let i=0;i<24;i++){
          const a = i*Math.PI/12 + ts*0.0006;
          const rr = (i%2===0) ? r*1.05 : r*0.7;
          ctx.lineTo(Math.cos(a)*rr, Math.sin(a)*rr);
        }
        ctx.closePath(); ctx.fill();
        ctx.shadowColor = 'transparent';
        // Facetas internas (gradiente prismático)
        const inner = ctx.createRadialGradient(-r*0.2,-r*0.2,r*0.05, 0,0,r*0.7);
        inner.addColorStop(0,'#ffffff'); inner.addColorStop(0.4,'#aaffff');
        inner.addColorStop(0.7,'#ee88ff'); inner.addColorStop(1,'#aa00aa');
        ctx.fillStyle = inner;
        ctx.beginPath();
        for (let i=0;i<8;i++){
          const a = i*Math.PI/4 + ts*0.0006;
          const rr = (i%2===0) ? r*0.6 : r*0.35;
          ctx.lineTo(Math.cos(a)*rr, Math.sin(a)*rr);
        }
        ctx.closePath(); ctx.fill();
        // Núcleo violeta brilhante
        ctx.fillStyle = '#ff00ff';
        ctx.beginPath(); ctx.arc(0,0,r*0.13,0,Math.PI*2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.beginPath(); ctx.arc(-r*0.05,-r*0.05,r*0.06,0,Math.PI*2); ctx.fill();
    }
    else if (shape === 'flame') {
        // ── Ignis, o Núcleo Vivo ── chama colossal com olhos furiosos
        // Halo de calor
        const aura = ctx.createRadialGradient(0,0,r*0.4, 0,0,r*1.5);
        aura.addColorStop(0,'#ff6600aa'); aura.addColorStop(0.5,'#ff220066'); aura.addColorStop(1,'rgba(0,0,0,0)');
        ctx.fillStyle = aura; ctx.beginPath(); ctx.arc(0,0,r*1.5,0,Math.PI*2); ctx.fill();
        // Chamas exteriores em camadas
        const wob = Math.sin(ts*0.008);
        ctx.fillStyle = '#660000';
        ctx.beginPath();
        ctx.moveTo(0,-r*1.25);
        ctx.bezierCurveTo(r*0.8+wob*5,-r*0.5, r*1.15,-0, r*0.65, r*1.05);
        ctx.bezierCurveTo(0, r*1.15, 0, r*1.15, -r*0.65, r*1.05);
        ctx.bezierCurveTo(-r*1.15,-0, -r*0.8-wob*5,-r*0.5, 0,-r*1.25);
        ctx.fill();
        // Chama principal
        const flame = ctx.createRadialGradient(0,r*0.3,r*0.1, 0,0,r);
        flame.addColorStop(0,'#ffff66'); flame.addColorStop(0.4,'#ff8800');
        flame.addColorStop(0.75,'#ff2200'); flame.addColorStop(1,'#660000');
        ctx.fillStyle = flame;
        ctx.beginPath();
        ctx.moveTo(0,-r*1.0);
        ctx.bezierCurveTo(r*0.65+wob*4,-r*0.4, r*0.95,-0, r*0.5, r);
        ctx.bezierCurveTo(0, r*1.05, 0, r*1.05, -r*0.5, r);
        ctx.bezierCurveTo(-r*0.95,-0, -r*0.65-wob*4,-r*0.4, 0,-r*1.0);
        ctx.fill();
        // Faíscas internas
        ctx.shadowColor = '#ffaa00'; ctx.shadowBlur = 8;
        ctx.fillStyle = '#ffff88';
        for (let i=0;i<3;i++) {
          const sa = ts*0.005 + i*2;
          ctx.beginPath();
          ctx.arc(Math.sin(sa)*r*0.3, -r*0.2 - i*r*0.15, r*0.05, 0, Math.PI*2);
          ctx.fill();
        }
        ctx.shadowColor = 'transparent';
        // Olhos furiosos (sobrancelhas + olhos)
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(-r*0.22,r*0.05,r*0.13,0,Math.PI*2);
        ctx.arc(r*0.22,r*0.05,r*0.13,0,Math.PI*2); ctx.fill();
        ctx.fillStyle = '#000';
        ctx.beginPath(); ctx.arc(-r*0.22,r*0.05,r*0.06,0,Math.PI*2);
        ctx.arc(r*0.22,r*0.05,r*0.06,0,Math.PI*2); ctx.fill();
        // Sobrancelhas raivosas
        ctx.strokeStyle = '#330000'; ctx.lineWidth = r*0.05; ctx.lineCap='round';
        ctx.beginPath(); ctx.moveTo(-r*0.4,-r*0.2); ctx.lineTo(-r*0.1,-r*0.05); ctx.stroke();
        ctx.beginPath(); ctx.moveTo( r*0.4,-r*0.2); ctx.lineTo( r*0.1,-r*0.05); ctx.stroke();
        // Boca rosna
        ctx.fillStyle = '#000';
        ctx.beginPath(); ctx.moveTo(-r*0.18, r*0.4);
        ctx.lineTo(-r*0.1, r*0.55); ctx.lineTo(0, r*0.42); ctx.lineTo(r*0.1, r*0.55);
        ctx.lineTo(r*0.18, r*0.4); ctx.closePath(); ctx.fill();
    }
    else if (shape === 'void') {
        // ── VÓID, a Entidade Sombria ── buraco negro vivo com anéis e olho central
        // Halo gigante violeta
        const aura = ctx.createRadialGradient(0,0,r*0.6, 0,0,r*2);
        aura.addColorStop(0,'rgba(170,68,255,0.45)'); aura.addColorStop(0.6,'rgba(80,0,200,0.25)');
        aura.addColorStop(1,'rgba(0,0,0,0)');
        ctx.fillStyle = aura; ctx.beginPath(); ctx.arc(0,0,r*2,0,Math.PI*2); ctx.fill();
        // Anel rotativo de matéria a ser engolida (8 fragmentos)
        const ringR = r*1.5;
        for (let i=0;i<14;i++){
          const a = (i/14)*Math.PI*2 + ts*0.001;
          const dist = ringR + Math.sin(ts*0.002 + i)*r*0.08;
          ctx.fillStyle = i%3===0 ? '#fff' : (i%3===1 ? '#ff66ff' : '#aa44ff');
          ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.arc(Math.cos(a)*dist, Math.sin(a)*dist*0.45, r*0.05, 0, Math.PI*2);
          ctx.fill();
        }
        ctx.shadowColor = 'transparent';
        // Esfera negra do buraco
        ctx.fillStyle = '#000';
        ctx.beginPath(); ctx.arc(0,0,r*1.05,0,Math.PI*2); ctx.fill();
        // Anéis de distorção (quanto mais perto do centro, mais branco)
        for (let i=0;i<5;i++){
          const t = i/5;
          ctx.strokeStyle = `rgba(255,255,255,${0.1 + t*0.2})`;
          ctx.lineWidth = 2 - t*0.3;
          ctx.beginPath();
          ctx.arc(0,0, r*(0.4 + i*0.13) + Math.sin(ts*0.005+i)*3, 0, Math.PI*2);
          ctx.stroke();
        }
        // Olho vermelho central — singularidade
        ctx.shadowColor = '#ff0044'; ctx.shadowBlur = 16;
        const ir = ctx.createRadialGradient(0,0,r*0.05, 0,0,r*0.22);
        ir.addColorStop(0,'#fff'); ir.addColorStop(0.3,'#ff66aa');
        ir.addColorStop(0.7,'#ff0044'); ir.addColorStop(1,'#660022');
        ctx.fillStyle = ir;
        ctx.beginPath(); ctx.arc(0,0,r*0.22,0,Math.PI*2); ctx.fill();
        ctx.shadowColor = 'transparent';
        // Pupila vertical (gato)
        ctx.fillStyle = '#000';
        ctx.beginPath(); ctx.ellipse(0,0,r*0.04,r*0.18,0,0,Math.PI*2); ctx.fill();
    }
    else {
        // fallback
        ctx.fillStyle = color; ctx.beginPath(); ctx.arc(0,0,r,0,Math.PI*2); ctx.fill();
    }
    ctx.restore();
}

function drawKey(ctx, tx, ty, ts) {
  const cx = tx + TILE/2, cy = ty + TILE/2 + Math.sin(ts*0.005)*3;
  // Halo dourado pulsante
  const haloR = TILE*0.35 + Math.sin(ts*0.008)*3;
  const halo = ctx.createRadialGradient(cx, cy, 4, cx, cy, haloR);
  halo.addColorStop(0, 'rgba(255,215,0,0.55)');
  halo.addColorStop(1, 'rgba(255,215,0,0)');
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(cx, cy, haloR, 0, Math.PI*2); ctx.fill();
  // Emoji da chave
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 2;
  ctx.fillStyle = '#ffd700';
  ctx.font = `${TILE*0.55}px Arial`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('🗝️', cx, cy);
  ctx.shadowColor = 'transparent';
}

function drawCoin(ctx, tx, ty, ts) {
    const cx = tx+TILE/2, cy = ty+TILE/2 + Math.sin(ts*0.005)*3, w = TILE*0.25 * Math.abs(Math.sin(ts*0.003)) + 2; 
    ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 2;
    ctx.fillStyle = '#ffd700'; ctx.beginPath(); ctx.ellipse(cx, cy, w, TILE*0.25, 0, 0, Math.PI*2); ctx.fill();
    ctx.shadowColor = 'transparent'; ctx.strokeStyle = '#daa520'; ctx.lineWidth=2; ctx.stroke();
}

function drawFloor(ctx, tx, ty, x, y, theme) {
  ctx.fillStyle = (x+y)%2===0 ? theme.floor1 : theme.floor2; rrect(ctx, tx+1,ty+1,TILE-2,TILE-2, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  if(theme.detail === 'stars' && (x*y)%3===0) { ctx.beginPath(); ctx.arc(tx+15, ty+15, 2, 0, 7); ctx.fill(); }
  if(theme.detail === 'grass' && (x+y)%2!==0) { ctx.fillRect(tx+10, ty+10, 2, 8); ctx.fillRect(tx+15, ty+12, 2, 6); }
  if(theme.detail === 'ice') { ctx.fillStyle='rgba(255,255,255,0.1)'; ctx.fillRect(tx+5, ty+5, TILE-10, 5); }
  if(theme.detail === 'cracks' && (x*y)%2===0) { ctx.beginPath(); ctx.moveTo(tx+10,ty+10); ctx.lineTo(tx+20,ty+15); ctx.lineTo(tx+15,ty+25); ctx.stroke(); }
}

function drawWall(ctx, tx, ty, theme, x, y) {
  // Parede com gradiente brilhante + borda iluminada na cor do mundo (mais vibrante)
  const grd = ctx.createLinearGradient(tx, ty, tx, ty+TILE);
  grd.addColorStop(0, theme.wallTop || lightenColor(theme.wallColor, 30));
  grd.addColorStop(1, theme.wallColor);
  ctx.fillStyle = grd; rrect(ctx, tx+2,ty+2,TILE-4,TILE-4, 7); ctx.fill();
  // Borda viva na cor de acento do mundo
  ctx.strokeStyle = theme.accent + 'aa'; ctx.lineWidth = 1.5; ctx.stroke();
  // Gloss top
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  rrect(ctx, tx+5,ty+5,TILE-10,(TILE-10)*0.32, 4); ctx.fill();
  // Sombra inferior interna
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  rrect(ctx, tx+5,ty+TILE*0.55,TILE-10,(TILE-10)*0.4, 4); ctx.fill();
}

// Helper: aclara uma cor hex em N% (0-100)
function lightenColor(hex, percent) {
  if (!hex || hex[0] !== '#') return hex || '#444';
  const num = parseInt(hex.slice(1), 16);
  let r = (num>>16) + Math.round(255*percent/100);
  let g = ((num>>8)&0xff) + Math.round(255*percent/100);
  let b = (num&0xff) + Math.round(255*percent/100);
  r = Math.min(255, r); g = Math.min(255, g); b = Math.min(255, b);
  return '#' + ((r<<16)|(g<<8)|b).toString(16).padStart(6,'0');
}

function drawSpike(ctx, tx, ty, ts, active) {
  const cx = tx+TILE/2, cy = ty+TILE/2;
  const pulse = active ? Math.abs(Math.sin(ts*0.006))*4 : 0;
  // Base luminosa quando ativo
  if (active) {
    ctx.fillStyle = `rgba(255,30,80,${0.18 + Math.abs(Math.sin(ts*0.01))*0.12})`;
    ctx.beginPath(); ctx.arc(cx, cy, TILE*0.42, 0, Math.PI*2); ctx.fill();
  }
  // Sombra
  ctx.shadowColor = active ? '#ff0044' : '#000';
  ctx.shadowBlur  = active ? 14 : 4;
  ctx.shadowOffsetY = 3;
  // Pico
  const top = cy - (active ? 16 : 6) - pulse;
  const grd = ctx.createLinearGradient(cx, top, cx, cy+12);
  if (active) { grd.addColorStop(0, '#ffeebb'); grd.addColorStop(0.4, '#ff5577'); grd.addColorStop(1, '#aa0033'); }
  else        { grd.addColorStop(0, '#bbbbbb'); grd.addColorStop(1, '#444444'); }
  ctx.fillStyle = grd;
  ctx.beginPath(); ctx.moveTo(cx, top); ctx.lineTo(cx-12, cy+12); ctx.lineTo(cx+12, cy+12); ctx.closePath(); ctx.fill();
  ctx.shadowColor = 'transparent';
  // Highlight
  ctx.strokeStyle = active ? '#fff5bb' : '#cccccc';
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(cx, top+1); ctx.lineTo(cx-10, cy+11); ctx.stroke();
}

function drawAltSpike(ctx, tx, ty, ts, x, y) {
  // Tile alternada (segura num turno, perigosa no outro). Visual mais legível.
  if (turnCounter % 2 === 0) {
    // SEGURA — superfície laranja vibrante com símbolo de "calma"
    const grd = ctx.createLinearGradient(tx, ty, tx, ty+TILE);
    grd.addColorStop(0, '#ffaa44'); grd.addColorStop(1, '#cc6600');
    ctx.fillStyle = grd; rrect(ctx, tx+3, ty+3, TILE-6, TILE-6, 8); ctx.fill();
    ctx.strokeStyle = '#ffd877'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = 'bold 20px Nunito,sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('✓', tx+TILE/2, ty+TILE/2);
  } else {
    drawSpike(ctx, tx, ty, ts, true);
  }
}

function drawHole(ctx, tx, ty, ts, isOpen) {
  const cx = tx+TILE/2, cy = ty+TILE/2;
  if (isOpen) {
    // PORTAL ABERTO: brilho radial em verde, forte
    const haloR = TILE*0.55 + Math.sin(ts*0.005)*4;
    const halo = ctx.createRadialGradient(cx, cy, 4, cx, cy, haloR);
    halo.addColorStop(0, 'rgba(126,255,178,0.9)');
    halo.addColorStop(0.5, 'rgba(126,255,178,0.35)');
    halo.addColorStop(1, 'rgba(126,255,178,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(cx, cy, haloR, 0, Math.PI*2); ctx.fill();
    // Núcleo escuro com anel verde
    ctx.fillStyle = '#001a0a';
    ctx.beginPath(); ctx.arc(cx, cy, TILE*0.34*(0.9+Math.sin(ts*0.004)*0.08), 0, Math.PI*2); ctx.fill();
    ctx.strokeStyle = '#7effb2'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, TILE*0.36, 0, Math.PI*2); ctx.stroke();
    // Pequenas partículas dentro
    for (let i=0;i<3;i++) {
      const a = ts*0.003 + i*Math.PI*2/3;
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.beginPath(); ctx.arc(cx + Math.cos(a)*TILE*0.18, cy + Math.sin(a)*TILE*0.18, 1.5, 0, Math.PI*2); ctx.fill();
    }
  } else {
    // PORTAL FECHADO: vermelho com cadeado, brilho pulsante
    const haloR = TILE*0.5;
    ctx.fillStyle = `rgba(255,40,80,${0.18 + Math.abs(Math.sin(ts*0.005))*0.18})`;
    ctx.beginPath(); ctx.arc(cx, cy, haloR, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#3a0010';
    ctx.beginPath(); ctx.arc(cx, cy, TILE*0.32, 0, Math.PI*2); ctx.fill();
    ctx.strokeStyle = '#ff3355'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, TILE*0.36, 0, Math.PI*2); ctx.stroke();
    ctx.fillStyle = '#ffcc00';
    ctx.font = 'bold 22px Nunito,sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('🔒', cx, cy+1);
  }
}

// Devolve a coordenada Y do "topo da cabeça" para a forma do personagem.
// Usado para colocar acessórios sem ficarem fora do shape.
function getShapeTopY(shape, r) {
  switch (shape && shape.type) {
    case 'triangle': return -r * 0.95;
    case 'star':     return -r * 0.85;
    case 'diamond':  return -r * 0.9;
    case 'heart':    return -r * 0.78;
    case 'pill':     return -r * 0.55;
    case 'square':   return -r * 0.95;
    case 'poly':     return -r * 0.85;
    default:         return -r * 0.85;
  }
}

function drawShapePath(ctx, type, r) {
  ctx.beginPath();
  if (type === 'circle')      ctx.arc(0,0,r,0,Math.PI*2);
  else if (type === 'square') ctx.roundRect(-r,-r, r*2, r*2, 10);
  else if (type === 'poly')   { for(let i=0;i<6;i++){ const a=i*Math.PI/3; ctx.lineTo(r*Math.cos(a), r*Math.sin(a)); } ctx.closePath(); }
  else if (type === 'triangle'){ ctx.moveTo(0,-r); ctx.lineTo(-r,r*0.85); ctx.lineTo(r,r*0.85); ctx.closePath(); }
  else if (type === 'star')   { for(let i=0;i<5;i++){ ctx.lineTo(Math.cos((18+i*72)*Math.PI/180)*r, -Math.sin((18+i*72)*Math.PI/180)*r); ctx.lineTo(Math.cos((54+i*72)*Math.PI/180)*r*0.5, -Math.sin((54+i*72)*Math.PI/180)*r*0.5); } ctx.closePath(); }
  else if (type === 'diamond'){ ctx.moveTo(0,-r); ctx.lineTo(r,0); ctx.lineTo(0,r); ctx.lineTo(-r,0); ctx.closePath(); }
  else if (type === 'heart')  {
    ctx.moveTo(0, -r*0.45);
    ctx.bezierCurveTo(-r*0.7,-r*1.1, -r*1.2,-r*0.1, 0, r);
    ctx.bezierCurveTo(r*1.2,-r*0.1, r*0.7,-r*1.1, 0, -r*0.45);
    ctx.closePath();
  }
  else if (type === 'pill')   { ctx.roundRect(-r, -r*0.7, r*2, r*1.4, r*0.7); }
  else                        ctx.arc(0,0,r,0,Math.PI*2);
}

function drawAccessoryProcedural(ctx, kind, r, topY, ts) {
  ctx.save();
  if (kind === 'antenna') {
    // Caulículo + esfera no topo
    ctx.strokeStyle = '#cccccc'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, topY); ctx.lineTo(0, topY - r*0.55); ctx.stroke();
    const ballY = topY - r*0.65 + Math.sin(ts*0.005)*1.5;
    ctx.fillStyle = '#ff4488'; ctx.shadowColor = '#ff4488'; ctx.shadowBlur = 8;
    ctx.beginPath(); ctx.arc(0, ballY, r*0.15, 0, Math.PI*2); ctx.fill();
  } else if (kind === 'wings') {
    // Asas pequenas atrás (esquerda e direita)
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.shadowColor = 'rgba(255,255,255,0.5)'; ctx.shadowBlur = 5;
    ctx.beginPath();
    ctx.ellipse(-r*1.0, -r*0.1, r*0.5, r*0.28, -Math.PI*0.15, 0, Math.PI*2); ctx.fill();
    ctx.beginPath();
    ctx.ellipse( r*1.0, -r*0.1, r*0.5, r*0.28,  Math.PI*0.15, 0, Math.PI*2); ctx.fill();
  } else if (kind === 'helmet') {
    // Capacete metálico que segue o topo da forma
    ctx.fillStyle = '#888'; ctx.strokeStyle = '#ccc'; ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, topY + r*0.1, r*0.85, Math.PI*1.05, Math.PI*1.95);
    ctx.lineTo(r*0.85, topY + r*0.1);
    ctx.lineTo(-r*0.85, topY + r*0.1);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // visor azul
    ctx.fillStyle = 'rgba(80,180,255,0.7)';
    ctx.fillRect(-r*0.55, topY+r*0.05, r*1.1, r*0.18);
  }
  ctx.restore();
}

// Direção de olhar — actualizada em handleMove. Faz os olhos do Yuta seguirem o movimento.
let _lookDir = { x: 0, y: 0 };
// ════════════════════════════════════════
// drawYuta — HUMANOIDE CHIBI/KAWAII
// Proporções fofas (cabeça grande, corpo compacto), olhos brilhantes, bochechas rosadas.
// ════════════════════════════════════════
function drawYuta(ctx, cx, cy, r, ts, hasShield) {
  let skin   = CATALOG.skin.find(s=>s.id === Save.equipped.skin) || CATALOG.skin[0];
  const face   = CATALOG.face[Save.equipped.face]     || CATALOG.face[0];
  const acc    = CATALOG.acc[Save.equipped.acc]       || CATALOG.acc[0];
  const hair   = (CATALOG.hair && CATALOG.hair[Save.equipped.hair])     || (CATALOG.hair && CATALOG.hair[0]);
  const outfit = (CATALOG.outfit && CATALOG.outfit[Save.equipped.outfit]) || (CATALOG.outfit && CATALOG.outfit[0]);

  const moving = (typeof anim !== 'undefined' && anim.active);

  // ── Idle subtil + walk bounce ──
  const idlePhase = Math.sin(ts*0.0035);
  const walkPhase = moving ? Math.sin(ts*0.020) : idlePhase*0.3;
  const bounce = moving ? Math.abs(Math.sin(ts*0.020))*4 - 2 : idlePhase*1.6;

  // ── PALETA SUAVE (chibi/kawaii) ──
  // Pele em tons quentes naturais, com fallback baseado no skin escolhido
  const skinPrimary = skin.isRainbow ? '#ffe0c2' : skin.c1;
  const skinShadow  = skin.isRainbow ? '#d8a080' : (skin.c2 || skinPrimary);
  const outfitColor = outfit ? outfit.primary : '#7faaff';
  const outfitAcc   = outfit ? outfit.accent  : '#ffffff';
  // Outline roxo escuro em vez de preto puro — mais suave, "vector cute"
  const STROKE      = '#3a1a4a';
  const STROKE_W    = Math.max(1.8, r * 0.06);
  const BLUSH       = '#ff9eb5';

  // ── Sombra elíptica no chão ──
  ctx.save();
  const shadowScale = 1 - Math.max(0, bounce/14);
  ctx.translate(cx, cy + r * 1.0);
  ctx.scale(shadowScale, 1);
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.beginPath(); ctx.ellipse(0, 0, r*0.62, r*0.14, 0, 0, Math.PI*2); ctx.fill();
  ctx.restore();

  // ── Posição base + inclinação direcional ──
  ctx.save();
  ctx.translate(cx, cy + bounce);
  if (moving && (anim.tx !== anim.sx || anim.ty !== anim.sy)) {
    const mx = anim.tx - anim.sx;
    if (mx !== 0) ctx.rotate((mx > 0 ? 1 : -1) * 0.04);
  }

  // ── Escudo (atrás) ──
  if (hasShield) {
    ctx.beginPath(); ctx.arc(0, 0, r*1.3, 0, Math.PI*2);
    ctx.fillStyle = 'rgba(126,255,178,0.4)'; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(126,255,178,0.85)'; ctx.stroke();
  }

  // ════════════════════════════════════════
  // CHIBI — proporções fofas. Cabeça gigante, corpinho compacto, perninhas curtas.
  // Coordenadas em Y (centro = 0):
  //   topo cabeça   ≈ -1.1r
  //   centro cabeça ≈ -0.45r (headR=0.55r)
  //   pescoço/topo torso ≈ +0.10r
  //   base torso/pernas  ≈ +0.55r
  //   pés                ≈ +0.95r
  // ════════════════════════════════════════
  const headR  = r * 0.55;
  const headY  = -r * 0.45;

  // PERNAS — curtas e gordinhas
  const legY      = r * 0.55;
  const legSpread = r * 0.16;
  const legW      = r * 0.20;
  const legH      = r * 0.32;
  const legLift   = walkPhase * (moving ? r*0.10 : r*0.025);

  const pantsColor = outfit && outfit.style === 'kimono' ? '#5a2a14'
                   : outfit && outfit.style === 'royal'  ? '#d4b06a'
                   : outfit && outfit.style === 'space'  ? '#3a3a5a'
                   : outfit && outfit.style === 'suit'   ? '#3a3a52'
                   : outfit && outfit.style === 'cape'   ? '#2a1a4a'
                   : outfit ? outfit.primary
                   : '#5a78cc';
  const drawLeg = (sx, lift) => {
    ctx.fillStyle = pantsColor;
    ctx.lineWidth = STROKE_W * 0.85; ctx.strokeStyle = STROKE; ctx.lineJoin = 'round';
    ctx.beginPath();
    rrect(ctx, sx - legW/2, legY - lift, legW, legH, legW*0.42);
    ctx.fill(); ctx.stroke();
    // Sapato — pequeno e arredondado
    ctx.fillStyle = '#3a1a4a';
    ctx.beginPath();
    ctx.ellipse(sx, legY + legH - r*0.04 - lift, legW*0.62, r*0.07, 0, 0, Math.PI*2);
    ctx.fill(); ctx.stroke();
  };
  drawLeg(-legSpread,  Math.max(0, legLift));
  drawLeg( legSpread,  Math.max(0, -legLift));

  // BRAÇOS — pequeninos, dos lados, com mãozinha redonda
  const armSwing = walkPhase * (moving ? r*0.14 : 0);
  const armY = r * 0.18;
  const armX = r * 0.42;
  const armW = r * 0.16, armH = r * 0.28;
  const handR = r * 0.10;
  const sleeveColor = outfit && outfit.style === 'royal' ? '#ffd700'
                    : outfit && outfit.style === 'kimono' ? outfit.accent
                    : outfit ? outfit.primary
                    : '#7faaff';
  const drawArm = (sx, swing) => {
    ctx.fillStyle = sleeveColor;
    ctx.lineWidth = STROKE_W * 0.8; ctx.strokeStyle = STROKE; ctx.lineJoin = 'round';
    ctx.beginPath();
    rrect(ctx, sx - armW/2, armY + swing, armW, armH, armW*0.45);
    ctx.fill(); ctx.stroke();
    // Mãozinha
    ctx.fillStyle = skinPrimary;
    ctx.beginPath();
    ctx.arc(sx, armY + swing + armH + handR*0.2, handR, 0, Math.PI*2);
    ctx.fill(); ctx.stroke();
  };
  drawArm(-armX,  armSwing);
  drawArm( armX, -armSwing);

  // TORSO — pequeno e gordinho (chibi)
  const torsoX = -r * 0.36;
  const torsoY =  r * 0.10;
  const torsoW =  r * 0.72;
  const torsoH =  r * 0.48;
  ctx.fillStyle = outfitColor;
  ctx.lineWidth = STROKE_W; ctx.strokeStyle = STROKE; ctx.lineJoin = 'round';
  ctx.beginPath();
  rrect(ctx, torsoX, torsoY, torsoW, torsoH, r*0.20);
  ctx.fill(); ctx.stroke();

  // Detalhes do outfit (re-escalados para o torso menor)
  if (outfit) {
    if (outfit.style === 'tshirt') {
      ctx.fillStyle = outfitAcc;
      ctx.beginPath(); ctx.arc(0, torsoY + torsoH*0.45, r*0.08, 0, Math.PI*2); ctx.fill();
    } else if (outfit.style === 'kimono') {
      ctx.fillStyle = outfit.accent;
      ctx.beginPath();
      ctx.moveTo(torsoX, torsoY);
      ctx.lineTo(torsoX + torsoW, torsoY);
      ctx.lineTo(torsoX + torsoW*0.5, torsoY + torsoH*0.55);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd700';
      ctx.fillRect(torsoX, torsoY + torsoH*0.72, torsoW, r*0.08);
    } else if (outfit.style === 'cape') {
      ctx.save();
      ctx.fillStyle = outfit.accent; ctx.globalAlpha = 0.45;
      ctx.beginPath();
      ctx.moveTo(torsoX - r*0.18, torsoY - r*0.02);
      ctx.lineTo(torsoX + torsoW + r*0.18, torsoY - r*0.02);
      ctx.lineTo(torsoX + torsoW + r*0.32, torsoY + torsoH + r*0.18);
      ctx.lineTo(torsoX - r*0.32,           torsoY + torsoH + r*0.18);
      ctx.closePath(); ctx.fill();
      ctx.restore();
      ctx.fillStyle = outfit.accent;
      ctx.font = `bold ${r*0.22}px Arial`;
      ctx.textAlign='center'; ctx.textBaseline='middle';
      ctx.fillText('★', 0, torsoY + torsoH*0.5);
    } else if (outfit.style === 'suit') {
      ctx.fillStyle = outfit.accent;
      ctx.beginPath();
      ctx.moveTo(0, torsoY + r*0.04);
      ctx.lineTo(-r*0.05, torsoY + r*0.12);
      ctx.lineTo(-r*0.08, torsoY + torsoH*0.7);
      ctx.lineTo( r*0.08, torsoY + torsoH*0.7);
      ctx.lineTo( r*0.05, torsoY + r*0.12);
      ctx.closePath(); ctx.fill();
    } else if (outfit.style === 'striped') {
      ctx.fillStyle = outfit.accent;
      for (let i=1; i<=2; i++) {
        ctx.fillRect(torsoX, torsoY + i*torsoH/3 - r*0.02, torsoW, r*0.035);
      }
    } else if (outfit.style === 'space') {
      ctx.fillStyle = outfit.accent;
      [[-r*0.16, torsoY+r*0.10], [r*0.20, torsoY+r*0.22], [-r*0.20, torsoY+r*0.36]]
        .forEach(([x,y]) => { ctx.beginPath(); ctx.arc(x, y, r*0.035, 0, Math.PI*2); ctx.fill(); });
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.fillRect(-r*0.015, torsoY + r*0.04, r*0.03, torsoH - r*0.08);
    } else if (outfit.style === 'royal') {
      ctx.strokeStyle = outfit.accent; ctx.lineWidth = 2;
      ctx.beginPath();
      rrect(ctx, torsoX + r*0.04, torsoY + r*0.04, torsoW - r*0.08, torsoH - r*0.08, r*0.14);
      ctx.stroke();
      ctx.fillStyle = outfit.accent;
      ctx.beginPath(); ctx.arc(0, torsoY + torsoH*0.5, r*0.10, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = '#ffaa00';
      ctx.beginPath(); ctx.arc(0, torsoY + torsoH*0.5, r*0.06, 0, Math.PI*2); ctx.fill();
    }
  }

  // CABEÇA — gigante e fofa (chibi)
  ctx.fillStyle = skinPrimary;
  ctx.lineWidth = STROKE_W; ctx.strokeStyle = STROKE;
  ctx.beginPath(); ctx.arc(0, headY, headR, 0, Math.PI*2);
  ctx.fill(); ctx.stroke();

  // Bochechas rosadas — toque kawaii universal de "fofo"
  ctx.save();
  ctx.fillStyle = BLUSH;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.ellipse(-headR*0.55, headY + headR*0.25, headR*0.20, headR*0.13, 0, 0, Math.PI*2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse( headR*0.55, headY + headR*0.25, headR*0.20, headR*0.13, 0, 0, Math.PI*2);
  ctx.fill();
  ctx.restore();

  // CABELO no topo da cabeça
  if (hair && hair.style !== 'bald') {
    drawHair(ctx, hair, 0, headY, headR, ts, STROKE, STROKE_W);
  }

  // CARA — centrada em (0, headY)
  ctx.save();
  ctx.translate(0, headY);
  drawFace(ctx, face, headR, ts);
  ctx.restore();

  // ACESSÓRIO no topo da cabeça
  if (acc.id > 0) {
    drawAccessoryHumanoid(ctx, acc, 0, headY, headR, ts);
  }

  ctx.restore();
}

// ── HAIR — desenha vários estilos de cabelo no topo da cabeça ──
function drawHair(ctx, hair, cx, headY, headR, ts, STROKE, STROKE_W) {
  if (!hair || hair.style === 'bald') return;
  let color = hair.color;
  if (color === 'rainbow') {
    const rg = ctx.createLinearGradient(-headR, headY-headR, headR, headY);
    rg.addColorStop(0,'#ff5577'); rg.addColorStop(0.33,'#ffcc44');
    rg.addColorStop(0.66,'#44ee88'); rg.addColorStop(1,'#5577ff');
    color = rg;
  }
  ctx.save();
  ctx.fillStyle = color;
  ctx.lineWidth = STROKE_W * 0.85; ctx.strokeStyle = STROKE; ctx.lineJoin = 'round';

  if (hair.style === 'short') {
    // Cabelo curto cobrindo topo e laterais da cabeça
    ctx.beginPath();
    ctx.arc(cx, headY, headR*1.05, Math.PI*1.05, Math.PI*1.95);
    ctx.lineTo(cx + headR*0.95, headY - headR*0.05);
    ctx.lineTo(cx + headR*0.5,  headY - headR*0.35);
    ctx.lineTo(cx - headR*0.5,  headY - headR*0.35);
    ctx.lineTo(cx - headR*0.95, headY - headR*0.05);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
  }
  else if (hair.style === 'long') {
    // Cabelo comprido — desce pelos lados até ao ombro
    ctx.beginPath();
    ctx.arc(cx, headY, headR*1.1, Math.PI*1.0, Math.PI*2.0);
    ctx.lineTo(cx + headR*1.1, headY + headR*1.6);
    ctx.lineTo(cx + headR*0.9, headY + headR*1.7);
    ctx.lineTo(cx + headR*0.35, headY + headR*0.8);
    ctx.lineTo(cx - headR*0.35, headY + headR*0.8);
    ctx.lineTo(cx - headR*0.9, headY + headR*1.7);
    ctx.lineTo(cx - headR*1.1, headY + headR*1.6);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
  }
  else if (hair.style === 'mohawk') {
    // Crista estreita no topo
    ctx.beginPath();
    ctx.moveTo(cx - headR*0.15, headY - headR*0.4);
    ctx.lineTo(cx - headR*0.25, headY - headR*1.15);
    ctx.lineTo(cx,             headY - headR*1.3);
    ctx.lineTo(cx + headR*0.25, headY - headR*1.15);
    ctx.lineTo(cx + headR*0.15, headY - headR*0.4);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    // Lados rapados (linha fina)
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(cx, headY, headR*0.95, Math.PI*1.1, Math.PI*1.9);
    ctx.lineTo(cx + headR*0.85, headY - headR*0.15);
    ctx.lineTo(cx - headR*0.85, headY - headR*0.15);
    ctx.closePath();
    ctx.globalAlpha = 0.5; ctx.fill(); ctx.globalAlpha = 1;
  }
  else if (hair.style === 'curly') {
    // Cachos — vários círculos no topo
    const cs = headR * 0.28;
    const positions = [
      [-headR*0.7, headY-headR*0.45], [-headR*0.35, headY-headR*0.7],
      [0, headY-headR*0.85],          [ headR*0.35, headY-headR*0.7],
      [ headR*0.7, headY-headR*0.45], [-headR*0.55, headY-headR*0.15],
      [ headR*0.55, headY-headR*0.15]
    ];
    positions.forEach(([px,py]) => {
      ctx.beginPath(); ctx.arc(px, py, cs, 0, Math.PI*2); ctx.fill(); ctx.stroke();
    });
  }
  else if (hair.style === 'braid') {
    // Trança lateral
    ctx.beginPath();
    ctx.arc(cx, headY, headR*1.05, Math.PI*1.05, Math.PI*1.95);
    ctx.lineTo(cx + headR*0.95, headY);
    ctx.lineTo(cx - headR*0.95, headY);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    // Trança a sair pelo lado
    ctx.beginPath();
    ctx.moveTo(cx + headR*0.85, headY + headR*0.1);
    for (let i=0;i<4;i++) {
      const s = i % 2 === 0 ? 1 : -1;
      const yy = headY + headR*0.1 + (i+1)*headR*0.35;
      ctx.quadraticCurveTo(cx + headR*0.85 + s*headR*0.2, yy - headR*0.18, cx + headR*0.85, yy);
    }
    ctx.lineTo(cx + headR*0.7, headY + headR*1.5);
    ctx.quadraticCurveTo(cx + headR*0.85, headY + headR*1.7, cx + headR*1.0, headY + headR*1.45);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
  }
  else if (hair.style === 'spiky') {
    // Espetos — 5 pontas no topo
    ctx.beginPath();
    ctx.moveTo(cx - headR*0.95, headY - headR*0.05);
    for (let i=0; i<6; i++) {
      const t = i/5;
      const px = cx + (-1 + t*2) * headR * 0.95;
      const py = headY - headR*0.05;
      const peakX = px + (Math.random()-0.5)*0; // determinístico, sem random
      const peakY = headY - headR*1.0 - (i%2)*headR*0.2;
      ctx.lineTo(px, py);
      if (i < 5) ctx.lineTo(px + headR*0.19, peakY);
    }
    ctx.lineTo(cx + headR*0.95, headY - headR*0.05);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

// ── ACESSÓRIO HUMANOIDE — chapéus, coroas, óculos por cima do cabelo ──
function drawAccessoryHumanoid(ctx, acc, cx, headY, headR, ts) {
  if (acc.kind === 'wings') return; // asas removidas (não fazem sentido em humanoid)

  if (acc.kind === 'helmet') {
    ctx.save();
    ctx.fillStyle = '#888'; ctx.strokeStyle = '#1a0a14'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, headY - headR*0.05, headR*1.05, Math.PI, Math.PI*2);
    ctx.lineTo(cx + headR*1.05, headY - headR*0.05);
    ctx.lineTo(cx - headR*1.05, headY - headR*0.05);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // visor azul
    ctx.fillStyle = 'rgba(80,180,255,0.65)';
    ctx.fillRect(cx - headR*0.65, headY - headR*0.2, headR*1.3, headR*0.18);
    ctx.restore();
    return;
  }
  if (acc.kind === 'antenna') {
    ctx.save();
    ctx.strokeStyle = '#cccccc'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, headY - headR);
    ctx.lineTo(cx, headY - headR*1.6);
    ctx.stroke();
    const wob = Math.sin(ts*0.005)*1.5;
    ctx.fillStyle = '#ff66cc'; ctx.shadowColor = '#ff66cc'; ctx.shadowBlur = 6;
    ctx.beginPath(); ctx.arc(cx + wob, headY - headR*1.7, headR*0.16, 0, Math.PI*2);
    ctx.fill(); ctx.shadowBlur = 0;
    ctx.restore();
    return;
  }
  if (acc.isHalo) {
    ctx.save();
    ctx.translate(cx, headY - headR*1.05);
    ctx.strokeStyle = '#ffd700'; ctx.lineWidth = 3;
    ctx.shadowColor = '#ffd700'; ctx.shadowBlur = 8;
    ctx.beginPath(); ctx.ellipse(0, 0, headR*0.7, headR*0.18, 0, 0, Math.PI*2); ctx.stroke();
    ctx.restore();
    return;
  }
  if (acc.emoji) {
    ctx.save();
    const size = headR * 1.5;
    ctx.font = `${size}px Arial`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(acc.emoji, cx, headY - headR*0.95);
    ctx.restore();
  }
}

// ── FACE — desenha cara no centro (0,0) com raio dado ──
function drawFace(ctx, face, r, ts) {
  ctx.save();
  // Pestanejo periódico
  const blinking = (ts % 5500) < 130;

  // Olhos kawaii: brancos grandes + pupila grande + 2 reflexos brancos
  const drawNormalEyes = () => {
    if (blinking) {
      // Pálpebras curvas (em vez de retângulos planos)
      ctx.strokeStyle = '#3a1a4a'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(-r*0.30, -r*0.05, r*0.18, Math.PI*0.15, Math.PI*0.85); ctx.stroke();
      ctx.beginPath(); ctx.arc( r*0.30, -r*0.05, r*0.18, Math.PI*0.15, Math.PI*0.85); ctx.stroke();
      return;
    }
    // Branco do olho — maior
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.ellipse(-r*0.30, -r*0.08, r*0.22, r*0.26, 0, 0, Math.PI*2);
    ctx.ellipse( r*0.30, -r*0.08, r*0.22, r*0.26, 0, 0, Math.PI*2);
    ctx.fill();
    ctx.lineWidth = 1.8; ctx.strokeStyle = '#3a1a4a'; ctx.stroke();
    // Pupila preta — grande, deslocada ligeiramente para baixo (lookalike anime)
    ctx.fillStyle = '#1a0a2a';
    ctx.beginPath();
    ctx.ellipse(-r*0.30, -r*0.04, r*0.13, r*0.18, 0, 0, Math.PI*2);
    ctx.ellipse( r*0.30, -r*0.04, r*0.13, r*0.18, 0, 0, Math.PI*2);
    ctx.fill();
    // Reflexo principal (branco brilhante, canto superior)
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(-r*0.34, -r*0.13, r*0.06, 0, Math.PI*2);
    ctx.arc( r*0.26, -r*0.13, r*0.06, 0, Math.PI*2);
    ctx.fill();
    // Reflexo secundário (pequeno, canto inferior)
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath();
    ctx.arc(-r*0.25, r*0.04, r*0.025, 0, Math.PI*2);
    ctx.arc( r*0.35, r*0.04, r*0.025, 0, Math.PI*2);
    ctx.fill();
  };

  if (face.name === 'Óculos') {
    drawNormalEyes();
    ctx.fillStyle = '#1a0a14';
    ctx.lineWidth = 2; ctx.strokeStyle = '#1a0a14';
    ctx.beginPath(); ctx.arc(-r*0.30, -r*0.10, r*0.22, 0, Math.PI*2); ctx.stroke();
    ctx.beginPath(); ctx.arc( r*0.30, -r*0.10, r*0.22, 0, Math.PI*2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-r*0.08, -r*0.10); ctx.lineTo(r*0.08, -r*0.10); ctx.stroke();
  } else if (face.name === 'Cool') {
    ctx.fillStyle = '#222';
    ctx.fillRect(-r*0.55, -r*0.20, r*0.42, r*0.22);
    ctx.fillRect( r*0.13, -r*0.20, r*0.42, r*0.22);
    ctx.fillRect(-r*0.13, -r*0.13, r*0.26, r*0.06);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillRect(-r*0.48, -r*0.16, r*0.12, r*0.06);
    ctx.fillRect( r*0.20, -r*0.16, r*0.12, r*0.06);
  } else if (face.name === 'Pirata') {
    if (!blinking) {
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(r*0.30, -r*0.10, r*0.16, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = '#000';
      ctx.beginPath(); ctx.arc(r*0.30, -r*0.10, r*0.07, 0, Math.PI*2); ctx.fill();
    }
    ctx.fillStyle = '#1a0a14';
    ctx.beginPath(); ctx.arc(-r*0.30, -r*0.10, r*0.22, 0, Math.PI*2); ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = '#1a0a14';
    ctx.beginPath(); ctx.moveTo(-r*0.7, -r*0.30); ctx.lineTo(-r*0.05, -r*0.05); ctx.stroke();
  } else if (face.name === 'Apaixonado') {
    ctx.fillStyle = '#ff3355';
    [-r*0.30, r*0.30].forEach(x => {
      ctx.beginPath();
      ctx.moveTo(x, r*0.05);
      ctx.bezierCurveTo(x + r*0.18, -r*0.20, x + r*0.05, -r*0.30, x, -r*0.15);
      ctx.bezierCurveTo(x - r*0.05, -r*0.30, x - r*0.18, -r*0.20, x, r*0.05);
      ctx.fill();
    });
  } else if (face.name === 'Surpreso') {
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(-r*0.30, -r*0.10, r*0.20, 0, Math.PI*2);
    ctx.arc( r*0.30, -r*0.10, r*0.20, 0, Math.PI*2); ctx.fill();
    ctx.lineWidth = 1.5; ctx.strokeStyle = '#1a0a14'; ctx.stroke();
    ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.arc(-r*0.30, -r*0.10, r*0.08, 0, Math.PI*2);
    ctx.arc( r*0.30, -r*0.10, r*0.08, 0, Math.PI*2); ctx.fill();
  } else if (face.name === 'Choroso') {
    drawNormalEyes();
    ctx.fillStyle = '#88ccff';
    ctx.beginPath();
    ctx.moveTo(-r*0.30, r*0.05);
    ctx.lineTo(-r*0.32, r*0.25); ctx.lineTo(-r*0.24, r*0.25);
    ctx.closePath(); ctx.fill();
  } else if (face.name === 'Sono') {
    ctx.lineWidth = 2.2; ctx.strokeStyle = '#1a0a14'; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-r*0.45, -r*0.10); ctx.lineTo(-r*0.18, -r*0.10); ctx.stroke();
    ctx.beginPath(); ctx.moveTo( r*0.18, -r*0.10); ctx.lineTo( r*0.45, -r*0.10); ctx.stroke();
  } else if (face.name === 'Zangado') {
    drawNormalEyes();
    ctx.lineWidth = 2.5; ctx.strokeStyle = '#1a0a14'; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-r*0.5, -r*0.32); ctx.lineTo(-r*0.12, -r*0.18); ctx.stroke();
    ctx.beginPath(); ctx.moveTo( r*0.5, -r*0.32); ctx.lineTo( r*0.12, -r*0.18); ctx.stroke();
  } else if (face.name === 'Travesso') {
    if (!blinking) {
      ctx.fillStyle = '#000';
      ctx.beginPath(); ctx.arc(-r*0.30, -r*0.10, r*0.07, 0, Math.PI*2); ctx.fill();
      ctx.lineWidth = 2.2; ctx.strokeStyle = '#1a0a14';
      ctx.beginPath(); ctx.moveTo(r*0.18, -r*0.10); ctx.lineTo(r*0.42, -r*0.10); ctx.stroke();
    }
  } else {
    drawNormalEyes();
  }

  // Bocas (sempre desenhadas) — outline roxo escuro suave em vez de preto
  ctx.lineWidth = 2.2; ctx.strokeStyle = '#3a1a4a'; ctx.lineCap = 'round';
  if (face.name === 'Sorriso') {
    // Sorriso doce — pequeno arco com cantinhos levantados
    ctx.beginPath();
    ctx.arc(0, r*0.22, r*0.16, 0.15, Math.PI - 0.15);
    ctx.stroke();
  } else if (face.name === 'Sério' || face.name === 'Pirata' || face.name === 'Cool') {
    ctx.beginPath(); ctx.moveTo(-r*0.18, r*0.28); ctx.lineTo(r*0.18, r*0.28); ctx.stroke();
  } else if (face.name === 'Sono') {
    ctx.beginPath(); ctx.arc(0, r*0.30, r*0.10, 0, Math.PI*2); ctx.stroke();
  } else if (face.name === 'Apaixonado') {
    ctx.beginPath(); ctx.arc(0, r*0.18, r*0.18, 0, Math.PI); ctx.stroke();
  } else if (face.name === 'Surpreso') {
    ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.arc(0, r*0.32, r*0.13, 0, Math.PI*2); ctx.fill();
  } else if (face.name === 'Choroso') {
    ctx.beginPath(); ctx.arc(0, r*0.40, r*0.16, Math.PI, 0); ctx.stroke();
  } else if (face.name === 'Travesso') {
    ctx.beginPath(); ctx.arc(0, r*0.18, r*0.22, 0, Math.PI); ctx.stroke();
    ctx.fillStyle = '#ff4477';
    ctx.beginPath(); ctx.ellipse(r*0.05, r*0.32, r*0.10, r*0.07, 0, 0, Math.PI*2); ctx.fill();
  } else if (face.name === 'Bigode') {
    ctx.beginPath(); ctx.arc(0, r*0.30, r*0.15, 0, Math.PI); ctx.stroke();
    ctx.fillStyle = '#332211';
    ctx.beginPath();
    ctx.moveTo(-r*0.32, r*0.16);
    ctx.bezierCurveTo(-r*0.18, r*0.05, r*0.18, r*0.05, r*0.32, r*0.16);
    ctx.bezierCurveTo(r*0.18, r*0.22, -r*0.18, r*0.22, -r*0.32, r*0.16);
    ctx.closePath(); ctx.fill();
  } else if (face.name === 'Zangado') {
    ctx.beginPath(); ctx.arc(0, r*0.42, r*0.18, Math.PI, 0); ctx.stroke();
  }

  ctx.restore();
}

// ── DEAD CODE: a função antiga continua abaixo, agora ignorada ──
function _drawYutaOld_unused(ctx, cx, cy, r, ts, hasShield) {
  let skin  = CATALOG.skin.find(s=>s.id === Save.equipped.skin) || CATALOG.skin[0];
  const shape = CATALOG.shape[Save.equipped.shape] || CATALOG.shape[0];
  const face  = CATALOG.face[Save.equipped.face]   || CATALOG.face[0];
  const acc   = CATALOG.acc[Save.equipped.acc]     || CATALOG.acc[0];

  const moving = (typeof anim !== 'undefined' && anim.active);
  const hasLimbs = !!shape.hasLimbs;

  // ── Bounce / floating ──
  // Blobs com pernas: walk cycle marcado.
  // Formas auto-suficientes: hover flutuante (movimento orgânico subtil).
  let bouncePhase, bounce, sx, sy;
  if (hasLimbs) {
    bouncePhase = moving ? Math.sin(ts*0.018) : Math.sin(ts*0.004);
    bounce = moving ? bouncePhase*5 : bouncePhase*3;
    sx = 1 - bouncePhase * (moving ? 0.06 : 0.02);
    sy = 1 + bouncePhase * (moving ? 0.06 : 0.02);
  } else {
    // Floating: oscila vertical + ligeira rotação tipo "balão"
    bouncePhase = Math.sin(ts*0.003);
    bounce = bouncePhase * (moving ? 4 : 2.5);
    sx = sy = 1; // sem squash em formas auto-suficientes
  }
  const baseY = (shape.baseY || 0.95);

  // ── Sombra elíptica no chão (encolhe com altura) ──
  const shadowScale = 1 - Math.max(0, bounce/12);
  ctx.save();
  ctx.translate(cx, cy + r * baseY + 4);
  ctx.scale(shadowScale, 1);
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  const shadowW = r * (hasLimbs ? 0.72 : 0.6);
  ctx.beginPath(); ctx.ellipse(0, 0, shadowW, r*0.16, 0, 0, Math.PI*2); ctx.fill();
  ctx.restore();

  // ── RIG ESQUELÉTICO (apenas se hasLimbs) ──
  if (hasLimbs) {
    const walkPhase = moving ? Math.sin(ts*0.022) : Math.sin(ts*0.005)*0.3;
    const legY = cy + r * baseY * 0.88;
    const legSpread = r * 0.32;
    const legLift = walkPhase * (moving ? r*0.18 : r*0.04);

    // Pernas (atrás do corpo)
    ctx.save();
    ctx.fillStyle = '#1a0a2a'; ctx.lineWidth = 2; ctx.strokeStyle = '#000';
    ctx.beginPath();
    ctx.ellipse(cx - legSpread, legY - Math.max(0, legLift), r*0.16, r*0.22, 0, 0, Math.PI*2);
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx + legSpread, legY - Math.max(0, -legLift), r*0.16, r*0.22, 0, 0, Math.PI*2);
    ctx.fill(); ctx.stroke();
    ctx.restore();

    // Braços/apêndices laterais
    const armY = cy + r * 0.05;
    const armX = r * (shape.bodyW || 1) * 0.85;
    const armSwing = walkPhase * (moving ? r*0.15 : 0);
    ctx.save();
    ctx.fillStyle = '#1a0a2a'; ctx.lineWidth = 2; ctx.strokeStyle = '#000';
    ctx.beginPath();
    ctx.ellipse(cx - armX, armY + armSwing, r*0.12, r*0.18, -0.2, 0, Math.PI*2);
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx + armX, armY - armSwing, r*0.12, r*0.18, 0.2, 0, Math.PI*2);
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  ctx.save(); ctx.translate(cx, cy+bounce);
  if (moving && (anim.tx !== anim.sx || anim.ty !== anim.sy)) {
    // Inclinação na direção do movimento — sensação de andar/correr para.
    const mx = anim.tx - anim.sx, my = anim.ty - anim.sy;
    if (mx !== 0) ctx.rotate((mx > 0 ? 1 : -1) * 0.08);
    else if (my !== 0) ctx.translate(0, my > 0 ? 1 : -1);
  } else if (!hasLimbs) {
    // Formas auto-suficientes ganham pequena rotação "viva" idle (±4.5°).
    ctx.rotate(Math.sin(ts*0.0025) * 0.08);
  }
  ctx.scale(sx, sy);

  if (hasShield) {
    ctx.beginPath(); ctx.arc(0,0,r*1.4,0,Math.PI*2);
    ctx.fillStyle = 'rgba(126,255,178,0.4)'; ctx.fill();
    ctx.lineWidth=2; ctx.strokeStyle='rgba(126,255,178,0.85)'; ctx.stroke();
  }

  // Asas devem aparecer ATRÁS do corpo
  if (acc.kind === 'wings') {
    ctx.shadowColor = 'transparent';
    drawAccessoryProcedural(ctx, 'wings', r, getShapeTopY(shape, r), ts);
  }

  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;

  // Corpo
  if (skin.isRainbow) {
    const g = ctx.createLinearGradient(-r,-r,r,r);
    g.addColorStop(0,"red"); g.addColorStop(0.3,"yellow"); g.addColorStop(0.6,"green"); g.addColorStop(1,"blue");
    ctx.fillStyle = g;
  } else {
    const bodyG = ctx.createRadialGradient(-r*0.3,-r*0.3,0,0,0,r);
    bodyG.addColorStop(0, skin.c1); bodyG.addColorStop(1, skin.c2);
    ctx.fillStyle = bodyG;
  }
  drawShapePath(ctx, shape.type, r);
  ctx.fill();
  // Outline preto chunky — silhueta sólida estilo vector cartoon
  ctx.lineWidth = Math.max(2, r * 0.08);
  ctx.strokeStyle = '#1a0a14';
  ctx.lineJoin = 'round';
  ctx.stroke();

  ctx.shadowColor = 'transparent';
  ctx.fillStyle='white';

  // ── Translação de face baseada em shape.eyeY ──
  // Cada forma define o "centro de face" — para que olhos e boca
  // não caiam fora da silhueta (estrela, coração, triângulo).
  const eyeShiftY = ((shape.eyeY != null ? shape.eyeY : -0.10) - (-0.10)) * r;
  ctx.save();
  if (eyeShiftY !== 0) ctx.translate(0, eyeShiftY);

  // ── CARINHAS ──
  // Olhos / acessórios faciais
  if (face.name === 'Óculos') {
    ctx.fillStyle='black';
    ctx.fillRect(-r*0.6,-r*0.3, r*0.5, r*0.4); ctx.fillRect(r*0.1,-r*0.3, r*0.5, r*0.4);
    ctx.fillRect(-r*0.1,-r*0.2, r*0.2, r*0.1);
  } else if (face.name === 'Cool') {
    // óculos de sol
    ctx.fillStyle='#222';
    ctx.fillRect(-r*0.65,-r*0.25, r*0.55, r*0.3);
    ctx.fillRect(r*0.10,-r*0.25, r*0.55, r*0.3);
    ctx.fillRect(-r*0.10,-r*0.18, r*0.2, r*0.06);
    ctx.fillStyle='rgba(255,255,255,0.4)';
    ctx.fillRect(-r*0.55,-r*0.20, r*0.15, r*0.08);
    ctx.fillRect( r*0.20,-r*0.20, r*0.15, r*0.08);
  } else if (face.name === 'Pirata') {
    ctx.fillStyle='black';
    ctx.beginPath(); ctx.arc(-r*0.3,-r*0.1, r*0.18, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-r,-r*0.3); ctx.lineTo(0,0); ctx.lineWidth=2; ctx.strokeStyle='black'; ctx.stroke();
    ctx.fillStyle='white'; ctx.beginPath(); ctx.arc(r*0.3,-r*0.1, r*0.15, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle='black'; ctx.beginPath(); ctx.arc(r*0.3,-r*0.1, r*0.06, 0, Math.PI*2); ctx.fill();
  } else if (face.name === 'Apaixonado') {
    // olhos de coração
    ctx.fillStyle = '#ff3355';
    [-r*0.3, r*0.3].forEach(x => {
      ctx.beginPath();
      ctx.moveTo(x, -r*0.05);
      ctx.bezierCurveTo(x-r*0.18,-r*0.28, x-r*0.22,-r*0.05, x, r*0.05);
      ctx.bezierCurveTo(x+r*0.22,-r*0.05, x+r*0.18,-r*0.28, x, -r*0.05);
      ctx.fill();
    });
  } else if (face.name === 'Surpreso') {
    // olhos arregalados grandes brancos
    ctx.fillStyle='white';
    ctx.beginPath(); ctx.arc(-r*0.3,-r*0.1, r*0.20, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc( r*0.3,-r*0.1, r*0.20, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle='black';
    ctx.beginPath(); ctx.arc(-r*0.3,-r*0.1, r*0.07, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc( r*0.3,-r*0.1, r*0.07, 0, Math.PI*2); ctx.fill();
  } else if (face.name === 'Choroso') {
    // olhinhos baixos com lágrima
    ctx.fillStyle='white';
    ctx.beginPath(); ctx.arc(-r*0.3,-r*0.05, r*0.14, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc( r*0.3,-r*0.05, r*0.14, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle='black';
    ctx.beginPath(); ctx.arc(-r*0.3,-r*0.05, r*0.05, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc( r*0.3,-r*0.05, r*0.05, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle='#88ccff';
    ctx.beginPath(); ctx.moveTo(-r*0.4, r*0.0); ctx.lineTo(-r*0.42, r*0.18); ctx.lineTo(-r*0.34, r*0.18); ctx.closePath(); ctx.fill();
  } else {
    // olhos padrão
    ctx.fillStyle='white';
    ctx.beginPath(); ctx.arc(-r*0.3,-r*0.1, r*0.15, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc( r*0.3,-r*0.1, r*0.15, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle='black';
    if (face.name === 'Zangado') {
      ctx.beginPath(); ctx.arc(-r*0.3,-r*0.1, r*0.06, 0, Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.arc( r*0.3,-r*0.1, r*0.06, 0, Math.PI*2); ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle='black';
      ctx.beginPath(); ctx.moveTo(-r*0.5,-r*0.3); ctx.lineTo(-r*0.1,-r*0.15); ctx.stroke();
      ctx.beginPath(); ctx.moveTo( r*0.5,-r*0.3); ctx.lineTo( r*0.1,-r*0.15); ctx.stroke();
    } else if (face.name === 'Sono') {
      ctx.lineWidth = 2; ctx.strokeStyle='black';
      ctx.beginPath(); ctx.moveTo(-r*0.4,-r*0.1); ctx.lineTo(-r*0.2,-r*0.1); ctx.stroke();
      ctx.beginPath(); ctx.moveTo( r*0.2,-r*0.1); ctx.lineTo( r*0.4,-r*0.1); ctx.stroke();
    } else if (face.name === 'Travesso') {
      // olho que pisca
      ctx.beginPath(); ctx.arc(-r*0.3,-r*0.1, r*0.06, 0, Math.PI*2); ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle='black';
      ctx.beginPath(); ctx.moveTo(r*0.18,-r*0.1); ctx.lineTo(r*0.42,-r*0.1); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.arc(-r*0.3,-r*0.1, r*0.06, 0, Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.arc( r*0.3,-r*0.1, r*0.06, 0, Math.PI*2); ctx.fill();
    }
  }

  // Bocas
  ctx.lineWidth = 2; ctx.strokeStyle = 'black'; ctx.fillStyle = 'black';
  if (face.name === 'Sorriso') {
    ctx.beginPath(); ctx.arc(0, r*0.2, r*0.2, 0, Math.PI); ctx.stroke();
  } else if (face.name === 'Sério' || face.name === 'Pirata') {
    ctx.beginPath(); ctx.moveTo(-r*0.2, r*0.3); ctx.lineTo(r*0.2, r*0.3); ctx.stroke();
  } else if (face.name === 'Sono') {
    ctx.beginPath(); ctx.arc(0, r*0.3, r*0.1, 0, Math.PI*2); ctx.stroke();
  } else if (face.name === 'Apaixonado') {
    ctx.beginPath(); ctx.arc(0, r*0.2, r*0.18, 0, Math.PI); ctx.stroke();
  } else if (face.name === 'Surpreso') {
    ctx.beginPath(); ctx.arc(0, r*0.28, r*0.13, 0, Math.PI*2); ctx.fillStyle = '#000'; ctx.fill();
  } else if (face.name === 'Choroso') {
    ctx.beginPath(); ctx.arc(0, r*0.35, r*0.16, Math.PI, 0); ctx.stroke();
  } else if (face.name === 'Travesso') {
    // sorriso largo + língua
    ctx.beginPath(); ctx.arc(0, r*0.18, r*0.22, 0, Math.PI); ctx.stroke();
    ctx.fillStyle = '#ff4477';
    ctx.beginPath(); ctx.ellipse(r*0.05, r*0.32, r*0.1, r*0.07, 0, 0, Math.PI*2); ctx.fill();
  } else if (face.name === 'Bigode') {
    // sorriso simples + bigode farto
    ctx.beginPath(); ctx.arc(0, r*0.32, r*0.15, 0, Math.PI); ctx.stroke();
    ctx.fillStyle = '#332211';
    ctx.beginPath();
    ctx.moveTo(-r*0.35, r*0.18);
    ctx.bezierCurveTo(-r*0.2, r*0.05, r*0.2, r*0.05, r*0.35, r*0.18);
    ctx.bezierCurveTo(r*0.2, r*0.25, -r*0.2, r*0.25, -r*0.35, r*0.18);
    ctx.closePath(); ctx.fill();
  }

  // ── Pestanejo periódico (dentro da translação de face para alinhar) ──
  const blinkCycle = ts % 5500;
  if (blinkCycle < 130) {
    ctx.fillStyle = '#1a0a14';
    ctx.fillRect(-r*0.48, -r*0.12, r*0.34, r*0.05);
    ctx.fillRect( r*0.14, -r*0.12, r*0.34, r*0.05);
  }

  // Fecha o translate de face antes do acessório (que usa coordenadas top do shape)
  ctx.restore();

  // ── ACESSÓRIO NO TOPO (alinhado com a forma) ──
  if (acc.id > 0 && acc.kind !== 'wings') {
    const topY = getShapeTopY(shape, r);
    if (acc.kind === 'antenna' || acc.kind === 'helmet') {
      drawAccessoryProcedural(ctx, acc.kind, r, topY, ts);
    } else if (acc.emoji) {
      // Emoji adaptado: tamanho menor + offset para que assente sobre o topo do shape
      const size = r * (acc.isHalo ? 1.6 : 1.15);
      ctx.font = `${size}px Arial`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const offY = topY - size*0.20;
      ctx.fillText(acc.emoji, 0, offY);
    }
  }

  ctx.restore();
}

function drawPet(ctx, cx, cy, r, ts) {
  const pet = CATALOG.pet[Save.equipped.pet]; const bounce = Math.cos(ts*0.006)*4;
  ctx.save(); ctx.translate(cx, cy+bounce); ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 2; 
  ctx.font = `${r*2}px Arial`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(pet.emoji, 0, 0); ctx.restore();
}

// Helper: outline preto chunky genérico para qualquer path desenhado
function outlineCurrentPath(ctx, w) {
  const prev = ctx.strokeStyle, prevW = ctx.lineWidth;
  ctx.strokeStyle = '#0a0014';
  ctx.lineWidth = w || 2.5;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.strokeStyle = prev; ctx.lineWidth = prevW;
}

function drawEnemy(ctx, cx, cy, ts, isFrozen, theme) {
  const r = TILE*0.36;
  const idle = Math.cos(ts*0.005)*3;
  const walk = Math.sin(ts*0.012);
  const fillC = isFrozen ? '#88ccff' : theme.eColor;
  const darkC = isFrozen ? '#3366aa' : '#1a0a14';

  // ── Sombra ──
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + r*0.85, r*0.65, r*0.16, 0, 0, Math.PI*2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(cx, cy + idle);

  if (theme.eType === 'alien') {
    // Alien: corpo redondo + 4 perninhas que balançam
    ctx.fillStyle = darkC;
    for (let i=0; i<4; i++) {
      const ang = i*Math.PI/2 + Math.PI/4;
      const lx = Math.cos(ang)*r*0.7;
      const ly = Math.sin(ang)*r*0.7 + walk*r*0.1*(i%2===0 ? 1 : -1);
      ctx.beginPath(); ctx.ellipse(lx, ly, r*0.12, r*0.16, ang, 0, Math.PI*2); ctx.fill();
    }
    // Corpo
    ctx.fillStyle = fillC;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI*2); ctx.fill();
    outlineCurrentPath(ctx, 2.5);
    // Antena
    ctx.strokeStyle = darkC; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(0, -r*1.3); ctx.stroke();
    ctx.fillStyle = fillC;
    ctx.beginPath(); ctx.arc(0, -r*1.4, r*0.13, 0, Math.PI*2); ctx.fill();
    outlineCurrentPath(ctx, 2);
    // Olho
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(0, -r*0.15, r*0.4, 0, Math.PI*2); ctx.fill();
    outlineCurrentPath(ctx, 2);
    ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.arc(0, -r*0.15, r*0.18, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(-r*0.05, -r*0.22, r*0.06, 0, Math.PI*2); ctx.fill();
  }
  else if (theme.eType === 'bug') {
    // Bug: corpo oval + 6 patinhas + antenas
    // Patinhas (3 de cada lado, articuladas)
    ctx.strokeStyle = darkC; ctx.lineWidth = 2.5; ctx.lineCap='round';
    for (let s=-1; s<=1; s+=2) {
      for (let j=0; j<3; j++) {
        const yy = (j-1)*r*0.32;
        const w = walk * (j%2===0 ? 1 : -1) * r*0.12;
        ctx.beginPath();
        ctx.moveTo(s*r*0.55, yy);
        ctx.lineTo(s*r*0.95+w, yy + r*0.25);
        ctx.lineTo(s*r*1.15+w, yy + r*0.5);
        ctx.stroke();
      }
    }
    // Corpo
    ctx.fillStyle = fillC;
    ctx.beginPath(); ctx.ellipse(0, 0, r*0.85, r*0.7, 0, 0, Math.PI*2); ctx.fill();
    outlineCurrentPath(ctx, 2.5);
    // Cabeça
    ctx.fillStyle = darkC;
    ctx.beginPath(); ctx.ellipse(0, -r*0.55, r*0.4, r*0.35, 0, 0, Math.PI*2); ctx.fill();
    outlineCurrentPath(ctx, 2);
    // Antenas
    ctx.strokeStyle = darkC; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-r*0.2, -r*0.8); ctx.quadraticCurveTo(-r*0.4, -r*1.1, -r*0.5+walk*r*0.1, -r*1.25); ctx.stroke();
    ctx.beginPath(); ctx.moveTo( r*0.2, -r*0.8); ctx.quadraticCurveTo( r*0.4, -r*1.1,  r*0.5-walk*r*0.1, -r*1.25); ctx.stroke();
    // Olhos
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(-r*0.18, -r*0.55, r*0.10, 0, Math.PI*2); ctx.arc(r*0.18, -r*0.55, r*0.10, 0, Math.PI*2); ctx.fill();
    outlineCurrentPath(ctx, 1.5);
    ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.arc(-r*0.18, -r*0.55, r*0.05, 0, Math.PI*2); ctx.arc(r*0.18, -r*0.55, r*0.05, 0, Math.PI*2); ctx.fill();
  }
  else if (theme.eType === 'cube') {
    // Cube: bloco de gelo facetado com olhos congelados
    ctx.fillStyle = fillC;
    ctx.beginPath(); rrect(ctx, -r, -r, r*2, r*2, r*0.18); ctx.fill();
    outlineCurrentPath(ctx, 2.5);
    // Faceta brilhante (canto superior esquerdo)
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.moveTo(-r*0.85, -r*0.85); ctx.lineTo(r*0.5, -r*0.85);
    ctx.lineTo(-r*0.85, r*0.5); ctx.closePath(); ctx.fill();
    // Olhos
    ctx.fillStyle = '#fff';
    rrect(ctx, -r*0.5, -r*0.25, r*0.35, r*0.3, r*0.05); ctx.fill(); outlineCurrentPath(ctx, 2);
    rrect(ctx,  r*0.15,-r*0.25, r*0.35, r*0.3, r*0.05); ctx.fill(); outlineCurrentPath(ctx, 2);
    ctx.fillStyle = '#001a3a';
    ctx.beginPath(); ctx.arc(-r*0.32, -r*0.1, r*0.07, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc( r*0.32, -r*0.1, r*0.07, 0, Math.PI*2); ctx.fill();
  }
  else if (theme.eType === 'scorpion') {
    // Escorpião dourado com cauda
    // Patinhas (4 de cada lado)
    ctx.strokeStyle = darkC; ctx.lineWidth = 2.5; ctx.lineCap='round';
    for (let s=-1; s<=1; s+=2) {
      for (let j=0; j<4; j++) {
        const yy = (j-1.5)*r*0.22;
        const w = walk * (j%2===0 ? 1 : -1) * r*0.1;
        ctx.beginPath();
        ctx.moveTo(s*r*0.5, yy);
        ctx.lineTo(s*r*1.05+w, yy + r*0.18);
        ctx.stroke();
      }
    }
    // Corpo segmentado
    ctx.fillStyle = fillC;
    ctx.beginPath(); ctx.ellipse(0, 0, r*0.75, r*0.55, 0, 0, Math.PI*2); ctx.fill();
    outlineCurrentPath(ctx, 2.5);
    ctx.beginPath(); ctx.ellipse(0, -r*0.4, r*0.4, r*0.35, 0, 0, Math.PI*2); ctx.fill();
    outlineCurrentPath(ctx, 2);
    // Pinças
    ctx.beginPath(); ctx.ellipse(-r*0.55, -r*0.55, r*0.18, r*0.25, -0.4, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.ellipse( r*0.55, -r*0.55, r*0.18, r*0.25,  0.4, 0, Math.PI*2); ctx.fill();
    outlineCurrentPath(ctx, 2);
    // Cauda em S por trás
    ctx.strokeStyle = fillC; ctx.lineWidth = r*0.18; ctx.lineCap='round';
    ctx.beginPath();
    ctx.moveTo(0, r*0.4);
    ctx.bezierCurveTo(r*0.4 + walk*r*0.05, r*0.7, r*0.7, r*0.4, r*0.55, r*0.05);
    ctx.stroke();
    ctx.lineWidth = r*0.22; ctx.strokeStyle = darkC; ctx.globalAlpha = 0.4; ctx.stroke(); ctx.globalAlpha = 1;
    // Olhos
    ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.arc(-r*0.1, -r*0.4, r*0.06, 0, Math.PI*2);
    ctx.arc( r*0.1, -r*0.4, r*0.06, 0, Math.PI*2); ctx.fill();
  }
  else if (theme.eType === 'jelly') {
    // Medusa com tentáculos a balouçar
    // Tentáculos (5)
    ctx.strokeStyle = fillC; ctx.lineWidth = r*0.10; ctx.lineCap='round';
    for (let i=0; i<5; i++) {
      const tx = -r*0.5 + i*r*0.25;
      const tw = Math.sin(ts*0.005 + i)*r*0.08;
      ctx.beginPath();
      ctx.moveTo(tx, r*0.1);
      ctx.quadraticCurveTo(tx + tw, r*0.5, tx - tw, r*0.95);
      ctx.stroke();
    }
    // Cabeça (cúpula)
    ctx.fillStyle = fillC;
    ctx.beginPath(); ctx.arc(0, 0, r*0.85, Math.PI*1.05, Math.PI*1.95);
    ctx.lineTo(r*0.85, r*0.05); ctx.lineTo(-r*0.85, r*0.05);
    ctx.closePath(); ctx.fill();
    outlineCurrentPath(ctx, 2.5);
    // Brilhos internos
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.beginPath(); ctx.ellipse(-r*0.25, -r*0.4, r*0.15, r*0.22, -0.3, 0, Math.PI*2); ctx.fill();
    // Olhos
    ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.arc(-r*0.18, -r*0.18, r*0.07, 0, Math.PI*2);
    ctx.arc( r*0.18, -r*0.18, r*0.07, 0, Math.PI*2); ctx.fill();
  }
  else if (theme.eType === 'ghost') {
    // Fantasma — corpo com franjas onduladas
    ctx.fillStyle = fillC;
    ctx.beginPath();
    ctx.arc(0, -r*0.1, r*0.85, Math.PI, 0);
    // Franjas onduladas
    const segs = 5;
    for (let i=0; i<segs; i++) {
      const t = i / (segs-1);
      const xx = -r*0.85 + t*r*1.7;
      const yy = r*0.65 + Math.sin(ts*0.005 + i*1.2)*r*0.12;
      ctx.lineTo(xx, yy);
    }
    ctx.closePath(); ctx.fill();
    outlineCurrentPath(ctx, 2.5);
    // Olhos vazios (pretos com brilho)
    ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.ellipse(-r*0.25, -r*0.2, r*0.12, r*0.18, 0, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.ellipse( r*0.25, -r*0.2, r*0.12, r*0.18, 0, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = fillC;
    ctx.beginPath(); ctx.arc(-r*0.22, -r*0.25, r*0.04, 0, Math.PI*2);
    ctx.arc( r*0.28, -r*0.25, r*0.04, 0, Math.PI*2); ctx.fill();
    // Boca em O
    ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.ellipse(0, r*0.15, r*0.08, r*0.12, 0, 0, Math.PI*2); ctx.fill();
  }
  else if (theme.eType === 'robot') {
    // Robô com cabeça quadrada + antenas + leds
    // Pernas pequenas
    ctx.fillStyle = darkC;
    ctx.fillRect(-r*0.5, r*0.55, r*0.25, r*0.3);
    ctx.fillRect( r*0.25, r*0.55, r*0.25, r*0.3);
    // Corpo retangular
    ctx.fillStyle = fillC;
    rrect(ctx, -r*0.75, -r*0.7, r*1.5, r*1.4, r*0.15); ctx.fill();
    outlineCurrentPath(ctx, 2.5);
    // Painel de leds
    ctx.fillStyle = '#220a00';
    rrect(ctx, -r*0.55, -r*0.45, r*1.1, r*0.35, r*0.06); ctx.fill();
    outlineCurrentPath(ctx, 1.5);
    const blink = Math.floor(ts/250) % 3;
    for (let i=0; i<3; i++) {
      ctx.fillStyle = (i === blink) ? '#ffaa00' : '#553300';
      ctx.beginPath(); ctx.arc(-r*0.35 + i*r*0.35, -r*0.27, r*0.08, 0, Math.PI*2); ctx.fill();
    }
    // Antena
    ctx.strokeStyle = darkC; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -r*0.7); ctx.lineTo(0, -r*1.05); ctx.stroke();
    ctx.fillStyle = '#ff3355';
    ctx.beginPath(); ctx.arc(0, -r*1.12, r*0.1, 0, Math.PI*2); ctx.fill();
    outlineCurrentPath(ctx, 1.5);
  }
  else if (theme.eType === 'shard') {
    // Cristal flutuante com facetas
    ctx.fillStyle = fillC;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r*0.7, -r*0.2);
    ctx.lineTo(r*0.5, r*0.85);
    ctx.lineTo(-r*0.5, r*0.85);
    ctx.lineTo(-r*0.7, -r*0.2);
    ctx.closePath(); ctx.fill();
    outlineCurrentPath(ctx, 2.5);
    // Reflexos
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.moveTo(0, -r); ctx.lineTo(r*0.7, -r*0.2); ctx.lineTo(0, 0);
    ctx.closePath(); ctx.fill();
    // Olhos brilhantes
    ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.arc(-r*0.2, -r*0.05, r*0.07, 0, Math.PI*2);
    ctx.arc( r*0.2, -r*0.05, r*0.07, 0, Math.PI*2); ctx.fill();
  }
  else if (theme.eType === 'fire') {
    // Pequena chama com olhos
    const wob = Math.sin(ts*0.012);
    const grd = ctx.createRadialGradient(0, r*0.2, r*0.1, 0, 0, r);
    grd.addColorStop(0,'#ffff66'); grd.addColorStop(0.5,'#ff8800');
    grd.addColorStop(1,'#aa1100');
    ctx.fillStyle = grd;
    ctx.beginPath();
    ctx.moveTo(0,-r*0.95);
    ctx.bezierCurveTo(r*0.6+wob*3,-r*0.35, r*0.85,-0, r*0.45, r*0.85);
    ctx.bezierCurveTo(0, r*0.95, 0, r*0.95, -r*0.45, r*0.85);
    ctx.bezierCurveTo(-r*0.85,-0, -r*0.6-wob*3,-r*0.35, 0,-r*0.95);
    ctx.fill();
    outlineCurrentPath(ctx, 2.5);
    // Olhos
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(-r*0.18, 0, r*0.10, 0, Math.PI*2);
    ctx.arc( r*0.18, 0, r*0.10, 0, Math.PI*2); ctx.fill();
    outlineCurrentPath(ctx, 1.5);
    ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.arc(-r*0.18, 0, r*0.05, 0, Math.PI*2);
    ctx.arc( r*0.18, 0, r*0.05, 0, Math.PI*2); ctx.fill();
  }
  else if (theme.eType === 'shadow') {
    // Sombra ondulante violeta
    ctx.fillStyle = fillC;
    ctx.beginPath();
    const segs = 8;
    for (let i=0; i<=segs; i++) {
      const a = (i/segs) * Math.PI*2;
      const wobR = r * (1 + Math.sin(ts*0.005 + a*2)*0.08);
      ctx.lineTo(Math.cos(a)*wobR, Math.sin(a)*wobR);
    }
    ctx.closePath(); ctx.fill();
    outlineCurrentPath(ctx, 2.5);
    // Olhos vermelhos brilhantes
    ctx.shadowColor = '#ff0044'; ctx.shadowBlur = 8;
    ctx.fillStyle = '#ff3355';
    ctx.beginPath(); ctx.arc(-r*0.22, -r*0.1, r*0.08, 0, Math.PI*2);
    ctx.arc( r*0.22, -r*0.1, r*0.08, 0, Math.PI*2); ctx.fill();
    ctx.shadowColor = 'transparent';
  }
  else {
    // Fallback genérico
    ctx.fillStyle = fillC;
    rrect(ctx, -r, -r, r*2, r*2, r*0.18); ctx.fill();
    outlineCurrentPath(ctx, 2.5);
    ctx.fillStyle = '#fff';
    if (isFrozen) {
      ctx.beginPath(); ctx.arc(-r*0.3, -r*0.1, r*0.12, 0, Math.PI*2);
      ctx.arc( r*0.3, -r*0.1, r*0.12, 0, Math.PI*2); ctx.fill();
    } else {
      ctx.beginPath(); ctx.moveTo(-r*0.5, -r*0.2); ctx.lineTo(-r*0.1, 0); ctx.lineTo(-r*0.5, r*0.1); ctx.fill();
      ctx.beginPath(); ctx.moveTo( r*0.5, -r*0.2); ctx.lineTo( r*0.1, 0); ctx.lineTo( r*0.5, r*0.1); ctx.fill();
    }
  }
  ctx.restore();
}

function rrect(ctx,x,y,w,h,r) { ctx.beginPath(); ctx.moveTo(x+r,y); ctx.lineTo(x+w-r,y); ctx.arcTo(x+w,y,x+w,y+r,r); ctx.lineTo(x+w,y+h-r); ctx.arcTo(x+w,y+h,x+w-r,y+h,r); ctx.lineTo(x+r,y+h); ctx.arcTo(x,y+h,x,y+h-r,r); ctx.lineTo(x,y+r); ctx.arcTo(x,y,x+r,y,r); ctx.closePath(); }

// ════════════════════════════════════════
// PARTÍCULAS E EVENTOS
// ════════════════════════════════════════
const pc=document.getElementById('particles'), pctx=pc.getContext('2d');
let particles=[]; function resizePC() { pc.width=innerWidth; pc.height=innerHeight; } resizePC(); window.addEventListener('resize',resizePC);

function spawnParticles(gx, gy, color) { const rect = canvas.getBoundingClientRect(); if(!rect.width || !rect.height) return; const sx = rect.left + gx*(rect.width/canvas.width), sy = rect.top + gy*(rect.height/canvas.height); for(let i=0;i<20;i++) { const angle = Math.random()*Math.PI*2, speed = 1+Math.random()*4; particles.push({ x:sx, y:sy, vx:Math.cos(angle)*speed, vy:Math.sin(angle)*speed-2, r:2+Math.random()*4, life:1, color, bg: false }); } }

function spawnConfetti() { for(let i=0;i<100;i++) { const colors = ['#ff0044', '#7effb2', '#ffd700', '#00aaff', '#ff5dc8']; particles.push({ x: pc.width/2, y: pc.height/2, vx: (Math.random()-0.5)*25, vy: (Math.random()-1)*25, r: 4+Math.random()*6, life: 2.5, bg: false, color: colors[Math.floor(Math.random()*colors.length)] }); } }

// ── PARTÍCULAS TEMÁTICAS POR MUNDO ──
// Cada mundo tem partículas próprias: tipo, físicas e desenho diferentes.
function spawnThemeParticle() {
  const theme = THEMES[Math.floor(currentLevel/10) % THEMES.length];
  const detail = theme.detail || 'stars';
  let p = {
    x: Math.random() * pc.width, y: -10,
    vx: (Math.random()-0.5), vy: 1 + Math.random()*2,
    r: 1 + Math.random()*3, life: 1, color: theme.pColor,
    bg: true, type: detail, rot: Math.random()*Math.PI*2,
    vrot: (Math.random()-0.5)*0.05, twinkle: Math.random()*Math.PI*2
  };
  if (detail === 'stars') {
    p.r = 1 + Math.random()*2; p.vy = 0.3 + Math.random()*0.6; p.vx = 0;
  }
  else if (detail === 'grass') {           // folhas
    p.r = 4 + Math.random()*4; p.vy = 0.5 + Math.random()*1.2;
    p.vx = Math.sin(p.x*0.01)*0.8; p.color = ['#3dcc78','#1aa548','#7effb2','#ffd048'][Math.floor(Math.random()*4)];
  }
  else if (detail === 'ice') {             // flocos hexagonais
    p.r = 3 + Math.random()*3; p.vy = 0.4 + Math.random()*0.8;
    p.vx = (Math.random()-0.5)*0.6; p.color = '#ffffff';
  }
  else if (detail === 'sand') {            // areia ao vento
    p.r = 1 + Math.random()*2; p.vy = 0.4 + Math.random()*1.2;
    p.vx = 1.6 + Math.random()*0.8; p.y = Math.random()*pc.height;
    p.x = -10; p.color = '#ffd48a';
  }
  else if (detail === 'bubbles') {         // bolhas a subir
    p.r = 2 + Math.random()*5; p.y = pc.height + 10;
    p.vy = -0.7 - Math.random()*1.2; p.vx = Math.sin(p.x*0.02)*0.4;
    p.color = '#aaddff';
  }
  else if (detail === 'cracks') {          // poeira antiga
    p.r = 1 + Math.random()*2; p.vy = 0.3 + Math.random()*0.6;
    p.vx = (Math.random()-0.5)*0.4; p.color = '#aaaaaa';
  }
  else if (detail === 'gears') {           // faíscas
    p.r = 1 + Math.random()*2; p.vy = 1.2 + Math.random()*1.5;
    p.vx = (Math.random()-0.5)*1.2; p.color = ['#ffaa00','#ff5500','#ffff00'][Math.floor(Math.random()*3)];
    p.life = 0.9;
  }
  else if (detail === 'crystals') {        // cristais flutuantes
    p.r = 2 + Math.random()*3; p.vy = 0.4 + Math.random()*0.8;
    p.vx = (Math.random()-0.5)*0.5;
    p.color = ['#ee88ff','#ffaaff','#aaeeff','#fff'][Math.floor(Math.random()*4)];
  }
  else if (detail === 'lava') {            // brasas a subir
    p.r = 1 + Math.random()*3; p.y = pc.height + 5;
    p.vy = -0.8 - Math.random()*1.5; p.vx = (Math.random()-0.5)*0.6;
    p.color = ['#ff6622','#ff2200','#ffaa00'][Math.floor(Math.random()*3)];
  }
  else if (detail === 'void') {            // partículas a serem sugadas para o centro
    const cx = pc.width/2, cy = pc.height/2;
    const ang = Math.random()*Math.PI*2;
    const dist = 200 + Math.random()*200;
    p.x = cx + Math.cos(ang)*dist; p.y = cy + Math.sin(ang)*dist;
    p.vx = -Math.cos(ang)*0.6; p.vy = -Math.sin(ang)*0.6;
    p.r = 1 + Math.random()*2; p.life = 1.2;
    p.color = Math.random()<0.5 ? '#ffffff' : '#aa44ff';
    p.bg = false; // sofre decay da vida
  }
  particles.push(p);
}

// ── NÍVEL DE CALMA ──
// 0 = action (jogador a mover), 1 = idle puro (parado há >2s).
// Modula intensidade de partículas, glow, e até audio. "Respect for content".
let _calmLevel = 1; // 0..1
function updateCalm() {
  const idleTime = performance.now() - lastMoveTime;
  const target = (gameState === 'play' && idleTime < 600)  ? 0
              : (gameState === 'play' && idleTime < 1500) ? 0.4
              :                                              1.0;
  // Suaviza a transição (lerp)
  _calmLevel += (target - _calmLevel) * 0.08;
}
setInterval(updateCalm, 80);

// Pequena rajada por tipo: ajusta o intervalo conforme o mundo + calm
let lastSpawn = 0, spawnEvery = 200;
setInterval(() => {
  // Em momentos de ação, mais partículas; em calma, menos.
  const mult = 1 + (1 - _calmLevel) * 0.6;
  if (Math.random() < 0.45 + _calmLevel * 0.55) spawnThemeParticle();
  // Mundos com muito movimento ambiental geram mais (só se não estiver totalmente calmo)
  const detail = (THEMES[Math.floor(currentLevel/10) % THEMES.length] || {}).detail;
  if ((detail === 'sand' || detail === 'gears' || detail === 'lava' || detail === 'void')
      && _calmLevel < 0.7) spawnThemeParticle();
}, 200);

function drawThemeParticle(p) {
  pctx.globalAlpha = Math.max(0, p.life);
  pctx.fillStyle = p.color;

  if (p.type === 'grass') {
    pctx.save(); pctx.translate(p.x, p.y); pctx.rotate(p.rot);
    pctx.beginPath();
    pctx.ellipse(0, 0, p.r*1.4, p.r*0.7, 0, 0, Math.PI*2); pctx.fill();
    pctx.strokeStyle = 'rgba(0,0,0,0.3)'; pctx.lineWidth = 0.6;
    pctx.beginPath(); pctx.moveTo(-p.r*1.4, 0); pctx.lineTo(p.r*1.4, 0); pctx.stroke();
    pctx.restore();
  }
  else if (p.type === 'ice') {
    pctx.save(); pctx.translate(p.x, p.y); pctx.rotate(p.rot);
    pctx.strokeStyle = p.color; pctx.lineWidth = 1.2; pctx.lineCap = 'round';
    for (let i=0;i<3;i++){ const a=i*Math.PI/3;
      pctx.beginPath(); pctx.moveTo(-Math.cos(a)*p.r, -Math.sin(a)*p.r);
      pctx.lineTo(Math.cos(a)*p.r, Math.sin(a)*p.r); pctx.stroke();
    }
    pctx.restore();
  }
  else if (p.type === 'crystals') {
    pctx.save(); pctx.translate(p.x, p.y); pctx.rotate(p.rot);
    pctx.beginPath();
    pctx.moveTo(0,-p.r); pctx.lineTo(p.r*0.6,0); pctx.lineTo(0,p.r); pctx.lineTo(-p.r*0.6,0);
    pctx.closePath(); pctx.fill();
    pctx.restore();
  }
  else if (p.type === 'gears' || p.type === 'lava') {
    // brasa/faísca com pequeno halo
    pctx.shadowColor = p.color; pctx.shadowBlur = 6;
    pctx.beginPath(); pctx.arc(p.x, p.y, p.r, 0, Math.PI*2); pctx.fill();
    pctx.shadowColor = 'transparent';
  }
  else if (p.type === 'stars') {
    // cintilação subtle
    const tw = 0.65 + 0.35*Math.sin(p.twinkle);
    pctx.globalAlpha = Math.max(0, p.life) * tw;
    pctx.beginPath(); pctx.arc(p.x, p.y, p.r, 0, Math.PI*2); pctx.fill();
  }
  else if (p.type === 'void') {
    pctx.shadowColor = p.color; pctx.shadowBlur = 4;
    pctx.beginPath(); pctx.arc(p.x, p.y, p.r, 0, Math.PI*2); pctx.fill();
    pctx.shadowColor = 'transparent';
  }
  else {
    pctx.beginPath(); pctx.arc(p.x, p.y, p.r, 0, Math.PI*2); pctx.fill();
  }
}

function particleLoop() {
  requestAnimationFrame(particleLoop);
  pctx.clearRect(0,0,pc.width,pc.height);
  // Filtragem: remove partículas mortas ou fora da tela em qualquer direção
  particles = particles.filter(p => {
    if (p.life <= 0) return false;
    if (p.y > pc.height + 20 || p.y < -50 || p.x < -50 || p.x > pc.width + 50) return false;
    return true;
  });
  particles.forEach(p => {
    p.x += p.vx; p.y += p.vy;
    if (p.rot !== undefined) p.rot += p.vrot || 0;
    if (p.twinkle !== undefined) p.twinkle += 0.08;
    if (!p.bg) { p.vy += 0.15; p.life -= 0.02; }
    drawThemeParticle(p);
  });
  pctx.globalAlpha = 1;
}
requestAnimationFrame(particleLoop);

document.addEventListener('keydown', e => {
  const s = document.querySelector('.screen.active');
  // ESC: voltar atrás funciona em qualquer ecrã, com regras especiais.
  if (e.key === 'Escape') {
    if (!s) return;
    // No game-screen: ESC abre a pausa em vez de sair (evita perder progresso).
    if (s.id === 'game-screen') {
      e.preventDefault();
      togglePause();
      return;
    }
    // Pausa aberta: ESC fecha-a.
    const pauseEl = document.getElementById('pause-overlay');
    if (pauseEl && pauseEl.classList.contains('show')) {
      e.preventDefault();
      togglePause();
      return;
    }
    e.preventDefault();
    goBack();
    return;
  }
  // Atalho extra: B = back (alguns teclados sem ESC fácil)
  if ((e.key === 'b' || e.key === 'B') && s && s.id !== 'game-screen') {
    const tag = (e.target && e.target.tagName) || '';
    if (tag !== 'INPUT' && tag !== 'TEXTAREA') { e.preventDefault(); goBack(); return; }
  }
  // Movimento: apenas no game-screen
  if (!s || s.id !== 'game-screen') return;
  if (['ArrowUp','w','W'].includes(e.key))    { e.preventDefault(); handleMove(0,-1,e); }
  if (['ArrowDown','s','S'].includes(e.key))  { e.preventDefault(); handleMove(0,1,e);  }
  if (['ArrowLeft','a','A'].includes(e.key))  { e.preventDefault(); handleMove(-1,0,e); }
  if (['ArrowRight','d','D'].includes(e.key)) { e.preventDefault(); handleMove(1,0,e);  }
});

// Voltar uma página atrás. Usa a stack de navegação acumulada por showScreen.
function goBack() {
  // Default sensato por ecrã: para onde voltar quando a stack está vazia
  const fallback = {
    'level-screen': 'title-screen',
    'shop-screen': 'title-screen',
    'achievements-screen': 'title-screen',
    'stats-screen': 'title-screen',
    'profiles-screen': 'title-screen',
    'planet-story-screen': 'level-screen',
    'boss-reveal-screen': 'level-screen',
    'story-screen': 'level-screen',
    'omen-screen': 'level-screen',
    'end-screen': 'level-screen',
    'final-screen': 'title-screen',
    'world-transition-screen': 'level-screen'
  };
  const cur = (document.querySelector('.screen.active') || {}).id;
  if (cur === 'title-screen') return; // já estamos no início
  let target = _screenStack.pop();
  if (!target) target = fallback[cur] || 'title-screen';
  // Evita ciclos: se o target seria o ecrã actual, escolhe fallback
  if (target === cur) target = fallback[cur] || 'title-screen';
  showScreen(target, { fromBack: true });
}

// [BUG 2 FIX — parte JS] O swipe no canvas permanece como estava (sem alterações).
// A parte principal da correção do duplo-disparo está no index.html,
// onde os botões ctrl-btn passaram de ontouchstart+onclick para onpointerdown.
let tStart={x:0,y:0}; canvas.addEventListener('touchstart',e=>{ tStart={x:e.touches[0].clientX, y:e.touches[0].clientY}; }, {passive:true});
canvas.addEventListener('touchend',e=>{
  const dx=e.changedTouches[0].clientX-tStart.x, dy=e.changedTouches[0].clientY-tStart.y; if(Math.abs(dx)<10&&Math.abs(dy)<10) return;
  Math.abs(dx)>Math.abs(dy) ? handleMove(dx>0?1:-1,0) : handleMove(0,dy>0?1:-1);
},{passive:true});

// Toast notifications
function showToast(msg) {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
  document.getElementById('toast-container').appendChild(t);
  setTimeout(() => t.remove(), 2600);
}

loadGlobalData(); requestAnimationFrame(loop);
// fim