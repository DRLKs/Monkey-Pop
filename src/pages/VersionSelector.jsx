import React, { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet';

import tituloJuego from '../assets/images/tituloJuego.webp';

// Datos y utilidades reales de la Versión Clásica 2024
import { mapaCaminoDiagonal } from '../utils/mapas';
import { obtenerCaminoMapa } from '../utils/funciones';
import { ESTADO_CASILLA, PARTIDA } from '../utils/constantes';

// Texturas reales de casillas de 2024
import cespedTex from '../assets/images/mapa/cesped2.webp';
import caminoTex from '../assets/images/mapa/camino2.webp';
import aguaTex from '../assets/images/mapa/agua3.jpg';
import floresTex from '../assets/images/mapa/flores.jpg';
import flores2Tex from '../assets/images/mapa/flores2.jpg';
import cespedTierraTex from '../assets/images/mapa/cespedTierra5.jpg';
import aguaCespedTex from '../assets/images/mapa/aguaCesped3.jpg';

// Sprites reales de monos y globos de 2024
import monoBasicoImg from '../assets/images/monkeys/monoBasico.webp';
import monoArcoImg from '../assets/images/monkeys/monoArco.webp';
import monoFusilImg from '../assets/images/monkeys/monoFusil.webp';
import monoArtificieroImg from '../assets/images/monkeys/monoArtificiero.webp';
import monoLaserImg from '../assets/images/monkeys/monoLaser.webp';
import globoAmarilloImg from '../assets/images/globos/globoAmarillo.webp';
import globoRojoImg from '../assets/images/globos/globoRojo.webp';
import globoAzulImg from '../assets/images/globos/globo_azul1.webp';
import globoMoradoImg from '../assets/images/globos/globo_morado1.webp';
import globoVerdeImg from '../assets/images/globos/globoVerde.webp';
import globoExplotadoImg from '../assets/images/globos/globoExplotado.webp';

// Motor real de la Versión Remasterizada V2
import {
  CANVAS_W,
  CANVAS_H,
  V2_MAPS,
  DIFFICULTIES,
  V2_MONKEYS,
  MONKEY_ORDER,
  BALLOON_SPRITES
} from '../v2/v2Data';
import {
  createInitialEngineState,
  addTowerToEngine,
  upgradeTowerInEngine,
  startNextRound,
  stepEngine,
  renderEngine
} from '../v2/v2Engine';
import { v2Sound } from '../v2/v2Sound';

import '../styles/versionSelector.css';

function ArrowRightIcon() {
  return (
    <svg
      className="vs-btn-icon"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  );
}

function GridIcon() {
  return (
    <svg
      className="vs-caption-icon"
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="3" width="7" height="7" />
      <rect x="14" y="3" width="7" height="7" />
      <rect x="3" y="14" width="7" height="7" />
      <rect x="14" y="14" width="7" height="7" />
    </svg>
  );
}

function PlayLiveIcon() {
  return (
    <svg
      className="vs-caption-icon"
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polygon points="6 4 20 12 6 20 6 4" />
    </svg>
  );
}

function loadImageMap(srcMap, onLoadCallback) {
  const loaded = {};
  Object.entries(srcMap).forEach(([key, src]) => {
    const img = new Image();
    if (onLoadCallback) {
      img.onload = onLoadCallback;
    }
    img.src = src;
    loaded[key] = img;
  });
  return loaded;
}

/**
 * Preview 100% REAL de la Versión Clásica 2024:
 * Renderiza el mapa real mapaCaminoDiagonal (30x15) con sus texturas originales,
 * monos colocados en casillas reales de césped y globos avanzando paso a paso
 * por el camino exacto obtenido mediante obtenerCaminoMapa().
 */
function LegacyPreviewCanvas() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    const cols = PARTIDA.ancho_mapa; // 30
    const rows = PARTIDA.largo_mapa; // 15
    const cw = W / cols; // 20
    const ch = H / rows; // 20

    const camino = obtenerCaminoMapa(mapaCaminoDiagonal, cols, rows);

    // Monos colocados sobre casillas reales de césped adyacentes al camino diagonal
    const candidateMonkeys = [
      { col: 7, row: 1, sprite: 'monoBasico' },
      { col: 5, row: 5, sprite: 'monoArco' },
      { col: 13, row: 4, sprite: 'monoArtificiero' },
      { col: 16, row: 11, sprite: 'monoFusil' },
      { col: 21, row: 8, sprite: 'monoLaser' }
    ].filter(({ col, row }) => mapaCaminoDiagonal[row * cols + col] === ESTADO_CASILLA.DEFAULT);

    const balloonTypes = ['globoRojo', 'globoAmarillo', 'globoAzul', 'globoMorado', 'globoVerde'];
    let tick = 0;
    let coins = PARTIDA.monedas_iniciales;
    let popIndex = null;

    const drawTile = (img, x, y, w, h, rotationRad = 0) => {
      if (!img || !img.complete || img.naturalWidth === 0) return false;
      if (rotationRad === 0) {
        ctx.drawImage(img, x, y, w, h);
      } else {
        ctx.save();
        ctx.translate(x + w / 2, y + h / 2);
        ctx.rotate(rotationRad);
        ctx.drawImage(img, -w / 2, -h / 2, w, h);
        ctx.restore();
      }
      return true;
    };

    let assets = {};

    const draw = () => {
      // 1. Renderizar las 30x15 casillas reales de mapaCaminoDiagonal con texturas de 2024
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const estado = mapaCaminoDiagonal[r * cols + c];
          const x = c * cw;
          const y = r * ch;

          let drawn = false;
          switch (estado) {
            case ESTADO_CASILLA.CAMINO:
              drawn = drawTile(assets.camino, x, y, cw, ch);
              break;
            case ESTADO_CASILLA.AGUA:
              drawn = drawTile(assets.agua, x, y, cw, ch);
              break;
            case ESTADO_CASILLA.FLORROJAYAZUL:
              drawn = drawTile(assets.flores, x, y, cw, ch);
              break;
            case ESTADO_CASILLA.FLORROSA:
              drawn = drawTile(assets.flores2, x, y, cw, ch);
              break;
            case ESTADO_CASILLA.TIERRA_CESPED1:
              drawn = drawTile(assets.cespedTierra, x, y, cw, ch, Math.PI);
              break;
            case ESTADO_CASILLA.TIERRA_CESPED2:
              drawn = drawTile(assets.cespedTierra, x, y, cw, ch, 0);
              break;
            case ESTADO_CASILLA.AGUA_CESPED1:
              drawn = drawTile(assets.aguaCesped, x, y, cw, ch, Math.PI);
              break;
            case ESTADO_CASILLA.AGUA_CESPED2:
              drawn = drawTile(assets.aguaCesped, x, y, cw, ch, 0);
              break;
            case ESTADO_CASILLA.AGUA_CESPED3:
              drawn = drawTile(assets.aguaCesped, x, y, cw, ch, Math.PI / 2);
              break;
            case ESTADO_CASILLA.AGUA_CESPED4:
              drawn = drawTile(assets.aguaCesped, x, y, cw, ch, (Math.PI * 3) / 2);
              break;
            default:
              drawn = drawTile(assets.cesped, x, y, cw, ch);
              break;
          }

          if (!drawn) {
            ctx.fillStyle =
              estado === ESTADO_CASILLA.CAMINO
                ? '#b38b59'
                : estado === ESTADO_CASILLA.AGUA
                  ? '#2f7fa3'
                  : '#4d7a36';
            ctx.fillRect(x, y, cw, ch);
          }
        }
      }

      // 2. Monos colocados en sus casillas reales
      candidateMonkeys.forEach(({ col, row, sprite }) => {
        const img = assets[sprite];
        if (!img || !img.complete || img.naturalWidth === 0) return;
        const size = Math.min(cw, ch) * 1.15;
        ctx.drawImage(
          img,
          col * cw + (cw - size) / 2,
          row * ch + (ch - size) / 2,
          size,
          size
        );
      });

      // 3. Globos avanzando casilla a casilla por el camino real
      if (camino.length > 0) {
        const numBalloons = 7;
        for (let i = 0; i < numBalloons; i++) {
          const stepIdx = (tick - i * 5 + camino.length * 10) % camino.length;
          const cellIndex = camino[stepIdx];
          const bc = cellIndex % cols;
          const br = Math.floor(cellIndex / cols);
          const img = assets[balloonTypes[i % balloonTypes.length]];
          if (img && img.complete && img.naturalWidth > 0) {
            const size = Math.min(cw, ch) * 0.92;
            ctx.drawImage(
              img,
              bc * cw + (cw - size) / 2,
              br * ch + (ch - size) / 2,
              size,
              size
            );
          }
        }

        // 4. Explosión clásica por tick
        if (popIndex !== null) {
          const cellIndex = camino[popIndex];
          const pc = cellIndex % cols;
          const pr = Math.floor(cellIndex / cols);
          const expImg = assets.globoExplotado;
          if (expImg && expImg.complete && expImg.naturalWidth > 0) {
            const size = Math.min(cw, ch) * 1.05;
            ctx.drawImage(
              expImg,
              pc * cw + (cw - size) / 2,
              pr * ch + (ch - size) / 2,
              size,
              size
            );
          }
        }
      }

      // 5. Barra superior marrón clásica de 2024
      ctx.fillStyle = 'rgba(92, 48, 16, 0.9)';
      ctx.fillRect(0, 0, W, 26);
      ctx.fillStyle = '#c89b3c';
      ctx.fillRect(0, 25, W, 1.5);

      ctx.font = '700 12px Montserrat, sans-serif';
      ctx.fillStyle = '#f3d482';
      ctx.fillText(`Ronda 4   |   Vidas ${PARTIDA.vidas_iniciales}   |   Monedas ${coins}`, 12, 17);
    };

    assets = loadImageMap(
      {
        cesped: cespedTex,
        camino: caminoTex,
        agua: aguaTex,
        flores: floresTex,
        flores2: flores2Tex,
        cespedTierra: cespedTierraTex,
        aguaCesped: aguaCespedTex,
        monoBasico: monoBasicoImg,
        monoArco: monoArcoImg,
        monoFusil: monoFusilImg,
        monoArtificiero: monoArtificieroImg,
        monoLaser: monoLaserImg,
        globoRojo: globoRojoImg,
        globoAmarillo: globoAmarilloImg,
        globoAzul: globoAzulImg,
        globoMorado: globoMoradoImg,
        globoVerde: globoVerdeImg,
        globoExplotado: globoExplotadoImg
      },
      draw
    );

    draw();
    const interval = setInterval(() => {
      tick += 1;
      if (camino.length > 0 && tick % 4 === 0) {
        popIndex = (tick + 9) % camino.length;
        coins = coins >= 260 ? PARTIDA.monedas_iniciales : coins + PARTIDA.monedasGlobo;
      } else {
        popIndex = null;
      }
      draw();
    }, 300);

    return () => clearInterval(interval);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={600}
      height={300}
      className="preview-canvas"
      aria-label="Vista previa en vivo de la versión clásica 2024 sobre el mapa diagonal original"
    />
  );
}

