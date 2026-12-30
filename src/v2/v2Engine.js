import {
  BALLOON_SPRITES,
  CANVAS_H,
  CANVAS_W,
  V2_MONKEYS,
  buildWave,
  getMapWaypoints
} from './v2Data';
import { v2Sound } from './v2Sound';
import {
  getSceneryObstacles,
  renderSceneryBase,
  renderSceneryForeground
} from './v2Scenery';

/**
 * Calcula la distancia mínima de un punto (px, py) al segmento (ax, ay)-(bx, by)
 */
export function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - ax, py - ay);
  let t = ((px - ax) * dx + (py - ay) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

export function precomputePath(map) {
  const pts = getMapWaypoints(map);
  const segs = [];
  let totalLength = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const len = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
    segs.push({ a: pts[i], b: pts[i + 1], len, startDist: totalLength });
    totalLength += len;
  }
  return { pts, segs, totalLength };
}

export function samplePath(pathData, dist) {
  if (dist <= 0) return { x: pathData.pts[0].x, y: pathData.pts[0].y, angle: 0 };
  if (dist >= pathData.totalLength) {
    const last = pathData.pts[pathData.pts.length - 1];
    return { x: last.x, y: last.y, angle: 0 };
  }
  for (let i = 0; i < pathData.segs.length; i++) {
    const seg = pathData.segs[i];
    if (dist <= seg.startDist + seg.len) {
      const t = (dist - seg.startDist) / seg.len;
      return {
        x: seg.a.x + (seg.b.x - seg.a.x) * t,
        y: seg.a.y + (seg.b.y - seg.a.y) * t,
        angle: Math.atan2(seg.b.y - seg.a.y, seg.b.x - seg.a.x)
      };
    }
  }
  const last = pathData.pts[pathData.pts.length - 1];
  return { x: last.x, y: last.y, angle: 0 };
}

export function canPlaceTowerAt(x, y, map, pathData, towers) {
  if (x < 30 || x > CANVAS_W - 30 || y < 30 || y > CANVAS_H - 30) return false;

  // No colocar sobre el camino
  const minPathClearance = (map.pathWidth || 44) * 0.5 + 20;
  for (const seg of pathData.segs) {
    if (distToSegment(x, y, seg.a.x, seg.a.y, seg.b.x, seg.b.y) < minPathClearance) {
      return false;
    }
  }

  // No colocar en el agua
  for (const pond of map.ponds || []) {
    const cos = Math.cos(-(pond.rot || 0));
    const sin = Math.sin(-(pond.rot || 0));
    const dx = x - pond.x;
    const dy = y - pond.y;
    const lx = dx * cos - dy * sin;
    const ly = dx * sin + dy * cos;
    const norm =
      (lx * lx) / ((pond.rx + 18) * (pond.rx + 18)) +
      (ly * ly) / ((pond.ry + 18) * (pond.ry + 18));
    if (norm < 1) return false;
  }

  // No colocar sobre rocas o troncos decorativos interiores
  const obstacles = getSceneryObstacles(map, pathData);
  for (const ob of obstacles) {
    if (!ob.edge && Math.hypot(ob.x - x, ob.y - y) < ob.r + 17) {
      return false;
    }
  }

  // No superponer con otros monos
  for (const tw of towers) {
    if (Math.hypot(tw.x - x, tw.y - y) < 42) return false;
  }

  return true;
}

export function getBalloonVisual(hp, isBoss, isMiniBoss = false) {
  if (isBoss) return BALLOON_SPRITES.boss;
  if (isMiniBoss) return BALLOON_SPRITES.miniboss;
  const clamped = Math.max(1, Math.min(10, Math.ceil(hp)));
  return BALLOON_SPRITES[clamped] || BALLOON_SPRITES[10];
}

export function createInitialEngineState(map, difficulty, options = {}) {
  const silent = Boolean(options.silent || options.demoMode);
  return {
    map,
    difficulty,
    pathData: precomputePath(map),
    round: 0,
    waveActive: false,
    waveQueue: [],
    spawnTimer: 0,
    autoNextRound: true,
    betweenRoundTimer: 2.2,
    lives: difficulty.vidas,
    maxLives: difficulty.vidas,
    coins: difficulty.monedas,
    score: 0,
    pops: 0,
    towers: [],
    balloons: [],
    projectiles: [],
    beams: [],
    particles: [],
    shockwaves: [],
    floatingTexts: [],
    nextTowerId: 1,
    nextBalloonId: 1,
    shakeTime: 0,
    shakeIntensity: 0,
    gameOver: false,
    victoryReached: false,
    victoryDismissed: false,
    bannerText: '',
    bannerSubtext: '',
    bannerTimer: 0,
    bannerAccent: '#e6c25e',
    elapsed: 0,
    silent,
    demoMode: Boolean(options.demoMode)
  };
}

