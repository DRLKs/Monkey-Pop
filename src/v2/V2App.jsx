import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet';

import tituloJuego from '../assets/images/tituloJuego.webp';
import monoColgado from '../assets/images/monkeys/mono_colgado_liana.png';
import globoRojo from '../assets/images/globos/globoRojo.webp';
import globoAzul from '../assets/images/globos/globo_azul1.webp';
import globoVerde from '../assets/images/globos/globoVerde.webp';
import globoAmarillo from '../assets/images/globos/globoAmarillo.webp';

import {
  CANVAS_H,
  CANVAS_W,
  DIFFICULTIES,
  MONKEY_ORDER,
  V2_MAPS,
  V2_MONKEYS,
  getMapRecords,
  getMapWaypoints,
  getRanking
} from './v2Data';
import { V2Game } from './V2Game';
import { V2Tutorial } from './V2Tutorial';
import {
  ArrowRightIcon,
  BackIcon,
  BalloonIcon,
  BookIcon,
  CoinIcon,
  HeartIcon,
  InfinityIcon,
  MonkeyIcon,
  PlayIcon,
  SparkleIcon,
  SwitchIcon,
  TrophyIcon
} from './V2Icons';
import './v2.css';

const NATURAL_DIFF_COLORS = {
  facil: '#7ea858',
  normal: '#e3bc63',
  dificil: '#d4655d'
};

