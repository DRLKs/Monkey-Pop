import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import monoAncianoPrincipio from '../assets/images/tutorial/monoAncianoPrincipio.webp';
import monoAncianoApunta from '../assets/images/tutorial/monoAncianoApunta.webp';
import monoAncianoFinal from '../assets/images/tutorial/monoAncianoFinal.webp';
import {
  BALLOON_SPRITES,
  CANVAS_H,
  CANVAS_W,
  DIFFICULTIES,
  MONKEY_ORDER,
  V2_MAPS,
  V2_MONKEYS
} from './v2Data';
import {
  addTowerToEngine,
  createInitialEngineState,
  renderEngine,
  startNextRound,
  stepEngine,
  upgradeTowerInEngine
} from './v2Engine';
import {
  ArrowRightIcon,
  BackIcon,
  BookIcon,
  CheckIcon,
  CoinIcon,
  HeartIcon,
  PlayIcon,
  RestartIcon,
  SpeedIcon,
  SwitchIcon,
  UpgradeIcon
} from './V2Icons';

const TUTORIAL_DIFFICULTY = {
  ...DIFFICULTIES.facil,
  nombre: 'Práctica',
  vidas: 100,
  monedas: 520
};

const getStepsMeta = (isMobile) => [
  {
    id: 1,
    short: 'Colocar Mono Básico',
    title: 'Paso 1: Despliega tu primer defensor',
    dialog: isMobile
      ? 'Bienvenido a la selva, aprendiz. Toca el Mono Básico aquí abajo y después toca cualquier zona verde cercana al camino para colocarlo.'
      : 'Bienvenido a la selva, aprendiz. Selecciona el Mono Básico aquí abajo y haz clic en cualquier zona verde cercana al camino para colocarlo.',
    tip: 'Evita colocar torres sobre el camino de tierra o dentro del agua.',
    elderImg: monoAncianoPrincipio
  },
  {
    id: 2,
    short: 'Iniciar la oleada',
    title: 'Paso 2: Lanza la primera oleada',
    dialog:
      'Excelente posición. Ahora pulsa "Iniciar Ronda 1" y observa cómo tu mono apunta automáticamente, revienta globos y te otorga monedas.',
    tip: 'Cada globo reventado suma monedas para reclutar y mejorar tu escuadrón.',
    elderImg: monoAncianoApunta
  },
  {
    id: 3,
    short: 'Mejorar a Nivel 2',
    title: 'Paso 3: Mejora a tu mono',
    dialog: isMobile
      ? 'Toca sobre el mono que colocaste en el mapa para inspeccionarlo y pulsa "Mejorar a Nivel 2" para aumentar su daño, rango y cadencia.'
      : 'Haz clic sobre el mono que colocaste en el mapa para inspeccionarlo y pulsa "Mejorar a Nivel 2" para aumentar su daño, rango y cadencia.',
    tip: isMobile
      ? 'También podrás cambiar su prioridad de objetivo o venderlo desde su panel.'
      : 'También puedes usar la tecla U cuando tengas un mono seleccionado.',
    elderImg: monoAncianoApunta
  },
  {
    id: 4,
    short: 'Probar Artificiero',
    title: 'Paso 4: Poder explosivo en área',
    dialog:
      'Por último, despliega un Mono Artificiero para probar sus cohetes de daño en área, o completa la segunda oleada de práctica.',
    tip: 'El Artificiero destaca contra grupos compactos de globos.',
    elderImg: monoAncianoFinal
  }
];