function playSfx(engine, fn) {
  if (engine.silent || engine.demoMode) return;
  fn();
}

export function startNextRound(engine, manualBonus = false) {
  if (engine.gameOver) return;
  if (engine.waveActive) return;

  engine.round += 1;
  engine.waveQueue = buildWave(engine.round);
  engine.waveActive = true;
  engine.spawnTimer = 0.25;
  engine.betweenRoundTimer = 0;

  if (manualBonus && engine.round > 1) {
    const bonus = 10 + Math.min(20, engine.round);
    engine.coins += bonus;
    engine.floatingTexts.push({
      x: CANVAS_W / 2,
      y: 84,
      text: `+${bonus} BONUS RAPIDO`,
      color: '#e8c65a',
      life: 1.2,
      maxLife: 1.2
    });
  }

  const isBossRound = engine.round % 10 === 0;
  const isMiniBossRound = !isBossRound && engine.round % 5 === 0;
  const isFastSwarm = !isBossRound && !isMiniBossRound && engine.round >= 7 && (engine.round - 7) % 6 === 0;

  if (isBossRound) {
    engine.bannerText = `RONDA ${engine.round} — JEFE BLINDADO`;
    engine.bannerSubtext = 'Refuerza el daño concentrado';
    engine.bannerAccent = '#d9534f';
  } else if (isMiniBossRound) {
    engine.bannerText = `RONDA ${engine.round} — MINI-JEFE`;
    engine.bannerSubtext = 'Globo acorazado en camino';
    engine.bannerAccent = '#d98a2b';
  } else if (isFastSwarm) {
    engine.bannerText = `RONDA ${engine.round} — ENJAMBRE RAPIDO`;
    engine.bannerSubtext = 'Oleada veloz y compacta';
    engine.bannerAccent = '#58a4b8';
  } else {
    engine.bannerText = `RONDA ${engine.round}`;
    engine.bannerSubtext = '';
    engine.bannerAccent = '#e6c25e';
  }
  engine.bannerTimer = 2.0;
  playSfx(engine, () => v2Sound.playRoundStart());
}

export function addTowerToEngine(engine, monkeyId, x, y) {
  const def = V2_MONKEYS[monkeyId];
  if (!def || engine.coins < def.precio) return null;
  if (!canPlaceTowerAt(x, y, engine.map, engine.pathData, engine.towers)) return null;

  engine.coins -= def.precio;
  const tower = {
    id: engine.nextTowerId++,
    type: monkeyId,
    x,
    y,
    level: 1,
    totalInvested: def.precio,
    targetMode: 'first',
    cooldown: 0,
    angle: 0,
    recoil: 0,
    pops: 0,
    placeAnim: 1
  };
  engine.towers.push(tower);
  spawnBurst(engine, x, y, '#e6c25e', 10);
  playSfx(engine, () => v2Sound.playPlace());
  return tower;
}

export function upgradeTowerInEngine(engine, towerId) {
  const tw = engine.towers.find((t) => t.id === towerId);
  if (!tw || tw.level >= 3) return false;
  const def = V2_MONKEYS[tw.type];
  const cost = def.levels[tw.level - 1].upgradeCost;
  if (engine.coins < cost) return false;

  engine.coins -= cost;
  tw.totalInvested += cost;
  tw.level += 1;
  tw.placeAnim = 1;
  spawnBurst(engine, tw.x, tw.y, '#9ec466', 16);
  engine.floatingTexts.push({
    x: tw.x,
    y: tw.y - 26,
    text: `NIVEL ${tw.level}`,
    color: '#c4df8b',
    life: 1.0,
    maxLife: 1.0
  });
  playSfx(engine, () => v2Sound.playUpgrade());
  return true;
}

export function sellTowerInEngine(engine, towerId) {
  const idx = engine.towers.findIndex((t) => t.id === towerId);
  if (idx === -1) return 0;
  const tw = engine.towers[idx];
  const refund = Math.round(tw.totalInvested * 0.72);
  engine.coins += refund;
  engine.towers.splice(idx, 1);
  spawnBurst(engine, tw.x, tw.y, '#e8c65a', 12);
  engine.floatingTexts.push({
    x: tw.x,
    y: tw.y - 18,
    text: `+${refund}`,
    color: '#e8c65a',
    life: 0.9,
    maxLife: 0.9
  });
  playSfx(engine, () => v2Sound.playSell());
  return refund;
}

