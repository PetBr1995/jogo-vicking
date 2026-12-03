import Phaser from 'phaser';
import { Player, EIRIK_ANIMS, EIRIK_FRAMES } from '../entities/Player';
import { TrainingDummy } from '../entities/TrainingDummy';

export class SandboxScene extends Phaser.Scene {
  private player!: Player;
  private dummies: TrainingDummy[] = [];

  // DOM HUD
  private telemetryEl: HTMLElement | null = null;

  // Dimensões do Mundo 2D
  public static readonly WORLD_WIDTH = 2000;
  public static readonly WORLD_HEIGHT = 540;
  public static readonly GROUND_Y = 438; // Nível fixo do chão 2D na superfície de raízes e neve

  // Limites da mecânica 2D
  public static readonly BOUNDS = {
    minX: 60,
    maxX: 1940,
    groundY: 438,
    minY: 438,
    maxY: 438,
  };

  constructor() {
    super({ key: 'SandboxScene' });
  }

  preload() {
    const V = 'v' + Date.now();

    // Eirik: folha de 12 quadros por animação (tools/make-eirik-sprites.mjs)
    for (const anim of EIRIK_ANIMS) {
      for (let i = 0; i < EIRIK_FRAMES; i++) {
        this.load.image(`eirik_${anim}_${i}`, `/sprites/eirik/${anim}_${i}.png?${V}`);
      }
    }
  }

  create() {
    // Arte pintada (não pixel art): suaviza quando o boneco é ampliado
    for (const anim of EIRIK_ANIMS) {
      for (let i = 0; i < EIRIK_FRAMES; i++) {
        this.textures.get(`eirik_${anim}_${i}`).setFilter(Phaser.Textures.FilterMode.LINEAR);
      }
    }

    // 1. Instancia o Alvo de Treino diretamente no chão 2D
    const dummy = new TrainingDummy(this, 750, SandboxScene.GROUND_Y, false);
    this.dummies.push(dummy);

    // 2. Instancia o Eirik com seus sprites reais no chão 2D
    this.player = new Player(this, 300, SandboxScene.GROUND_Y);

    // 3. Configura a câmera suave seguindo o jogador horizontalmente (visão pura 2D)
    this.cameras.main.setBounds(0, 0, SandboxScene.WORLD_WIDTH, SandboxScene.WORLD_HEIGHT);
    this.cameras.main.startFollow(this.player, true, 0.12, 0);
    this.cameras.main.setRoundPixels(true);

    // 4. Elementos do DOM
    this.telemetryEl = document.getElementById('telemetry-info');
  }

  update(_time: number, delta: number) {
    const dt = delta / 1000;

    // Atualiza lógica do jogador (2D puro horizontal, pulo Z, animações procedurais e combate)
    this.player.updatePlayer(dt, SandboxScene.BOUNDS, this.dummies);

    // Atualiza o manequim de treino
    for (const dummy of this.dummies) {
      dummy.updateDummy(delta);
    }

    // Atualiza leituras de telemetria
    this.updateTelemetryDom();
  }

  /**
   * Telemetria em tempo real das animações e física
   */
  private updateTelemetryDom() {
    if (!this.telemetryEl) return;

    const p = this.player;
    const modeTag = '<span style="color:#38bdf8; font-weight:bold;">⚡ EIRIK (folha de 12 quadros)</span>';

    let animState = `Idle (${p.idleFrameIndex + 1}/${EIRIK_FRAMES})`;
    if (p.isDashing) {
      animState = '⚡ Dash de Relâmpago';
    } else if (p.isGroundSlamming) {
      animState = '⚡ Mergulho (Ground Slam)';
    } else if (p.isAttacking) {
      switch (p.currentAttackType) {
        case 'overhead': animState = '⚡ Golpe Alto (W+J)'; break;
        case 'spin': animState = '⚡ Giro 360° (S+J)'; break;
        case 'normal': animState = '⚡ Corte 1/3 (J)'; break;
        case 'combo': animState = '⚡ Corte 2/3 (J+J)'; break;
        case 'finisher': animState = '⚡ Descarga Final 3/3'; break;
        case 'plungeImpact': animState = '⚡ Impacto no Solo'; break;
        default: animState = '⚡ Golpe de Machado (J)'; break;
      }
    } else if (p.z > 0) {
      animState = 'Pulo no Ar (Z: ' + Math.round(p.z) + 'px)';
    } else if (Math.hypot(p.vx, p.vy) > 15) {
      const isRunning = Math.hypot(p.vx, p.vy) >= 110;
      animState = isRunning
        ? `Run (${p.walkFrameIndex + 1}/${EIRIK_FRAMES})`
        : `Walk (${p.walkFrameIndex + 1}/${EIRIK_FRAMES})`;
    }

    const comboStatus = p.comboStep > 0
      ? `<span style="color:#facc15; font-weight:bold;">${p.comboStep}/3</span>`
      : '<span style="color:#94a3b8">Pronto</span>';

    this.telemetryEl.innerHTML = `
      <div style="display:grid; grid-template-columns: 1fr 1fr; gap: 4px; font-size: 11px;">
        <span><b>Personagem:</b> ${modeTag}</span>
        <span><b>Sprite / Ação:</b> <span style="color:#38bdf8">${animState}</span></span>
        <span><b>Combo:</b> ${comboStatus}</span>
        <span><b>Direção:</b> ${p.facing > 0 ? 'Direita' : 'Esquerda (FlipX)'}</span>
        <span><b>Posição X / Y:</b> ${Math.round(p.x)}, ${Math.round(p.y)}</span>
        <span><b>Altura Z (Pulo):</b> ${Math.round(p.z)} px</span>
      </div>
    `;
  }
}