function MapMiniPreview({ map }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    const sx = W / CANVAS_W;
    const sy = H / CANVAS_H;

    // Pradera selvática natural (verdes bosque y musgo)
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, '#466b38');
    grad.addColorStop(0.55, '#35562a');
    grad.addColorStop(1, '#26401e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Textura orgánica de claros de musgo
    ctx.fillStyle = 'rgba(227, 188, 99, 0.05)';
    for (let x = 22; x < W; x += 48) {
      for (let y = 20; y < H; y += 44) {
        ctx.beginPath();
        ctx.arc(x + ((y * 5) % 14), y + ((x * 3) % 12), 14, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Estanques naturales con orilla de musgo
    for (const pond of map.ponds || []) {
      ctx.save();
      ctx.translate(pond.x * sx, pond.y * sy);
      ctx.rotate(pond.rot || 0);
      ctx.fillStyle = '#5c7c3e';
      ctx.beginPath();
      ctx.ellipse(0, 0, (pond.rx + 10) * sx, (pond.ry + 10) * sy, 0, 0, Math.PI * 2);
      ctx.fill();

      const wGrad = ctx.createRadialGradient(-pond.rx * 0.2 * sx, -pond.ry * 0.2 * sy, 2, 0, 0, pond.rx * sx);
      wGrad.addColorStop(0, '#4fa3a5');
      wGrad.addColorStop(1, '#266168');
      ctx.fillStyle = wGrad;
      ctx.beginPath();
      ctx.ellipse(0, 0, pond.rx * sx, pond.ry * sy, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Camino de tierra cálida o piedra envejecida
    const pts = getMapWaypoints(map);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = map.pathStyle === 'stone' ? '#5c6469' : '#5e3c1f';
    ctx.lineWidth = (map.pathWidth + 10) * sx;
    ctx.beginPath();
    pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x * sx, p.y * sy) : ctx.lineTo(p.x * sx, p.y * sy)));
    ctx.stroke();

    ctx.strokeStyle = map.pathStyle === 'stone' ? '#adb5b9' : '#cca166';
    ctx.lineWidth = (map.pathWidth - 4) * sx;
    ctx.beginPath();
    pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x * sx, p.y * sy) : ctx.lineTo(p.x * sx, p.y * sy)));
    ctx.stroke();

    // Vegetación / copas selváticas decorativas en bordes
    const canopyClusters = [
      { x: 14, y: 14, r: 10 },
      { x: W - 14, y: 16, r: 11 },
      { x: 16, y: H - 14, r: 10 },
      { x: W - 16, y: H - 16, r: 11 },
      { x: W * 0.5, y: 10, r: 8 },
      { x: W * 0.52, y: H - 10, r: 8 }
    ];
    for (const c of canopyClusters) {
      ctx.fillStyle = '#1b3016';
      ctx.beginPath();
      ctx.arc(c.x + 2, c.y + 2, c.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2d4f24';
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.r * 0.85, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#487338';
      ctx.beginPath();
      ctx.arc(c.x - 2, c.y - 2, c.r * 0.48, 0, Math.PI * 2);
      ctx.fill();
    }

    // Flores silvestres del mapa
    for (const f of map.flowers || []) {
      ctx.fillStyle = f.color;
      ctx.beginPath();
      ctx.arc(f.x * sx, f.y * sy, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f3ead6';
      ctx.beginPath();
      ctx.arc(f.x * sx, f.y * sy, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }, [map]);

  return <canvas ref={ref} width={280} height={158} className="v2-map-thumb" />;
}

export function V2App() {
  const navigate = useNavigate();
  const [screen, setScreen] = useState('menu'); // 'menu' | 'levels' | 'game' | 'monkeys' | 'ranking' | 'tutorial'
  const [selectedMap, setSelectedMap] = useState(V2_MAPS[0]);
  const [difficultyKey, setDifficultyKey] = useState('normal');
  const [ranking, setRanking] = useState(() => getRanking());
  const [records, setRecords] = useState(() => getMapRecords());

  const refreshPersistence = () => {
    setRanking(getRanking());
    setRecords(getMapRecords());
  };

  const startMap = (map) => {
    setSelectedMap(map);
    setScreen('game');
  };

  return (
    <>
      <Helmet>
        <title>Monkey Pop - Jungle Remaster</title>
        <html lang="es" />
      </Helmet>

      <div className="v2-root">
        {/* MENÚ PRINCIPAL REMASTER */}
        {screen === 'menu' && (
          <div className="v2-menu-page">
            <div className="v2-menu-topbar">
              <span className="v2-remaster-chip">
                <InfinityIcon size={13} />
                <span>JUNGLE REMASTER · MODO INFINITO</span>
              </span>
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

            <div className="v2-floating-balloons" aria-hidden="true">
              <img src={globoRojo} alt="" className="v2-fb v2-fb-1" />
              <img src={globoAzul} alt="" className="v2-fb v2-fb-2" />
              <img src={globoVerde} alt="" className="v2-fb v2-fb-3" />
              <img src={globoAmarillo} alt="" className="v2-fb v2-fb-4" />
            </div>

            <div className="v2-menu-center">
              <div className="v2-wood-sign">
                <img src={tituloJuego} alt="Monkey Pop" className="v2-menu-logo" />
                <p className="v2-menu-tagline">
                  Basado en la idea y bocetos originales de 2024 · Motor a 60 FPS, 5 mapas, 3 niveles de mejora y oleadas infinitas.
                </p>
              </div>

              <div className="v2-menu-buttons">
                <button
                  type="button"
                  className="v2-wood-btn v2-wood-play"
                  onClick={() => {
                    refreshPersistence();
                    setScreen('levels');
                  }}
                >
                  <PlayIcon size={19} />
                  <span>Jugar</span>
                </button>
                <button type="button" className="v2-wood-btn" onClick={() => setScreen('tutorial')}>
                  <BookIcon size={18} />
                  <span>Tutorial</span>
                </button>
                <button type="button" className="v2-wood-btn" onClick={() => setScreen('monkeys')}>
                  <MonkeyIcon size={18} />
                  <span>Monos</span>
                </button>
                <button
                  type="button"
                  className="v2-wood-btn v2-wood-wide"
                  onClick={() => {
                    refreshPersistence();
                    setScreen('ranking');
                  }}
                >
                  <TrophyIcon size={18} />
                  <span>Ranking de la Selva</span>
                </button>
              </div>

              <div className="v2-menu-mascot" aria-hidden="true">
                <img src={monoColgado} alt="" />
              </div>
            </div>
          </div>
        )}

        {/* SELECTOR DE NIVELES / MAPAS */}
        {screen === 'levels' && (
          <div className="v2-subpage">
            <header className="v2-sub-header">
              <div className="v2-sub-left">
                <button type="button" className="v2-back-btn" onClick={() => setScreen('menu')}>
                  <BackIcon size={15} />
                  <span>Menú</span>
                </button>
                <div>
                  <h1>Mapa de Niveles</h1>
                  <p>Elige dificultad y defiende la selva en rondas infinitas</p>
                </div>
              </div>

              <div className="v2-sub-right">
                <div className="v2-diff-selector">
                  {Object.values(DIFFICULTIES).map((d) => {
                    const accent = NATURAL_DIFF_COLORS[d.id] || '#e3bc63';
                    return (
                      <button
                        key={d.id}
                        type="button"
                        className={`v2-diff-pill ${difficultyKey === d.id ? 'active' : ''}`}
                        style={difficultyKey === d.id ? { borderColor: accent, color: accent } : undefined}
                        onClick={() => setDifficultyKey(d.id)}
                      >
                        <span>{d.nombre}</span>
                        <span className="v2-diff-lives">
                          <HeartIcon size={13} />
                          {d.vidas}
                        </span>
                      </button>
                    );
                  })}
                </div>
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

            <div className="v2-maps-grid">
              {V2_MAPS.map((map, idx) => {
                const rec = records[map.id];
                return (
                  <article key={map.id} className="v2-map-card" onClick={() => startMap(map)}>
                    <div className="v2-map-card-top">
                      <span className="v2-map-num">Nivel {idx + 1}</span>
                      <span className="v2-map-badge">{map.badge}</span>
                    </div>
                    <MapMiniPreview map={map} />
                    <div className="v2-map-card-body">
                      <div className="v2-map-title-row">
                        <h3>{map.nombre}</h3>
                        <span className="v2-map-diff">{map.dificultad}</span>
                      </div>
                      <p>{map.descripcion}</p>
                      <div className="v2-map-footer">
                        <span className="v2-map-record">
                          {rec ? (
                            <>
                              <TrophyIcon size={13} />
                              <span>Mejor ronda: {rec.bestRound}</span>
                            </>
                          ) : (
                            <span>Sin jugar aún</span>
                          )}
                        </span>
                        <button
                          type="button"
                          className="v2-btn-primary v2-btn-sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            startMap(map);
                          }}
                        >
                          <span>Jugar</span>
                          <ArrowRightIcon size={14} />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {/* ENCICLOPEDIA DE MONOS */}
        {screen === 'monkeys' && (
          <div className="v2-subpage">
            <header className="v2-sub-header">
              <div className="v2-sub-left">
                <button type="button" className="v2-back-btn" onClick={() => setScreen('menu')}>
                  <BackIcon size={15} />
                  <span>Menú</span>
                </button>
                <div>
                  <h1>Escuadrón de Monos</h1>
                  <p>Cada mono tiene un rol único y 3 niveles reales de mejora en partida</p>
                </div>
              </div>
              <button
                type="button"
                className="v2-icon-btn v2-switch-btn"
                onClick={() => navigate('/')}
                title="Volver al selector de versiones"
              >
                <SwitchIcon size={15} />
                <span>Cambiar versión</span>
              </button>
            </header>

            <div className="v2-monkeys-grid">
              {MONKEY_ORDER.map((id) => {
                const m = V2_MONKEYS[id];
                return (
                  <article key={id} className="v2-monkey-card">
                    <div className="v2-monkey-head">
                      <img src={m.imagen} alt={m.nombre} />
                      <div>
                        <span className="v2-monkey-role">{m.rol}</span>
                        <h3>{m.nombre}</h3>
                        <span className="v2-monkey-cost">
                          <CoinIcon size={13} />
                          <span>Coste inicial: {m.precio}</span>
                        </span>
                      </div>
                    </div>
                    <p className="v2-monkey-desc">{m.descripcion}</p>
                    <p className="v2-monkey-special">
                      <SparkleIcon size={13} />
                      <span>{m.especial}</span>
                    </p>
                    <div className="v2-levels-table">
                      {m.levels.map((lv, i) => (
                        <div key={lv.title} className="v2-level-row">
                          <strong>Nv.{i + 1} · {lv.title}</strong>
                          <span>Daño {lv.damage} · Rango {lv.range} · {lv.fireRate}/s</span>
                        </div>
                      ))}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {/* RANKING LOCAL */}
        {screen === 'ranking' && (
          <div className="v2-subpage">
            <header className="v2-sub-header">
              <div className="v2-sub-left">
                <button type="button" className="v2-back-btn" onClick={() => setScreen('menu')}>
                  <BackIcon size={15} />
                  <span>Menú</span>
                </button>
                <div>
                  <h1 className="v2-title-with-icon">
                    <TrophyIcon size={24} />
                    <span>Ranking de la Selva</span>
                  </h1>
                  <p>Mejores partidas guardadas en este navegador</p>
                </div>
              </div>
              <button
                type="button"
                className="v2-icon-btn v2-switch-btn"
                onClick={() => navigate('/')}
                title="Volver al selector de versiones"
              >
                <SwitchIcon size={15} />
                <span>Cambiar versión</span>
              </button>
            </header>

            <div className="v2-ranking-board">
              {ranking.map((entry, idx) => (
                <div key={entry.id} className={`v2-rank-row ${idx < 3 ? `top-${idx + 1}` : ''}`}>
                  <span className="v2-rank-pos">#{idx + 1}</span>
                  <div className="v2-rank-player">
                    <strong>{entry.nombre}</strong>
                    <small>{entry.mapa} · {entry.dificultad} · {entry.fecha}</small>
                  </div>
                  <div className="v2-rank-metrics">
                    <span>Ronda {entry.ronda}</span>
                    <span className="v2-rank-pops">
                      <BalloonIcon size={14} />
                      <span>{entry.pops}</span>
                    </span>
                    <strong className="v2-rank-score">{entry.puntuacion} pts</strong>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TUTORIAL INTERACTIVO CON EL MONO ANCIANO */}
        {screen === 'tutorial' && (
          <V2Tutorial
            onExitToMenu={() => setScreen('menu')}
            onGoToLevels={() => {
              refreshPersistence();
              setScreen('levels');
            }}
          />
        )}

        {/* PARTIDA ACTIVA 60 FPS */}
        {screen === 'game' && (
          <V2Game
            map={selectedMap}
            difficulty={DIFFICULTIES[difficultyKey]}
            onExitToLevels={() => {
              refreshPersistence();
              setScreen('levels');
            }}
            onExitToMenu={() => {
              refreshPersistence();
              setScreen('menu');
            }}
            onRankingSaved={refreshPersistence}
          />
        )}
      </div>
    </>
  );
}

export default V2App;