function spawnBurst(engine, x, y, color, count = 8) {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.6;
    const speed = 40 + Math.random() * 110;
    engine.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.35 + Math.random() * 0.25,
      maxLife: 0.6,
      r: 2.5 + Math.random() * 3.5,
      color
    });
  }
}

function damageBalloon(engine, balloon, damage, sourceTower) {
  if (balloon.dead) return;
  balloon.hp -= damage;
  balloon.hitFlash = 0.12;

  if (balloon.hp <= 0) {
    balloon.dead = true;
    engine.pops += 1;
    if (sourceTower) sourceTower.pops += 1;

    let rewardBase;
    if (balloon.isBoss) {
      rewardBase = 65 + Math.min(45, engine.round);
    } else if (balloon.isMiniBoss) {
      rewardBase = 28 + Math.min(22, Math.floor(engine.round * 0.6));
    } else {
      // 2 a 4 monedas por globo normal según resistencia
      rewardBase = balloon.maxHp <= 2 ? 2 : balloon.maxHp <= 6 ? 3 : 4;
    }

    const reward = Math.max(1, Math.round(rewardBase * engine.difficulty.rewardMult));
    engine.coins = Math.min(99999, engine.coins + reward);
    engine.score += balloon.isBoss ? 500 : balloon.isMiniBoss ? 220 : balloon.maxHp * 12;

    const vis = getBalloonVisual(balloon.maxHp, balloon.isBoss, balloon.isMiniBoss);
    spawnBurst(
      engine,
      balloon.x,
      balloon.y,
      vis.color,
      balloon.isBoss ? 26 : balloon.isMiniBoss ? 18 : 8
    );
    playSfx(engine, () => v2Sound.playPop((balloon.maxHp % 6) * 45));

    if (balloon.isBoss) {
      engine.shakeTime = 0.35;
      engine.shakeIntensity = 7;
      engine.shockwaves.push({
        x: balloon.x,
        y: balloon.y,
        r: 10,
        maxR: 110,
        color: '#d96b27',
        life: 0.45,
        maxLife: 0.45
      });
      engine.floatingTexts.push({
        x: balloon.x,
        y: balloon.y - 22,
        text: `+${reward} JEFE`,
        color: '#e8c65a',
        life: 1.3,
        maxLife: 1.3
      });
    } else if (balloon.isMiniBoss) {
      engine.shakeTime = 0.22;
      engine.shakeIntensity = 4.5;
      engine.shockwaves.push({
        x: balloon.x,
        y: balloon.y,
        r: 8,
        maxR: 75,
        color: '#d98a2b',
        life: 0.35,
        maxLife: 0.35
      });
      engine.floatingTexts.push({
        x: balloon.x,
        y: balloon.y - 18,
        text: `+${reward} MINI-JEFE`,
        color: '#f0cf72',
        life: 1.1,
        maxLife: 1.1
      });
    } else if (Math.random() < 0.38) {
      engine.floatingTexts.push({
        x: balloon.x,
        y: balloon.y - 12,
        text: `+${reward}`,
        color: '#f0dc8a',
        life: 0.55,
        maxLife: 0.55
      });
    }
  } else {
    const vis = getBalloonVisual(balloon.hp, balloon.isBoss, balloon.isMiniBoss);
    spawnBurst(engine, balloon.x, balloon.y, vis.color, 3);
    playSfx(engine, () => v2Sound.playPop(80));
  }
}

function selectTarget(tower, balloons, range) {
  let chosen = null;
  for (const b of balloons) {
    if (b.dead) continue;
    const dist = Math.hypot(b.x - tower.x, b.y - tower.y);
    if (dist > range + b.radius) continue;

    if (!chosen) {
      chosen = b;
      continue;
    }

    if (tower.targetMode === 'first') {
      if (b.dist > chosen.dist) chosen = b;
    } else if (tower.targetMode === 'last') {
      if (b.dist < chosen.dist) chosen = b;
    } else if (tower.targetMode === 'strong') {
      if (b.hp > chosen.hp || (b.hp === chosen.hp && b.dist > chosen.dist)) chosen = b;
    } else if (tower.targetMode === 'close') {
      const dChosen = Math.hypot(chosen.x - tower.x, chosen.y - tower.y);
      if (dist < dChosen) chosen = b;
    }
  }
  return chosen;
}