/**
 * Preview 100% REAL de la Versión Remasterizada V2:
 * Ejecuta el motor real de V2 (v2Engine.js) en una partida demo en vivo sobre
 * el mapa 'templo' (Cruce del Templo) a 60 FPS con 4 monos combatiendo oleadas reales.
 */
function RemasterPreviewCanvas() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    // Silenciar audio durante la vista previa y restaurar el estado previo al desmontar
    const prevMuted = v2Sound.isMuted();
    v2Sound.setMuted(true);

    // Cargar sprites exactos que espera renderEngine
    const spriteSources = {};
    MONKEY_ORDER.forEach((id) => {
      spriteSources[id] = V2_MONKEYS[id].imagen;
    });
    Object.entries(BALLOON_SPRITES).forEach(([key, data]) => {
      spriteSources[`balloon_${key}`] = data.img;
    });
    const sprites = loadImageMap(spriteSources);

    const temploMap = V2_MAPS.find((m) => m.id === 'templo') || V2_MAPS[0];

    const createDemoEngine = () => {
      const eng = createInitialEngineState(temploMap, DIFFICULTIES.normal, { silent: true, demoMode: true });
      eng.coins = 3000;
      eng.autoNextRound = true;

      // 4 monos colocados estratégicamente alrededor del doble bucle empedrado
      const tBasico = addTowerToEngine(eng, 'basico', 225, 160);
      const tArco = addTowerToEngine(eng, 'arco', 390, 160);
      const tArtificiero = addTowerToEngine(eng, 'artificiero', 605, 300);
      const tLaser = addTowerToEngine(eng, 'laser', 365, 300);

      // Mejorar para mostrar flechas perforantes, explosiones amplias y haces láser activos
      if (tBasico) upgradeTowerInEngine(eng, tBasico.id);
      if (tArco) upgradeTowerInEngine(eng, tArco.id);
      if (tArtificiero) upgradeTowerInEngine(eng, tArtificiero.id);
      if (tLaser) upgradeTowerInEngine(eng, tLaser.id);

      eng.coins = 360;
      eng.particles = [];
      eng.floatingTexts = [];
      eng.round = 3;
      startNextRound(eng, false);
      eng.bannerTimer = 0;

      // Avanzar un instante la simulación para que ya haya globos en pantalla en el primer frame
      for (let i = 0; i < 45; i++) {
        stepEngine(eng, 1 / 60);
      }
      return eng;
    };

    let engine = createDemoEngine();
    const uiState = { selectedTowerId: null, placingType: null, mousePos: null };

    // Pintar primer frame inmediatamente para que nunca se vea un canvas vacío
    renderEngine(ctx, engine, sprites, uiState);

    let animId;
    let lastTime = performance.now();

    const loop = (now) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      v2Sound.setMuted(true);
      stepEngine(engine, dt);

      if (engine.gameOver || engine.lives < 25) {
        engine = createDemoEngine();
      }

      renderEngine(ctx, engine, sprites, uiState);

      // Mini barra HUD superior acorde a la paleta selvática
      ctx.save();
      ctx.fillStyle = 'rgba(17, 28, 17, 0.84)';
      ctx.fillRect(0, 0, CANVAS_W, 40);
      ctx.fillStyle = '#c89b3c';
      ctx.fillRect(0, 39, CANVAS_W, 2);

      ctx.font = '700 18px Montserrat, sans-serif';
      ctx.fillStyle = '#e7ddc2';
      ctx.fillText(
        `60 FPS   |   Ronda ${engine.round}   |   Vidas ${engine.lives}   |   Monedas ${engine.coins}`,
        20,
        26
      );
      ctx.restore();

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(animId);
      v2Sound.setMuted(prevMuted);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={CANVAS_W}
      height={CANVAS_H}
      className="preview-canvas"
      aria-label="Vista previa en vivo del motor real V2 en el mapa Cruce del Templo"
    />
  );
}

