import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BALLOON_SPRITES,
  CANVAS_H,
  CANVAS_W,
  MONKEY_ORDER,
  TARGET_MODES,
  V2_MONKEYS,
  saveMapRecord,
  saveRankingEntry
} from './v2Data';
import {
  addTowerToEngine,
  createInitialEngineState,
  renderEngine,
  sellTowerInEngine,
  startNextRound,
  stepEngine,
  upgradeTowerInEngine
} from './v2Engine';
import { v2Sound } from './v2Sound';
import { cargarConfiguracion, guardarConfiguracion } from '../utils/funciones';
import {
  BackIcon,
  BalloonIcon,
  CheckIcon,
  CloseIcon,
  CoinIcon,
  HeartIcon,
  InfinityIcon,
  PauseIcon,
  PlayIcon,
  RestartIcon,
  SellIcon,
  SpeedIcon,
  StarIcon,
  SwitchIcon,
  TargetIcon,
  TrophyIcon,
  UpgradeIcon,
  VolumeOffIcon,
  VolumeOnIcon,
  WaveIcon
} from './V2Icons';

export function V2Game({ map, difficulty, onExitToLevels, onExitToMenu, onRankingSaved }) {
  const navigate = useNavigate();
  const canvasRef = useRef(null);
  const engineRef = useRef(null);
  const spritesRef = useRef({});
  const lastMilestoneRef = useRef(0);

  const [hud, setHud] = useState({
    round: 0,
    lives: difficulty.vidas,
    maxLives: difficulty.vidas,
    coins: difficulty.monedas,
    score: 0,
    pops: 0,
    towersCount: 0,
    waveActive: false,
    autoNextRound: true,
    gameOver: false
  });

  const [placingType, setPlacingType] = useState(null);
  const [selectedTowerId, setSelectedTowerId] = useState(null);
  const [selectedTowerSnapshot, setSelectedTowerSnapshot] = useState(null);
  const [speedMult, setSpeedMult] = useState(1);
  const [paused, setPaused] = useState(false);
  const [confirmRestart, setConfirmRestart] = useState(false);
  const [isMobileView, setIsMobileView] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(pointer: coarse)').matches || window.innerWidth <= 920
      : false
  );
  const [muted, setMuted] = useState(() => {
    const cfg = cargarConfiguracion();
    const initialMuted = Boolean(cfg.efectos);
    v2Sound.setMuted(initialMuted);
    return initialMuted;
  });
  const [playerName, setPlayerName] = useState('Jugador');
  const [scoreSaved, setScoreSaved] = useState(false);
  const [milestoneNotice, setMilestoneNotice] = useState(null);

  const mousePosRef = useRef(null);
  const uiStateRef = useRef({
    placingType: null,
    selectedTowerId: null,
    speedMult: 1,
    paused: false,
    confirmRestart: false
  });

  useEffect(() => {
    const updateMobile = () => {
      setIsMobileView(
        window.matchMedia('(pointer: coarse)').matches || window.innerWidth <= 920
      );
    };
    window.addEventListener('resize', updateMobile);
    return () => window.removeEventListener('resize', updateMobile);
  }, []);

  useEffect(() => {
    uiStateRef.current.placingType = placingType;
    uiStateRef.current.selectedTowerId = selectedTowerId;
    uiStateRef.current.speedMult = speedMult;
    uiStateRef.current.paused = paused;
    uiStateRef.current.confirmRestart = confirmRestart;
  }, [placingType, selectedTowerId, speedMult, paused, confirmRestart]);

  // Precargar sprites reales del proyecto
  useEffect(() => {
    const cache = {};
    MONKEY_ORDER.forEach((id) => {
      const img = new Image();
      img.src = V2_MONKEYS[id].imagen;
      cache[id] = img;
    });
    Object.entries(BALLOON_SPRITES).forEach(([k, val]) => {
      const img = new Image();
      img.src = val.img;
      cache[`balloon_${k}`] = img;
    });
    spritesRef.current = cache;
  }, []);

  const syncHudFromEngine = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;

    // Garantizar modo 100% infinito sin bloqueo en ronda 30
    if (eng.victoryReached && !eng.victoryDismissed) {
      eng.victoryDismissed = true;
    }

    // Aviso no intrusivo de hito cada 10 rondas completadas
    if (!eng.waveActive && eng.round >= 10 && eng.round % 10 === 0 && eng.round > lastMilestoneRef.current) {
      lastMilestoneRef.current = eng.round;
      setMilestoneNotice(eng.round);
      saveMapRecord(map.id, eng.round, eng.round >= 30);
    }

    setHud({
      round: eng.round,
      lives: eng.lives,
      maxLives: eng.maxLives,
      coins: eng.coins,
      score: eng.score,
      pops: eng.pops,
      towersCount: eng.towers.length,
      waveActive: eng.waveActive,
      autoNextRound: eng.autoNextRound,
      gameOver: eng.gameOver
    });

    const selId = uiStateRef.current.selectedTowerId;
    if (selId) {
      const tw = eng.towers.find((t) => t.id === selId);
      setSelectedTowerSnapshot(tw ? { ...tw } : null);
    } else {
      setSelectedTowerSnapshot(null);
    }
  }, [map.id]);

  // Ocultar aviso de hito tras unos segundos
  useEffect(() => {
    if (!milestoneNotice) return;
    const t = setTimeout(() => setMilestoneNotice(null), 5000);
    return () => clearTimeout(t);
  }, [milestoneNotice]);

  const initMatch = useCallback(() => {
    const freshEngine = createInitialEngineState(map, difficulty);
    engineRef.current = freshEngine;
    lastMilestoneRef.current = 0;
    uiStateRef.current.placingType = null;
    uiStateRef.current.selectedTowerId = null;
    uiStateRef.current.paused = false;
    uiStateRef.current.confirmRestart = false;
    uiStateRef.current.speedMult = 1;
    setMilestoneNotice(null);
    setPlacingType(null);
    setSelectedTowerId(null);
    setSelectedTowerSnapshot(null);
    setPaused(false);
    setConfirmRestart(false);
    setSpeedMult(1);
    setScoreSaved(false);
    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      renderEngine(ctx, freshEngine, spritesRef.current, {
        placingType: null,
        selectedTowerId: null,
        mousePos: null
      });
    }
    syncHudFromEngine();
  }, [map, difficulty, syncHudFromEngine]);

  // Inicializar partida y loop de 60 FPS
  useEffect(() => {
    initMatch();
    if (canvasRef.current && engineRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      renderEngine(ctx, engineRef.current, spritesRef.current, {
        placingType: uiStateRef.current.placingType,
        selectedTowerId: uiStateRef.current.selectedTowerId,
        mousePos: mousePosRef.current
      });
    }
    let animId;
    let lastTime = performance.now();
    let hudAccum = 0;

    const frame = (now) => {
      const rawDt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const eng = engineRef.current;
      if (eng) {
        if (eng.victoryReached && !eng.victoryDismissed) {
          eng.victoryDismissed = true;
        }

        if (!uiStateRef.current.paused && !uiStateRef.current.confirmRestart && !eng.gameOver) {
          const steps = uiStateRef.current.speedMult;
          for (let s = 0; s < steps; s++) {
            stepEngine(eng, rawDt);
            if (eng.victoryReached && !eng.victoryDismissed) {
              eng.victoryDismissed = true;
            }
            if (eng.gameOver) break;
          }
        }

        const canvas = canvasRef.current;
        if (canvas) {
          const ctx = canvas.getContext('2d');
          renderEngine(ctx, eng, spritesRef.current, {
            placingType: uiStateRef.current.placingType,
            selectedTowerId: uiStateRef.current.selectedTowerId,
            mousePos: mousePosRef.current
          });
        }

        hudAccum += rawDt;
        if (hudAccum >= 0.1 || eng.gameOver) {
          hudAccum = 0;
          syncHudFromEngine();
        }
      }

      animId = requestAnimationFrame(frame);
    };

    animId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(animId);
  }, [initMatch, syncHudFromEngine]);

  // Guardar récord de mapa cuando acaba la partida
  useEffect(() => {
    if (hud.round > 0 && hud.gameOver) {
      saveMapRecord(map.id, hud.round, hud.round >= 30);
    }
  }, [hud.gameOver, hud.round, map.id]);

  // Atajos de teclado
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.target.tagName === 'INPUT') return;
      if (e.key === 'Escape') {
        setPlacingType(null);
        setSelectedTowerId(null);
      } else if (e.key === ' ') {
        e.preventDefault();
        setPaused((p) => !p);
      } else if (e.key >= '1' && e.key <= '6') {
        const idx = parseInt(e.key, 10) - 1;
        const mId = MONKEY_ORDER[idx];
        const eng = engineRef.current;
        if (eng && eng.coins >= V2_MONKEYS[mId].precio) {
          setSelectedTowerId(null);
          setPlacingType((prev) => (prev === mId ? null : mId));
        }
      } else if (e.key.toLowerCase() === 'u' && uiStateRef.current.selectedTowerId) {
        if (engineRef.current) {
          upgradeTowerInEngine(engineRef.current, uiStateRef.current.selectedTowerId);
          syncHudFromEngine();
        }
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && uiStateRef.current.selectedTowerId) {
        if (engineRef.current) {
          sellTowerInEngine(engineRef.current, uiStateRef.current.selectedTowerId);
          setSelectedTowerId(null);
          syncHudFromEngine();
        }
      } else if (e.key.toLowerCase() === 'f') {
        setSpeedMult((s) => (s === 1 ? 2 : s === 2 ? 3 : 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [syncHudFromEngine]);

  const getCanvasCoords = (clientX, clientY) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * CANVAS_W,
      y: ((clientY - rect.top) / rect.height) * CANVAS_H
    };
  };

  const handleCanvasPointerMove = (e) => {
    mousePosRef.current = getCanvasCoords(e.clientX, e.clientY);
  };

  const handleCanvasPointerLeave = () => {
    mousePosRef.current = null;
  };

  const handleCanvasClick = (e) => {
    const eng = engineRef.current;
    if (!eng || eng.gameOver) return;
    const coords = getCanvasCoords(e.clientX, e.clientY);
    if (!coords) return;

    if (placingType) {
      const placed = addTowerToEngine(eng, placingType, coords.x, coords.y);
      if (placed) {
        setPlacingType(null);
        setSelectedTowerId(placed.id);
        syncHudFromEngine();
      }
      return;
    }

    let hitTower = null;
    for (const tw of eng.towers) {
      if (Math.hypot(tw.x - coords.x, tw.y - coords.y) <= 28) {
        hitTower = tw;
        break;
      }
    }
    setSelectedTowerId(hitTower ? hitTower.id : null);
    setSelectedTowerSnapshot(hitTower ? { ...hitTower } : null);
  };

  const handleContextMenu = (e) => {
    e.preventDefault();
    setPlacingType(null);
    setSelectedTowerId(null);
  };

  const handleStartWave = () => {
    if (!engineRef.current) return;
    startNextRound(engineRef.current, engineRef.current.round > 0);
    syncHudFromEngine();
  };

  const handleToggleAuto = () => {
    if (!engineRef.current) return;
    engineRef.current.autoNextRound = !engineRef.current.autoNextRound;
    syncHudFromEngine();
  };

  const handleToggleMute = () => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    v2Sound.setMuted(nextMuted);

    // Sincronizar también la música de fondo gestionada por UIContext
    const cfg = cargarConfiguracion();
    const nextVolumen = !nextMuted && (!cfg.volumen || Number(cfg.volumen) <= 0) ? 70 : (cfg.volumen ?? 70);
    guardarConfiguracion(nextVolumen, nextMuted, cfg.lenguaje || 'es');
    window.dispatchEvent(
      new CustomEvent('configuracionActualizada', {
        detail: { volumen: nextVolumen, efectos: nextMuted }
      })
    );
  };

  const handleUpgradeSelected = () => {
    if (!engineRef.current || !selectedTowerId) return;
    upgradeTowerInEngine(engineRef.current, selectedTowerId);
    syncHudFromEngine();
  };

  const handleSellSelected = () => {
    if (!engineRef.current || !selectedTowerId) return;
    sellTowerInEngine(engineRef.current, selectedTowerId);
    setSelectedTowerId(null);
    syncHudFromEngine();
  };

  const handleCycleTargetMode = (modeId) => {
    if (!engineRef.current || !selectedTowerId) return;
    const tw = engineRef.current.towers.find((t) => t.id === selectedTowerId);
    if (tw) {
      tw.targetMode = modeId;
      syncHudFromEngine();
    }
  };

  const handleSaveScore = () => {
    const cleanName = playerName.trim() || 'Jugador';
    saveRankingEntry({
      nombre: cleanName,
      mapa: map.nombre,
      dificultad: difficulty.nombre,
      ronda: hud.round,
      pops: hud.pops,
      puntuacion: hud.score
    });
    saveMapRecord(map.id, hud.round, hud.round >= 30);
    setScoreSaved(true);
    if (onRankingSaved) onRankingSaved();
  };

  const selectedDef = selectedTowerSnapshot ? V2_MONKEYS[selectedTowerSnapshot.type] : null;
  const selectedStats = selectedDef ? selectedDef.levels[selectedTowerSnapshot.level - 1] : null;
  const nextStats =
    selectedDef && selectedTowerSnapshot.level < 3
      ? selectedDef.levels[selectedTowerSnapshot.level]
      : null;
  const placingDef = placingType ? V2_MONKEYS[placingType] : null;

  return (
    <div className="v2-game-layout">
      {/* BARRA SUPERIOR COMPACTA HUD + CONTROLES */}
      <header className="v2-hud">
        <div className="v2-hud-group">
          <button type="button" className="v2-icon-btn" onClick={onExitToLevels} title="Volver a mapas">
            <BackIcon size={15} />
            <span>Mapas</span>
          </button>
          <div className="v2-map-pill">
            <strong>{map.nombre}</strong>
            <span className={`v2-diff-tag is-${difficulty.id}`}>{difficulty.nombre}</span>
          </div>
        </div>

        <div className="v2-hud-stats">
          <div className="v2-stat-chip v2-stat-lives" title="Vidas restantes">
            <HeartIcon size={15} />
            <strong>{hud.lives}</strong>
          </div>
          <div className="v2-stat-chip v2-stat-coins" title="Monedas disponibles">
            <CoinIcon size={15} />
            <strong>{hud.coins}</strong>
          </div>
          <div className="v2-stat-chip v2-stat-round" title="Ronda actual (Modo Infinito)">
            <WaveIcon size={15} />
            <strong>Ronda {hud.round}</strong>
            <InfinityIcon size={14} className="v2-infinity-inline" />
          </div>
          <div className="v2-stat-chip v2-stat-score" title="Puntuación">
            <StarIcon size={15} />
            <strong>{hud.score}</strong>
          </div>
        </div>

        <div className="v2-hud-group">
          {!hud.waveActive && !hud.gameOver && (
            <button type="button" className="v2-wave-btn" onClick={handleStartWave}>
              <PlayIcon size={14} />
              <span>{hud.round === 0 ? 'Iniciar Ronda 1' : `Ronda ${hud.round + 1}`}</span>
            </button>
          )}
          <button
            type="button"
            className={`v2-icon-btn ${hud.autoNextRound ? 'is-active' : ''}`}
            onClick={handleToggleAuto}
            title="Inicio automático de rondas"
          >
            <span>Auto: {hud.autoNextRound ? 'ON' : 'OFF'}</span>
          </button>
          <button
            type="button"
            className={`v2-icon-btn ${speedMult > 1 ? 'is-active' : ''}`}
            onClick={() => setSpeedMult((s) => (s === 1 ? 2 : s === 2 ? 3 : 1))}
            title="Velocidad de juego (Tecla F)"
          >
            <SpeedIcon size={15} />
            <span>{speedMult}x</span>
          </button>
          <button
            type="button"
            className={`v2-icon-btn ${paused ? 'is-warn' : ''}`}
            onClick={() => setPaused((p) => !p)}
            title="Pausar o reanudar (Espacio)"
            aria-label={paused ? 'Reanudar' : 'Pausar'}
          >
            {paused ? <PlayIcon size={15} /> : <PauseIcon size={15} />}
          </button>
          <button
            type="button"
            className={`v2-icon-btn ${muted ? 'is-warn' : ''}`}
            onClick={handleToggleMute}
            title={muted ? 'Activar sonido' : 'Silenciar sonido'}
            aria-label={muted ? 'Activar sonido' : 'Silenciar sonido'}
          >
            {muted ? <VolumeOffIcon size={15} /> : <VolumeOnIcon size={15} />}
          </button>
          <button
            type="button"
            className="v2-icon-btn"
            onClick={() => setConfirmRestart(true)}
            title="Reiniciar partida"
            aria-label="Reiniciar partida"
          >
            <RestartIcon size={15} />
          </button>
          <button
            type="button"
            className="v2-icon-btn v2-switch-btn"
            onClick={() => navigate('/')}
            title="Cambiar de versión"
          >
            <SwitchIcon size={15} />
            <span>Versión</span>
          </button>
        </div>
      </header>

      {/* ÁREA PRINCIPAL 2 COLUMNAS: CANVAS 100% LIBRE + PANEL TÁCTICO FIJO */}
      <div className="v2-main-grid">
        <main className="v2-canvas-stage">
          <div className="v2-canvas-frame">
            <canvas
              ref={canvasRef}
              width={CANVAS_W}
              height={CANVAS_H}
              className={`v2-canvas ${placingType ? 'is-placing' : ''}`}
              onPointerMove={handleCanvasPointerMove}
              onPointerLeave={handleCanvasPointerLeave}
              onClick={handleCanvasClick}
              onContextMenu={handleContextMenu}
            />

            {/* MODAL DE PAUSA */}
            {paused && !confirmRestart && !hud.gameOver && (
              <div className="v2-overlay">
                <div className="v2-modal">
                  <h2>Juego en Pausa</h2>
                  <p>
                    {isMobileView
                      ? 'Usa los botones superiores para ajustar la velocidad, silenciar el sonido o reiniciar.'
                      : 'Atajos: Teclas 1-6 (monos) · F (velocidad) · U (mejorar) · Espacio (pausa)'}
                  </p>
                  <div className="v2-modal-actions">
                    <button type="button" className="v2-btn-primary" onClick={() => setPaused(false)}>
                      <PlayIcon size={15} />
                      <span>Reanudar</span>
                    </button>
                    <button type="button" className="v2-btn-ghost" onClick={onExitToLevels}>
                      <BackIcon size={15} />
                      <span>Cambiar Mapa</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* MODAL DE CONFIRMACIÓN DE REINICIO */}
            {confirmRestart && !hud.gameOver && (
              <div className="v2-overlay">
                <div className="v2-modal">
                  <h2>¿Reiniciar la partida?</h2>
                  <p>Se perderá el progreso actual de {map.nombre} y volverás a empezar desde la Ronda 0.</p>
                  <div className="v2-modal-actions">
                    <button type="button" className="v2-btn-ghost" onClick={() => setConfirmRestart(false)}>
                      <span>Cancelar</span>
                    </button>
                    <button type="button" className="v2-btn-secondary" onClick={initMatch}>
                      <RestartIcon size={15} />
                      <span>Sí, reiniciar</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* MODAL DE FIN DE PARTIDA */}
            {hud.gameOver && (
              <div className="v2-overlay">
                <div className="v2-modal v2-modal-gameover">
                  <h2>Fin de la Partida</h2>
                  <p>Los globos invadieron la selva en la ronda {hud.round}.</p>
                  <div className="v2-end-stats">
                    <div>
                      <span>Ronda</span>
                      <strong>{hud.round}</strong>
                    </div>
                    <div>
                      <span>Puntuación</span>
                      <strong>{hud.score}</strong>
                    </div>
                    <div>
                      <span>Explotados</span>
                      <strong>{hud.pops}</strong>
                    </div>
                  </div>
                  {!scoreSaved ? (
                    <div className="v2-save-score">
                      <input
                        type="text"
                        maxLength={18}
                        value={playerName}
                        onChange={(e) => setPlayerName(e.target.value)}
                        placeholder="Tu nombre para el Ranking"
                      />
                      <button type="button" className="v2-btn-primary" onClick={handleSaveScore}>
                        Guardar
                      </button>
                    </div>
                  ) : (
                    <p className="v2-saved-ok">
                      <CheckIcon size={15} />
                      <span>Puntuación guardada en el Ranking</span>
                    </p>
                  )}
                  <div className="v2-modal-actions">
                    <button type="button" className="v2-btn-primary" onClick={initMatch}>
                      <RestartIcon size={15} />
                      <span>Jugar de nuevo</span>
                    </button>
                    <button type="button" className="v2-btn-secondary" onClick={onExitToLevels}>
                      <span>Mapas</span>
                    </button>
                    <button type="button" className="v2-btn-ghost" onClick={onExitToMenu}>
                      <span>Menú V2</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </main>

        {/* PANEL LATERAL DERECHO FIJO DE MADERA OSCURA */}
        <aside className="v2-tactical-panel">
          {/* ZONA SUPERIOR: INSPECTOR DEL MONO O GUÍA TÁCTICA */}
          <section className="v2-panel-section v2-inspector-zone">
            {milestoneNotice && (
              <div className="v2-milestone-toast">
                <TrophyIcon size={15} />
                <span>Hito superado: Ronda {milestoneNotice}</span>
              </div>
            )}

            {selectedTowerSnapshot && selectedDef && selectedStats ? (
              <div className="v2-inspector-card">
                <div className="v2-inspector-head">
                  <img src={selectedDef.imagen} alt={selectedDef.nombre} />
                  <div className="v2-inspector-title">
                    <h3>{selectedDef.nombre}</h3>
                    <span className="v2-inspector-lvl">
                      Nv.{selectedTowerSnapshot.level}/3 · {selectedStats.title}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="v2-inspector-close"
                    onClick={() => setSelectedTowerId(null)}
                    aria-label="Cerrar inspector"
                    title="Cerrar"
                  >
                    <CloseIcon size={14} />
                  </button>
                </div>

                <div className="v2-inspector-stats">
                  <div>
                    <span>Daño</span>
                    <strong>{selectedStats.damage}</strong>
                  </div>
                  <div>
                    <span>Rango</span>
                    <strong>{selectedStats.range}</strong>
                  </div>
                  <div>
                    <span>Cadencia</span>
                    <strong>{selectedStats.fireRate}/s</strong>
                  </div>
                  <div>
                    <span>Pops</span>
                    <strong>{selectedTowerSnapshot.pops}</strong>
                  </div>
                </div>

                <div className="v2-target-row">
                  <span className="v2-target-label">
                    <TargetIcon size={13} />
                    <span>Prioridad de objetivo</span>
                  </span>
                  <div className="v2-target-pills">
                    {TARGET_MODES.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        className={`v2-target-pill ${selectedTowerSnapshot.targetMode === m.id ? 'active' : ''}`}
                        onClick={() => handleCycleTargetMode(m.id)}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="v2-inspector-actions">
                  {nextStats ? (
                    <button
                      type="button"
                      className="v2-upgrade-btn"
                      disabled={hud.coins < selectedStats.upgradeCost}
                      onClick={handleUpgradeSelected}
                    >
                      <span className="v2-btn-inline">
                        <UpgradeIcon size={14} />
                        <span>
                          Mejorar a Nv.{selectedTowerSnapshot.level + 1} ({selectedStats.upgradeCost})
                        </span>
                        <CoinIcon size={13} />
                      </span>
                      <small>
                        {nextStats.title} · Daño {nextStats.damage} · Rango {nextStats.range}
                      </small>
                    </button>
                  ) : (
                    <div className="v2-max-badge">
                      <StarIcon size={14} />
                      <span>NIVEL MÁXIMO</span>
                    </div>
                  )}

                  <button type="button" className="v2-sell-btn" onClick={handleSellSelected}>
                    <SellIcon size={14} />
                    <span>Vender (+{Math.round(selectedTowerSnapshot.totalInvested * 0.72)})</span>
                    <CoinIcon size={13} />
                  </button>
                </div>
              </div>
            ) : placingDef ? (
              <div className="v2-placing-card">
                <div className="v2-inspector-head">
                  <img src={placingDef.imagen} alt={placingDef.nombre} />
                  <div className="v2-inspector-title">
                    <h3>{placingDef.nombre}</h3>
                    <span className="v2-inspector-lvl">{placingDef.rol}</span>
                  </div>
                  <button
                    type="button"
                    className="v2-inspector-close"
                    onClick={() => setPlacingType(null)}
                    aria-label="Cancelar colocación"
                    title="Cancelar (Esc)"
                  >
                    <CloseIcon size={14} />
                  </button>
                </div>
                <p className="v2-placing-desc">
                  {isMobileView
                    ? 'Toca una zona verde del mapa para desplegarlo. Pulsa la X para cancelar.'
                    : 'Haz clic en una zona verde del mapa para desplegarlo. Clic derecho o Esc para cancelar.'}
                </p>
                <div className="v2-inspector-stats v2-stats-3">
                  <div>
                    <span>Daño</span>
                    <strong>{placingDef.levels[0].damage}</strong>
                  </div>
                  <div>
                    <span>Rango</span>
                    <strong>{placingDef.levels[0].range}</strong>
                  </div>
                  <div>
                    <span>Coste</span>
                    <strong>{placingDef.precio}</strong>
                  </div>
                </div>
              </div>
            ) : (
              <div className="v2-tactical-guide">
                <div className="v2-panel-header">
                  <h4>Estado Táctico</h4>
                  <span className="v2-endless-chip">
                    <InfinityIcon size={12} />
                    <span>Modo Infinito</span>
                  </span>
                </div>

                <div className="v2-guide-metrics">
                  <div>
                    <span>Defensores</span>
                    <strong>{hud.towersCount}</strong>
                  </div>
                  <div>
                    <span>Explotados</span>
                    <strong>
                      <BalloonIcon size={13} />
                      {hud.pops}
                    </strong>
                  </div>
                </div>

                <p className="v2-guide-tip">
                  {hud.round === 0
                    ? isMobileView
                      ? 'Toca un mono en la tienda y colócalo sobre el césped; luego pulsa Iniciar Ronda 1.'
                      : 'Despliega tus primeros monos desde la tienda inferior y pulsa Iniciar Ronda 1.'
                    : isMobileView
                      ? 'Toca cualquier mono colocado en el mapa para mejorarlo o cambiar su prioridad de objetivo.'
                      : 'Selecciona cualquier mono en el mapa para mejorar su nivel o ajustar su prioridad de objetivo.'}
                </p>

                {!isMobileView && (
                  <div className="v2-shortcuts-list">
                    <span><strong>1-6</strong> Seleccionar mono</span>
                    <span><strong>U</strong> Mejorar</span>
                    <span><strong>F</strong> Velocidad</span>
                    <span><strong>Espacio</strong> Pausa</span>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* ZONA INFERIOR: TIENDA 2x3 COMPACTA */}
          <section className="v2-panel-section v2-shop-zone">
            <div className="v2-panel-header">
              <h4>Tienda de Monos</h4>
              <span className="v2-shop-balance">
                <CoinIcon size={13} />
                <strong>{hud.coins}</strong>
              </span>
            </div>

            <div className="v2-shop-grid">
              {MONKEY_ORDER.map((id, idx) => {
                const m = V2_MONKEYS[id];
                const affordable = hud.coins >= m.precio;
                const active = placingType === id;
                return (
                  <button
                    key={id}
                    type="button"
                    className={`v2-shop-card ${active ? 'is-selected' : ''} ${!affordable ? 'is-locked' : ''}`}
                    disabled={!affordable}
                    onClick={() => {
                      setSelectedTowerId(null);
                      setPlacingType((prev) => (prev === id ? null : id));
                    }}
                    title={`${m.nombre} (${m.rol}): ${m.descripcion}`}
                  >
                    <span className="v2-hotkey">{idx + 1}</span>
                    <img src={m.imagen} alt={m.nombre} />
                    <strong className="v2-shop-name">{m.nombre.replace('Mono ', '')}</strong>
                    <span className="v2-shop-role">{m.rol}</span>
                    <span className="v2-shop-price">
                      <CoinIcon size={12} />
                      {m.precio}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}

export default V2Game;