export function stepEngine(engine, dt) {
  if (engine.gameOver) return;
  engine.elapsed += dt;

  if (engine.bannerTimer > 0) engine.bannerTimer = Math.max(0, engine.bannerTimer - dt);
  if (engine.shakeTime > 0) engine.shakeTime = Math.max(0, engine.shakeTime - dt);

  // 1. Spawn de globos de la oleada
  if (engine.waveActive) {
    if (engine.waveQueue.length > 0) {
      engine.spawnTimer -= dt;
      while (engine.spawnTimer <= 0 && engine.waveQueue.length > 0) {
        const next = engine.waveQueue.shift();
        const vis = getBalloonVisual(next.hp, next.isBoss, next.isMiniBoss);
        const startPos = samplePath(engine.pathData, 0);
        const speedBonus = 1 + Math.min(0.85, engine.round * 0.016);
        const extraMult = next.speedMult || 1;
        engine.balloons.push({
          id: engine.nextBalloonId++,
          dist: 0,
          x: startPos.x,
          y: startPos.y,
          hp: next.hp,
          maxHp: next.hp,
          isBoss: Boolean(next.isBoss),
          isMiniBoss: Boolean(next.isMiniBoss),
          isFast: Boolean(next.isFast),
          radius: vis.radius,
          speed: vis.speed * engine.difficulty.speedMult * speedBonus * extraMult,
          hitFlash: 0,
          dead: false,
          bobPhase: Math.random() * Math.PI * 2
        });
        engine.spawnTimer += next.gap;
      }
    } else if (engine.balloons.length === 0) {
      // Ronda completada (modo 100% infinito sin tope)
      engine.waveActive = false;
      const roundBonus = 18 + Math.min(75, Math.floor(engine.round * 3.5));
      engine.coins = Math.min(99999, engine.coins + roundBonus);
      engine.score += engine.round * 100;

      // Celebración de hito cada 10 rondas sin detener la partida
      if (engine.round % 10 === 0) {
        const milestoneBonus = 40 + Math.min(120, engine.round * 2);
        engine.coins = Math.min(99999, engine.coins + milestoneBonus);
        engine.score += engine.round * 150;
        engine.bannerText = `HITO RONDA ${engine.round} SUPERADO`;
        engine.bannerSubtext = `Bonus de supervivencia +${milestoneBonus}`;
        engine.bannerAccent = '#e8c65a';
        engine.bannerTimer = 2.6;
        spawnBurst(engine, CANVAS_W / 2, 74, '#e8c65a', 20);
      } else {
        engine.floatingTexts.push({
          x: CANVAS_W / 2,
          y: 110,
          text: `RONDA ${engine.round} SUPERADA +${roundBonus}`,
          color: '#c4df8b',
          life: 1.5,
          maxLife: 1.5
        });
      }

      engine.betweenRoundTimer = engine.autoNextRound ? 2.4 : 0;
    }
  } else if (engine.autoNextRound && engine.round > 0) {
    engine.betweenRoundTimer -= dt;
    if (engine.betweenRoundTimer <= 0) {
      startNextRound(engine, false);
    }
  }

  // 2. Movimiento de globos
  for (let i = engine.balloons.length - 1; i >= 0; i--) {
    const b = engine.balloons[i];
    if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt);
    b.dist += b.speed * dt;
    if (b.dist >= engine.pathData.totalLength) {
      const lifeLoss = b.isBoss ? 25 : b.isMiniBoss ? 12 : Math.min(10, Math.ceil(b.hp));
      engine.lives = Math.max(0, engine.lives - lifeLoss);
      engine.shakeTime = 0.25;
      engine.shakeIntensity = 6;
      playSfx(engine, () => v2Sound.playLoseLife());
      engine.balloons.splice(i, 1);
      if (engine.lives <= 0) {
        engine.gameOver = true;
        return;
      }
    } else {
      const pos = samplePath(engine.pathData, b.dist);
      b.x = pos.x;
      b.y = pos.y;
    }
  }

  // 3. Torres apuntan y disparan
  for (const tw of engine.towers) {
    tw.cooldown = Math.max(0, tw.cooldown - dt);
    tw.recoil = Math.max(0, tw.recoil - dt * 6);
    tw.placeAnim = Math.max(0, tw.placeAnim - dt * 4);

    const def = V2_MONKEYS[tw.type];
    const stats = def.levels[tw.level - 1];
    const target = selectTarget(tw, engine.balloons, stats.range);
    if (!target) continue;

    tw.angle = Math.atan2(target.y - tw.y, target.x - tw.x);
    if (tw.cooldown > 0) continue;

    tw.cooldown = 1 / stats.fireRate;
    tw.recoil = 1;
    playSfx(engine, () => v2Sound.playShoot(def.projectile));

    if (def.projectile === 'laser') {
      engine.beams.push({
        x1: tw.x,
        y1: tw.y,
        x2: target.x,
        y2: target.y,
        color: '#4db8cc',
        width: tw.level === 3 ? 6 : 4,
        life: 0.11,
        maxLife: 0.11
      });
      damageBalloon(engine, target, stats.damage, tw);

      if (stats.pierce > 1) {
        const secondary = engine.balloons.find(
          (b) => !b.dead && b.id !== target.id && Math.hypot(b.x - target.x, b.y - target.y) < 110
        );
        if (secondary) {
          engine.beams.push({
            x1: target.x,
            y1: target.y,
            x2: secondary.x,
            y2: secondary.y,
            color: '#7cd4e3',
            width: 3,
            life: 0.1,
            maxLife: 0.1
          });
          damageBalloon(engine, secondary, Math.ceil(stats.damage * 0.7), tw);
        }
      }
    } else if (def.projectile === 'sniper') {
      const isCrit = tw.level === 3 && Math.random() < 0.3;
      const dmg = isCrit ? stats.damage * 2 : stats.damage;
      engine.beams.push({
        x1: tw.x,
        y1: tw.y,
        x2: target.x,
        y2: target.y,
        color: isCrit ? '#e8c65a' : '#d7c2e8',
        width: isCrit ? 4 : 2.5,
        life: 0.14,
        maxLife: 0.14
      });
      if (isCrit) {
        engine.floatingTexts.push({
          x: target.x,
          y: target.y - 22,
          text: `CRIT ${dmg}`,
          color: '#e8c65a',
          life: 0.75,
          maxLife: 0.75
        });
      }
      damageBalloon(engine, target, dmg, tw);
    } else {
      const count = stats.multiShot || 1;
      const speed = def.projectile === 'rocket' ? 370 : def.projectile === 'bullet' ? 660 : 510;
      for (let s = 0; s < count; s++) {
        const spread = count === 1 ? 0 : (s - (count - 1) / 2) * 0.16;
        const a = tw.angle + spread;
        engine.projectiles.push({
          x: tw.x + Math.cos(a) * 16,
          y: tw.y + Math.sin(a) * 16,
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed,
          type: def.projectile,
          damage: stats.damage,
          pierceLeft: stats.pierce,
          splash: stats.splash,
          hitIds: new Set(),
          life: 1.4,
          sourceTower: tw
        });
      }
    }
  }

  // 4. Proyectiles y colisiones
  for (let i = engine.projectiles.length - 1; i >= 0; i--) {
    const p = engine.projectiles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;

    if (p.type === 'rocket' && Math.random() < 0.6) {
      engine.particles.push({
        x: p.x,
        y: p.y,
        vx: (Math.random() - 0.5) * 20,
        vy: (Math.random() - 0.5) * 20,
        life: 0.22,
        maxLife: 0.22,
        r: 3.5,
        color: '#bfc5bc'
      });
    }

    let remove = p.life <= 0 || p.x < -40 || p.x > CANVAS_W + 40 || p.y < -40 || p.y > CANVAS_H + 40;

    if (!remove) {
      for (const b of engine.balloons) {
        if (b.dead || p.hitIds.has(b.id)) continue;
        if (Math.hypot(b.x - p.x, b.y - p.y) <= b.radius + 9) {
          p.hitIds.add(b.id);
          if (p.splash > 0) {
            engine.shockwaves.push({
              x: p.x,
              y: p.y,
              r: 8,
              maxR: p.splash,
              color: '#d97a34',
              life: 0.3,
              maxLife: 0.3
            });
            spawnBurst(engine, p.x, p.y, '#d97a34', 14);
            playSfx(engine, () => v2Sound.playExplosion());
            for (const targetB of engine.balloons) {
              if (!targetB.dead && Math.hypot(targetB.x - p.x, targetB.y - p.y) <= p.splash + targetB.radius) {
                damageBalloon(engine, targetB, p.damage, p.sourceTower);
              }
            }
            remove = true;
            break;
          } else {
            damageBalloon(engine, b, p.damage, p.sourceTower);
            p.pierceLeft -= 1;
            if (p.pierceLeft <= 0) {
              remove = true;
              break;
            }
          }
        }
      }
    }

    if (remove) engine.projectiles.splice(i, 1);
  }

  // Limpiar globos muertos
  for (let i = engine.balloons.length - 1; i >= 0; i--) {
    if (engine.balloons[i].dead) engine.balloons.splice(i, 1);
  }

  // 5. Efectos visuales
  for (let i = engine.beams.length - 1; i >= 0; i--) {
    engine.beams[i].life -= dt;
    if (engine.beams[i].life <= 0) engine.beams.splice(i, 1);
  }

  for (let i = engine.shockwaves.length - 1; i >= 0; i--) {
    engine.shockwaves[i].life -= dt;
    if (engine.shockwaves[i].life <= 0) engine.shockwaves.splice(i, 1);
  }

  for (let i = engine.particles.length - 1; i >= 0; i--) {
    const pt = engine.particles[i];
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vx *= 0.94;
    pt.vy *= 0.94;
    pt.life -= dt;
    if (pt.life <= 0) engine.particles.splice(i, 1);
  }

  for (let i = engine.floatingTexts.length - 1; i >= 0; i--) {
    const ft = engine.floatingTexts[i];
    ft.y -= 34 * dt;
    ft.life -= dt;
    if (ft.life <= 0) engine.floatingTexts.splice(i, 1);
  }
}