export function VersionSelector() {
  const navigate = useNavigate();

  return (
    <>
      <Helmet>
        <title>Monkey Pop - Selecciona tu Versión</title>
        <html lang="es" />
      </Helmet>

      <div className="vs-page">
        <div className="vs-backdrop" />

        <div className="vs-shell">
          <header className="vs-header">
            <img src={tituloJuego} alt="Monkey Pop" className="vs-logo" />
            <div className="vs-header-copy">
              <span className="vs-eyebrow">Archivo Histórico y Edición Remasterizada</span>
              <p className="vs-subtitle">
                Elige qué versión quieres jugar: la entrega original creada en 2024 o la edición
                remasterizada sobre los bocetos originales. Podrás cambiar en cualquier momento.
              </p>
            </div>
          </header>

          <main className="vs-grid">
            {/* TARJETA 1: VERSIÓN CLÁSICA 2024 */}
            <article
              className="vs-card vs-card-legacy"
              onClick={() => navigate('/v1')}
            >
              <div className="vs-card-top">
                <span className="vs-pill vs-pill-legacy">Edición Original · 2024</span>
                <span className="vs-tag">Sin IA · 3º de Carrera</span>
              </div>

              <div className="vs-preview-frame vs-preview-frame-legacy">
                <LegacyPreviewCanvas />
                <span className="vs-preview-caption">
                  <GridIcon />
                  Mapa real 30x15 · Ticks clásicos
                </span>
              </div>

              <div className="vs-card-body">
                <h2>Monkey Pop Clásico</h2>
                <p className="vs-desc">
                  Versión original creada en 2024 por estudiantes de tercero de carrera (Grupo A,
                  Universidad de Málaga) sin ayuda de IA. Conservada intacta con su código, mapas y
                  estilo originales.
                </p>

                <ul className="vs-features vs-features-legacy">
                  <li>Tablero clásico por cuadrícula de 30x15 y ticks discretos</li>
                  <li>Tutorial guiado paso a paso por el Mono Anciano</li>
                  <li>Panel de accesibilidad, historia del juego y créditos del equipo</li>
                  <li>Experiencia fiel tal y como se entregó en la asignatura</li>
                </ul>
              </div>

              <div className="vs-card-footer">
                <button
                  type="button"
                  className="vs-action-btn vs-action-legacy"
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate('/v1');
                  }}
                >
                  <span>Jugar Versión 2024</span>
                  <ArrowRightIcon />
                </button>
              </div>
            </article>

            {/* TARJETA 2: VERSIÓN REMASTERIZADA V2 */}
            <article
              className="vs-card vs-card-remaster"
              onClick={() => navigate('/v2')}
            >
              <div className="vs-card-top">
                <span className="vs-pill vs-pill-remaster">Edición Remasterizada · V2</span>
                <span className="vs-tag vs-tag-remaster">60 FPS · Basada en bocetos</span>
              </div>

              <div className="vs-preview-frame vs-preview-frame-remaster">
                <RemasterPreviewCanvas />
                <span className="vs-preview-caption">
                  <PlayLiveIcon />
                  Motor V2 en vivo · Cruce del Templo
                </span>
              </div>

              <div className="vs-card-body">
                <h2>Monkey Pop: Jungle Remaster</h2>
                <p className="vs-desc">
                  Reimaginación construida sobre la idea y los bocetos originales de 2024, con
                  motor fluido a 60 FPS, físicas de proyectiles y nuevas mecánicas para una
                  experiencia completa.
                </p>

                <ul className="vs-features vs-features-remaster">
                  <li>Movimiento continuo a 60 FPS, rangos reales y mejoras hasta Nivel 3</li>
                  <li>Proyectiles animados, cohetes con daño en área, láser y partículas</li>
                  <li>5 mapas seleccionables (incl. el boceto del templo), 3 dificultades y jefes</li>
                  <li>Prioridades de objetivo, enciclopedia selvática, ranking local y audio SFX</li>
                </ul>
              </div>

              <div className="vs-card-footer">
                <button
                  type="button"
                  className="vs-action-btn vs-action-remaster"
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate('/v2');
                  }}
                >
                  <span>Jugar Versión Remasterizada</span>
                  <ArrowRightIcon />
                </button>
              </div>
            </article>
          </main>
        </div>
      </div>
    </>
  );
}

export default VersionSelector;