export function V2Tutorial({ onExitToMenu, onGoToLevels }) {
  const navigate = useNavigate();
  const canvasRef = useRef(null);
  const engineRef = useRef(null);
  const spritesRef = useRef({});
  const mousePosRef = useRef(null);

  const [step, setStep] = useState(1); // 1..4, 5 = completado
  const [isMobileView, setIsMobileView] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(pointer: coarse)').matches || window.innerWidth <= 920
      : false
  );
  const [placingType, setPlacingType] = useState(null);
  const [selectedTowerId, setSelectedTowerId] = useState(null);
  const [selectedTowerSnapshot, setSelectedTowerSnapshot] = useState(null);
  const [speedMult, setSpeedMult] = useState(1);
  const [hud, setHud] = useState({
    round: 0,
    lives: TUTORIAL_DIFFICULTY.vidas,
    coins: TUTORIAL_DIFFICULTY.monedas,
    pops: 0,
    waveActive: false,
    towersCount: 0
  });

  const uiRef = useRef({ placingType: null, selectedTowerId: null, speedMult: 1, step: 1 });
  useEffect(() => {
    uiRef.current.placingType = placingType;
    uiRef.current.selectedTowerId = selectedTowerId;
    uiRef.current.speedMult = speedMult;
    uiRef.current.step = step;
  }, [placingType, selectedTowerId, speedMult, step]);

  // Precargar sprites reales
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

  const syncFromEngine = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;

    setHud({
      round: eng.round,
      lives: eng.lives,
      coins: eng.coins,
      pops: eng.pops,
      waveActive: eng.waveActive,
      towersCount: eng.towers.length
    });

    const selId = uiRef.current.selectedTowerId;
    if (selId) {
      const tw = eng.towers.find((t) => t.id === selId);
      setSelectedTowerSnapshot(tw ? { ...tw } : null);
    } else {
      setSelectedTowerSnapshot(null);
    }

    // Evaluar progresión automática de los pasos del tutorial
    const currentStep = uiRef.current.step;
    if (currentStep === 1 && eng.towers.some((t) => t.type === 'basico')) {
      setStep(2);
    } else if (currentStep === 2 && eng.round >= 1 && (eng.pops >= 4 || !eng.waveActive)) {
      setStep(3);
    } else if (currentStep === 3 && eng.towers.some((t) => t.level >= 2)) {
      setStep(4);
    } else if (
      currentStep === 4 &&
      (eng.towers.some((t) => t.type === 'artificiero') || (eng.round >= 2 && !eng.waveActive))
    ) {
      setStep(5);
    }
  }, []);

  const initTutorial = useCallback(() => {
    const eng = createInitialEngineState(V2_MAPS[0], TUTORIAL_DIFFICULTY);
    eng.autoNextRound = false;
    engineRef.current = eng;
    setStep(1);
    setPlacingType('basico');
    setSelectedTowerId(null);
    setSelectedTowerSnapshot(null);
    setSpeedMult(1);
    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      renderEngine(ctx, eng, spritesRef.current, {
        placingType: 'basico',
        selectedTowerId: null,
        mousePos: mousePosRef.current
      });
    }
    syncFromEngine();
  }, [syncFromEngine]);

  useEffect(() => {
    initTutorial();
    let animId;
    let lastTime = performance.now();
    let accum = 0;

    const frame = (now) => {
      const rawDt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const eng = engineRef.current;

      if (eng) {
        if (!eng.gameOver) {
          const steps = uiRef.current.speedMult;
          for (let s = 0; s < steps; s++) {
            stepEngine(eng, rawDt);
            if (eng.gameOver) break;
          }
        }

        const canvas = canvasRef.current;
        if (canvas) {
          const ctx = canvas.getContext('2d');
          renderEngine(ctx, eng, spritesRef.current, {
            placingType: uiRef.current.placingType,
            selectedTowerId: uiRef.current.selectedTowerId,
            mousePos: mousePosRef.current
          });
        }

        accum += rawDt;
        if (accum >= 0.1) {
          accum = 0;
          syncFromEngine();
        }
      }

      animId = requestAnimationFrame(frame);
    };

    animId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(animId);
  }, [initTutorial, syncFromEngine]);

  // Atajos básicos en tutorial
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setPlacingType(null);
        setSelectedTowerId(null);
      } else if (e.key.toLowerCase() === 'u' && uiRef.current.selectedTowerId && engineRef.current) {
        upgradeTowerInEngine(engineRef.current, uiRef.current.selectedTowerId);
        syncFromEngine();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [syncFromEngine]);

  const getCanvasCoords = (clientX, clientY) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * CANVAS_W,
      y: ((clientY - rect.top) / rect.height) * CANVAS_H
    };
  };

  const handleCanvasClick = (e) => {
    const eng = engineRef.current;
    if (!eng) return;
    const coords = getCanvasCoords(e.clientX, e.clientY);
    if (!coords) return;

    if (placingType) {
      const placed = addTowerToEngine(eng, placingType, coords.x, coords.y);
      if (placed) {
        setPlacingType(null);
        setSelectedTowerId(placed.id);
        syncFromEngine();
      }
      return;
    }

    let hit = null;
    for (const tw of eng.towers) {
      if (Math.hypot(tw.x - coords.x, tw.y - coords.y) <= 28) {
        hit = tw;
        break;
      }
    }
    setSelectedTowerId(hit ? hit.id : null);
    setSelectedTowerSnapshot(hit ? { ...hit } : null);
  };

  const handleStartWave = () => {
    if (!engineRef.current) return;
    startNextRound(engineRef.current, false);
    syncFromEngine();
  };

  const handleUpgrade = () => {
    if (!engineRef.current || !selectedTowerId) return;
    upgradeTowerInEngine(engineRef.current, selectedTowerId);
    syncFromEngine();
  };

  useEffect(() => {
    const updateMobile = () => {
      setIsMobileView(
        window.matchMedia('(pointer: coarse)').matches || window.innerWidth <= 920
      );
    };
    window.addEventListener('resize', updateMobile);
    return () => window.removeEventListener('resize', updateMobile);
  }, []);

  const stepsMeta = getStepsMeta(isMobileView);
  const isCompleted = step >= 5;
  const activeMeta = isCompleted ? stepsMeta[3] : stepsMeta[step - 1];
  const elderImage = isCompleted ? monoAncianoFinal : activeMeta.elderImg;
  const selectedDef = selectedTowerSnapshot ? V2_MONKEYS[selectedTowerSnapshot.type] : null;
  const selectedStats = selectedDef ? selectedDef.levels[selectedTowerSnapshot.level - 1] : null;
  const nextStats =
    selectedDef && selectedTowerSnapshot.level < 3 ? selectedDef.levels[selectedTowerSnapshot.level] : null;

  const basicoDef = V2_MONKEYS.basico;
  const artificieroDef = V2_MONKEYS.artificiero;

  return (
    <div className="v2-game-layout v2-tutorial-layout">
      {/* BARRA SUPERIOR COMPACTA */}
      <header className="v2-hud">
        <div className="v2-hud-group">
          <button type="button" className="v2-icon-btn" onClick={onExitToMenu}>
            <BackIcon size={15} />
            <span>Menú</span>
          </button>
          <div className="v2-map-pill">
            <BookIcon size={15} />
            <strong>Tutorial Interactivo</strong>
            <span className="v2-pill-accent">{isCompleted ? 'Completado' : `Paso ${step} de 4`}</span>
          </div>
        </div>

        <div className="v2-hud-stats">
          <div className="v2-stat-chip v2-stat-lives">
            <HeartIcon size={15} />
            <strong>{hud.lives}</strong>
          </div>
          <div className="v2-stat-chip v2-stat-coins">
            <CoinIcon size={15} />
            <strong>{hud.coins}</strong>
          </div>
        </div>

        <div className="v2-hud-group">
          <button
            type="button"
            className={`v2-icon-btn ${speedMult > 1 ? 'is-active' : ''}`}
            onClick={() => setSpeedMult((s) => (s === 1 ? 2 : 1))}
            title="Cambiar velocidad"
          >
            <SpeedIcon size={15} />
            <span>{speedMult}x</span>
          </button>
          <button type="button" className="v2-icon-btn" onClick={initTutorial} title="Reiniciar tutorial">
            <RestartIcon size={15} />
            <span>Reiniciar</span>
          </button>
          <button
            type="button"
            className="v2-icon-btn v2-switch-btn"
            onClick={() => navigate('/')}
            title="Volver al selector de versiones"
          >
            <SwitchIcon size={15} />
            <span>Cambiar versión</span>
          </button>
        </div>
      </header>

      {/* ÁREA PRINCIPAL 2 COLUMNAS: CANVAS LIBRE + PANEL MONO ANCIANO */}
      <div className="v2-main-grid v2-tutorial-grid">
        <div className="v2-canvas-stage">
          <div className="v2-canvas-frame">
            <canvas
              ref={canvasRef}
              width={CANVAS_W}
              height={CANVAS_H}
              className={`v2-canvas ${placingType ? 'is-placing' : ''}`}
              onPointerMove={(e) => {
                mousePosRef.current = getCanvasCoords(e.clientX, e.clientY);
              }}
              onPointerLeave={() => {
                mousePosRef.current = null;
              }}
              onClick={handleCanvasClick}
              onContextMenu={(e) => {
                e.preventDefault();
                setPlacingType(null);
              }}
            />
          </div>
        </div>

        <aside className="v2-tactical-panel v2-elder-panel">
          {/* RETRATO Y DIÁLOGO DEL MONO ANCIANO */}
          <div className="v2-elder-card">
            <div className="v2-elder-head">
              <img src={elderImage} alt="Mono Anciano" className="v2-elder-avatar" />
              <div>
                <span className="v2-elder-role">Guía de la Selva</span>
                <h3>{isCompleted ? 'Entrenamiento Superado' : activeMeta.title}</h3>
              </div>
            </div>

            <div className="v2-parchment-box">
              <p>
                {isCompleted
                  ? 'Has dominado los fundamentos: colocar defensores, lanzar oleadas, mejorar tus monos y desplegar daño explosivo. La selva cuenta contigo.'
                  : activeMeta.dialog}
              </p>
              {!isCompleted && <span className="v2-parchment-tip">{activeMeta.tip}</span>}
            </div>
          </div>

          {/* LISTA DE PROGRESO DE 4 PASOS */}
          <div className="v2-tutorial-steps">
            {stepsMeta.map((item) => {
              const done = step > item.id;
              const current = step === item.id;
              return (
                <div
                  key={item.id}
                  className={`v2-step-item ${done ? 'is-done' : ''} ${current ? 'is-current' : ''}`}
                >
                  <span className="v2-step-badge">
                    {done ? <CheckIcon size={13} /> : item.id}
                  </span>
                  <span>{item.short}</span>
                </div>
              );
            })}
          </div>

          {/* ACCIONES CONTEXTUALES DEL PASO */}
          <div className="v2-tutorial-controls">
            {!isCompleted && (
              <>
                {step === 1 && (
                  <button
                    type="button"
                    className={`v2-tut-monkey-btn ${placingType === 'basico' ? 'is-selected' : ''}`}
                    onClick={() => setPlacingType((p) => (p === 'basico' ? null : 'basico'))}
                  >
                    <img src={basicoDef.imagen} alt={basicoDef.nombre} />
                    <div>
                      <strong>{basicoDef.nombre}</strong>
                      <span>
                        {placingType === 'basico'
                          ? isMobileView
                            ? 'Toca en la hierba del mapa'
                            : 'Haz clic en la hierba del mapa'
                          : 'Seleccionar para colocar'}
                      </span>
                    </div>
                    <span className="v2-price-tag">
                      <CoinIcon size={13} />
                      {basicoDef.precio}
                    </span>
                  </button>
                )}

                {step === 2 && (
                  <button
                    type="button"
                    className="v2-btn-primary v2-full-btn"
                    disabled={hud.waveActive}
                    onClick={handleStartWave}
                  >
                    <PlayIcon size={16} />
                    <span>{hud.waveActive ? 'Oleada en curso...' : 'Iniciar Ronda 1'}</span>
                  </button>
                )}

                {step === 3 && (
                  <div className="v2-tut-upgrade-box">
                    {selectedTowerSnapshot && selectedDef && selectedStats && nextStats ? (
                      <>
                        <div className="v2-tut-sel-row">
                          <img src={selectedDef.imagen} alt={selectedDef.nombre} />
                          <div>
                            <strong>{selectedDef.nombre}</strong>
                            <span>Nivel {selectedTowerSnapshot.level} · {selectedStats.title}</span>
                          </div>
                        </div>
                        <button
                          type="button"
                          className="v2-upgrade-btn"
                          disabled={hud.coins < selectedStats.upgradeCost}
                          onClick={handleUpgrade}
                        >
                          <span className="v2-btn-inline">
                            <UpgradeIcon size={15} />
                            Mejorar a Nv.{selectedTowerSnapshot.level + 1} ({selectedStats.upgradeCost})
                          </span>
                          <small>
                            {nextStats.title} · Daño {nextStats.damage} · Rango {nextStats.range}
                          </small>
                        </button>
                      </>
                    ) : (
                      <p className="v2-tut-hint">
                        {isMobileView
                          ? 'Toca sobre el mono que colocaste en el mapa para abrir su mejora aquí.'
                          : 'Haz clic sobre el mono que colocaste en el mapa para abrir su mejora aquí.'}
                      </p>
                    )}
                  </div>
                )}

                {step === 4 && (
                  <div className="v2-tut-step4">
                    <button
                      type="button"
                      className={`v2-tut-monkey-btn ${placingType === 'artificiero' ? 'is-selected' : ''}`}
                      disabled={hud.coins < artificieroDef.precio}
                      onClick={() => setPlacingType((p) => (p === 'artificiero' ? null : 'artificiero'))}
                    >
                      <img src={artificieroDef.imagen} alt={artificieroDef.nombre} />
                      <div>
                        <strong>{artificieroDef.nombre}</strong>
                        <span>{placingType === 'artificiero' ? 'Colócalo en zona verde' : artificieroDef.rol}</span>
                      </div>
                      <span className="v2-price-tag">
                        <CoinIcon size={13} />
                        {artificieroDef.precio}
                      </span>
                    </button>

                    {!hud.waveActive && (
                      <button type="button" className="v2-btn-secondary v2-full-btn" onClick={handleStartWave}>
                        <PlayIcon size={15} />
                        <span>Lanzar Ronda {hud.round + 1}</span>
                      </button>
                    )}
                  </div>
                )}
              </>
            )}

            {isCompleted && (
              <div className="v2-tut-done-actions">
                <button type="button" className="v2-btn-primary v2-full-btn" onClick={onGoToLevels}>
                  <span>Elegir Mapa y Jugar</span>
                  <ArrowRightIcon size={16} />
                </button>
                <button type="button" className="v2-btn-secondary v2-full-btn" onClick={initTutorial}>
                  <RestartIcon size={15} />
                  <span>Repetir Tutorial</span>
                </button>
                <button type="button" className="v2-btn-ghost v2-full-btn" onClick={onExitToMenu}>
                  <BackIcon size={15} />
                  <span>Volver al Menú</span>
                </button>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

export default V2Tutorial;