/**
 * Dibuja una estrella vectorial limpia de 5 puntas en canvas (sin caracteres especiales)
 */
function drawVectorStar(ctx, cx, cy, outerR, innerR, fill, stroke) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = -Math.PI / 2 + (Math.PI * i) / 5;
    const sx = cx + Math.cos(angle) * r;
    const sy = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  }
  ctx.closePath();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  ctx.fillStyle = fill;
  ctx.fill();
}

/**
 * Renderiza el estado completo del motor en un Canvas 2D
 */
export function renderEngine(ctx, engine, sprites = {}, uiState = {}) {
  const { map, pathData, elapsed } = engine;

  ctx.save();
  if (engine.shakeTime > 0) {
    const mag = engine.shakeIntensity * (engine.shakeTime / 0.35);
    ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
  }

  // 1. Escenario selvático pre-renderizado en offscreen canvas + agua animada
  renderSceneryBase(ctx, map, pathData, elapsed);

  // Indicador direccional limpio en la entrada del camino
  const entry = samplePath(pathData, 32);
  ctx.save();
  ctx.translate(entry.x, entry.y);
  ctx.rotate(entry.angle);
  const pulse = 0.5 + 0.25 * Math.sin(elapsed * 3.2);
  ctx.fillStyle = `rgba(240, 224, 178, ${pulse})`;
  ctx.beginPath();
  ctx.moveTo(11, 0);
  ctx.lineTo(-5, -7);
  ctx.lineTo(-2, 0);
  ctx.lineTo(-5, 7);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 2. Círculo de rango del mono seleccionado
  if (uiState.selectedTowerId) {
    const sel = engine.towers.find((t) => t.id === uiState.selectedTowerId);
    if (sel) {
      const range = V2_MONKEYS[sel.type].levels[sel.level - 1].range;
      ctx.save();
      ctx.fillStyle = 'rgba(240, 232, 198, 0.12)';
      ctx.strokeStyle = 'rgba(240, 232, 198, 0.72)';
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(sel.x, sel.y, range, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  // 3. Preview de colocación (fantasma + rango válido/inválido en paleta natural)
  if (uiState.placingType && uiState.mousePos) {
    const { x, y } = uiState.mousePos;
    const def = V2_MONKEYS[uiState.placingType];
    const valid = canPlaceTowerAt(x, y, map, pathData, engine.towers);
    const range = def.levels[0].range;

    ctx.save();
    ctx.fillStyle = valid ? 'rgba(130, 176, 86, 0.20)' : 'rgba(209, 86, 78, 0.24)';
    ctx.strokeStyle = valid ? '#9ec466' : '#d9534f';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(x, y, range, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const spr = sprites[uiState.placingType];
    if (spr && spr.complete) {
      ctx.globalAlpha = valid ? 0.85 : 0.45;
      ctx.drawImage(spr, x - 24, y - 24, 48, 48);
    }
    ctx.restore();
  }

  // 4. Ondas de choque
  for (const s of engine.shockwaves) {
    const prog = 1 - s.life / s.maxLife;
    ctx.save();
    ctx.strokeStyle = s.color;
    ctx.globalAlpha = 1 - prog;
    ctx.lineWidth = 4 * (1 - prog) + 1;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r + (s.maxR - s.r) * prog, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 5. Rayos láser / francotirador
  for (const bm of engine.beams) {
    const alpha = bm.life / bm.maxLife;
    ctx.save();
    ctx.globalAlpha = alpha * 0.45;
    ctx.strokeStyle = bm.color;
    ctx.lineWidth = bm.width * 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(bm.x1, bm.y1);
    ctx.lineTo(bm.x2, bm.y2);
    ctx.stroke();

    ctx.globalAlpha = alpha;
    ctx.strokeStyle = '#fff9e6';
    ctx.lineWidth = bm.width * 0.65;
    ctx.beginPath();
    ctx.moveTo(bm.x1, bm.y1);
    ctx.lineTo(bm.x2, bm.y2);
    ctx.stroke();
    ctx.restore();
  }

  // 6. Globos
  for (const b of engine.balloons) {
    const bob = Math.sin(elapsed * 6 + b.bobPhase) * 3;
    const vis = getBalloonVisual(b.hp, b.isBoss, b.isMiniBoss);
    const spriteKey = b.isBoss
      ? 'balloon_boss'
      : b.isMiniBoss
        ? 'balloon_miniboss'
        : `balloon_${Math.max(1, Math.min(10, Math.ceil(b.hp)))}`;
    const sprite = sprites[spriteKey];

    // Sombra
    ctx.fillStyle = 'rgba(10, 20, 8, 0.30)';
    ctx.beginPath();
    ctx.ellipse(b.x, b.y + b.radius * 0.85, b.radius * 0.72, b.radius * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Estela sutil para globos rápidos
    if (b.isFast) {
      ctx.strokeStyle = 'rgba(232, 240, 224, 0.42)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(b.x, b.y + bob, b.radius + 3, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Anillo blindado para mini-jefes y jefes
    if (b.isBoss || b.isMiniBoss) {
      ctx.strokeStyle = b.isBoss ? '#c9362b' : '#d98a2b';
      ctx.lineWidth = b.isBoss ? 3 : 2.2;
      ctx.beginPath();
      ctx.arc(b.x, b.y + bob, b.radius + 2.5, 0, Math.PI * 2);
      ctx.stroke();
    }

    const size = b.radius * 2.1;
    if (sprite && sprite.complete && sprite.naturalWidth > 0) {
      ctx.save();
      if (b.hitFlash > 0) ctx.filter = 'brightness(1.85)';
      if (b.isBoss || b.isMiniBoss) {
        const aspect = sprite.naturalWidth / sprite.naturalHeight;
        const drawH = b.radius * 2.95;
        const drawW = drawH * aspect;
        ctx.drawImage(sprite, b.x - drawW / 2, b.y - drawH * 0.42 + bob, drawW, drawH);
      } else {
        ctx.drawImage(sprite, b.x - size / 2, b.y - size / 2 + bob, size, size);
      }
      ctx.restore();
    } else {
      ctx.fillStyle = vis.color;
      ctx.beginPath();
      ctx.arc(b.x, b.y + bob, b.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // Barra de vida para globos resistentes, mini-jefes y jefes
    if (b.maxHp >= 6 || b.isBoss || b.isMiniBoss) {
      const bw = b.isBoss ? 54 : b.isMiniBoss ? 42 : 28;
      const bh = b.isBoss ? 6 : b.isMiniBoss ? 5 : 4;
      const ratio = Math.max(0, b.hp / b.maxHp);
      ctx.fillStyle = 'rgba(12, 20, 10, 0.72)';
      ctx.fillRect(b.x - bw / 2, b.y - b.radius - 11 + bob, bw, bh);
      ctx.fillStyle = b.isBoss ? '#c9362b' : b.isMiniBoss ? '#d98a2b' : '#76a84a';
      ctx.fillRect(b.x - bw / 2, b.y - b.radius - 11 + bob, bw * ratio, bh);
    }
  }

  // 7. Torres (Monos)
  for (const tw of engine.towers) {
    const def = V2_MONKEYS[tw.type];
    const isSelected = uiState.selectedTowerId === tw.id;

    // Base / sombra
    ctx.fillStyle = isSelected ? 'rgba(232, 198, 90, 0.34)' : 'rgba(10, 20, 8, 0.32)';
    ctx.beginPath();
    ctx.ellipse(tw.x, tw.y + 18, 20, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Aura sutil de nivel
    if (tw.level >= 2) {
      ctx.strokeStyle = tw.level === 3 ? '#e8c65a' : '#9ec466';
      ctx.lineWidth = tw.level === 3 ? 2.5 : 1.8;
      ctx.beginPath();
      ctx.arc(tw.x, tw.y + 2, 23, 0, Math.PI * 2);
      ctx.stroke();
    }

    const spr = sprites[tw.type];
    const popScale = 1 + tw.placeAnim * 0.22;
    const rx = -Math.cos(tw.angle) * tw.recoil * 5;
    const ry = -Math.sin(tw.angle) * tw.recoil * 5;

    ctx.save();
    ctx.translate(tw.x + rx, tw.y + ry);
    ctx.scale(Math.cos(tw.angle) < 0 ? -popScale : popScale, popScale);
    if (spr && spr.complete) {
      ctx.drawImage(spr, -25, -25, 50, 50);
    } else {
      ctx.fillStyle = def.color;
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Estrellas vectoriales limpias de nivel (sin caracteres Unicode)
    const starSpacing = 11;
    const startX = tw.x - ((tw.level - 1) * starSpacing) / 2;
    const starY = tw.y + 27;
    const starFill = tw.level === 3 ? '#e8c65a' : '#efe3a8';
    for (let s = 0; s < tw.level; s++) {
      drawVectorStar(ctx, startX + s * starSpacing, starY, 5, 2.3, starFill, 'rgba(18, 26, 12, 0.85)');
    }
  }

  // 8. Proyectiles
  for (const p of engine.projectiles) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(Math.atan2(p.vy, p.vx));
    if (p.type === 'rocket') {
      ctx.fillStyle = '#d96b27';
      ctx.fillRect(-9, -3.5, 16, 7);
      ctx.fillStyle = '#b8322a';
      ctx.beginPath();
      ctx.moveTo(7, -3.5);
      ctx.lineTo(12, 0);
      ctx.lineTo(7, 3.5);
      ctx.fill();
      ctx.fillStyle = '#f0dc8a';
      ctx.fillRect(-13, -2, 5, 4);
    } else if (p.type === 'arrow') {
      ctx.strokeStyle = '#efe0bc';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-9, 0);
      ctx.lineTo(9, 0);
      ctx.stroke();
      ctx.fillStyle = '#7ba652';
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(4, -3.5);
      ctx.lineTo(4, 3.5);
      ctx.fill();
    } else if (p.type === 'bullet') {
      ctx.fillStyle = '#e8c65a';
      ctx.fillRect(-6, -2, 12, 4);
    } else {
      ctx.fillStyle = '#f7f2e4';
      ctx.beginPath();
      ctx.moveTo(8, 0);
      ctx.lineTo(-5, -3);
      ctx.lineTo(-5, 3);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // 9. Partículas
  for (const pt of engine.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 10. Capa ambiental sutil en primer plano (hojas, motas de luz y rayos de sol)
  renderSceneryForeground(ctx, map, elapsed);

  // 11. Textos flotantes (limpios, cero emoticonos)
  ctx.textAlign = 'center';
  for (const ft of engine.floatingTexts) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
    ctx.font = '800 14px Montserrat, sans-serif';
    ctx.strokeStyle = 'rgba(12, 20, 10, 0.85)';
    ctx.lineWidth = 3.5;
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }
  ctx.textAlign = 'left';

  // 12. Banner de nueva ronda / hito (sin emoticonos, con estrellas vectoriales)
  if (engine.bannerTimer > 0) {
    const alpha = Math.min(1, engine.bannerTimer * 1.4);
    const hasSub = Boolean(engine.bannerSubtext);
    const bw = 410;
    const bh = hasSub ? 66 : 52;
    const bx = (CANVAS_W - bw) / 2;
    const by = 20;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(18, 32, 16, 0.88)';
    ctx.strokeStyle = engine.bannerAccent || '#e6c25e';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 12);
    ctx.fill();
    ctx.stroke();

    // Estrellas vectoriales decorativas en los laterales del banner
    drawVectorStar(ctx, bx + 24, by + bh / 2, 7, 3.2, engine.bannerAccent || '#e6c25e', null);
    drawVectorStar(ctx, bx + bw - 24, by + bh / 2, 7, 3.2, engine.bannerAccent || '#e6c25e', null);

    ctx.font = '800 20px Montserrat, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f3e7b8';
    ctx.fillText(engine.bannerText, CANVAS_W / 2, hasSub ? by + 30 : by + 33);

    if (hasSub) {
      ctx.font = '600 12px Montserrat, sans-serif';
      ctx.fillStyle = '#cdd6be';
      ctx.fillText(engine.bannerSubtext, CANVAS_W / 2, by + 51);
    }
    ctx.restore();
  }

  ctx.restore();
}
