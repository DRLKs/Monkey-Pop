import monoBasico from '../assets/images/monkeys/monoBasico.webp';
import monoArco from '../assets/images/monkeys/monoArco.webp';
import monoFusil from '../assets/images/monkeys/monoFusil.webp';
import monoArtificiero from '../assets/images/monkeys/monoArtificiero.webp';
import monoFrancotirador from '../assets/images/monkeys/monoFrancotirador.webp';
import monoLaser from '../assets/images/monkeys/monoLaser.webp';

import globoAmarillo from '../assets/images/globos/globoAmarillo.webp';
import globoRosa from '../assets/images/globos/globo_rosa1.webp';
import globoMorado from '../assets/images/globos/globo_morado1.webp';
import globoAzul from '../assets/images/globos/globo_azul1.webp';
import globoVerde1 from '../assets/images/globos/globo_verde1.webp';
import globoCeleste from '../assets/images/globos/globo_celeste1.webp';
import globoRojo from '../assets/images/globos/globoRojo.webp';
import globoFuxia from '../assets/images/globos/globo_fuxia1.webp';
import globoVerdeClaro from '../assets/images/globos/globoVerdeClaro.webp';
import globoVerde from '../assets/images/globos/globoVerde.webp';
import globoMalvado from '../assets/images/tutorial/globoMalvado.webp';

export const CANVAS_W = 960;
export const CANVAS_H = 540;

export const BALLOON_SPRITES = {
  1: { img: globoAmarillo, color: '#d9a72b', radius: 14, speed: 70 },
  2: { img: globoRosa, color: '#d46a8c', radius: 15, speed: 80 },
  3: { img: globoMorado, color: '#8a56ac', radius: 15, speed: 88 },
  4: { img: globoAzul, color: '#3b82b8', radius: 16, speed: 97 },
  5: { img: globoVerde1, color: '#467d3b', radius: 16, speed: 104 },
  6: { img: globoCeleste, color: '#2b8fa3', radius: 17, speed: 110 },
  7: { img: globoRojo, color: '#c73e3a', radius: 17, speed: 116 },
  8: { img: globoFuxia, color: '#be4d7a', radius: 18, speed: 122 },
  9: { img: globoVerdeClaro, color: '#6d9140', radius: 18, speed: 126 },
  10: { img: globoVerde, color: '#2f6330', radius: 19, speed: 132 },
  miniboss: { img: globoMalvado, color: '#c26a26', radius: 23, speed: 62 },
  boss: { img: globoMalvado, color: '#a82424', radius: 28, speed: 52 }
};

export const TARGET_MODES = [
  { id: 'first', label: 'Primero' },
  { id: 'strong', label: 'Más fuerte' },
  { id: 'last', label: 'Último' },
  { id: 'close', label: 'Cercano' }
];

export const V2_MONKEYS = {
  basico: {
    id: 'basico',
    nombre: 'Mono Básico',
    rol: 'Equilibrado',
    imagen: monoBasico,
    precio: 100,
    color: '#d98a2b',
    descripcion: 'Lanza dardos afilados con buena cadencia. Económico e ideal para abrir la defensa.',
    especial: 'A Nivel 3 lanza dardos dobles en abanico.',
    projectile: 'dart',
    levels: [
      { damage: 1, range: 130, fireRate: 1.55, pierce: 1, splash: 0, multiShot: 1, upgradeCost: 85, title: 'Dardos Rápidos' },
      { damage: 2, range: 155, fireRate: 2.0, pierce: 2, splash: 0, multiShot: 1, upgradeCost: 150, title: 'Dardos Afilados' },
      { damage: 2, range: 180, fireRate: 2.45, pierce: 2, splash: 0, multiShot: 2, upgradeCost: 0, title: 'Maestro Doble Dardo' }
    ]
  },
  arco: {
    id: 'arco',
    nombre: 'Mono Arquero',
    rol: 'Perforación',
    imagen: monoArco,
    precio: 145,
    color: '#4e853c',
    descripcion: 'Dispara flechas veloces que atraviesan varios globos alineados a la vez.',
    especial: 'Cada flecha perfora hasta 5 globos al máximo nivel.',
    projectile: 'arrow',
    levels: [
      { damage: 2, range: 165, fireRate: 1.25, pierce: 2, splash: 0, multiShot: 1, upgradeCost: 120, title: 'Arco de Bambú' },
      { damage: 3, range: 195, fireRate: 1.55, pierce: 3, splash: 0, multiShot: 1, upgradeCost: 200, title: 'Flechas Perforantes' },
      { damage: 4, range: 225, fireRate: 1.9, pierce: 5, splash: 0, multiShot: 1, upgradeCost: 0, title: 'Arquero Legendario' }
    ]
  },
  fusil: {
    id: 'fusil',
    nombre: 'Mono Fusilero',
    rol: 'Cadencia Alta',
    imagen: monoFusil,
    precio: 215,
    color: '#3a78b5',
    descripcion: 'Rifle de asalto de gran alcance y cadencia constante para controlar oleadas largas.',
    especial: 'Disparos de alta velocidad con munición perforante a Nivel 3.',
    projectile: 'bullet',
    levels: [
      { damage: 2, range: 190, fireRate: 2.5, pierce: 1, splash: 0, multiShot: 1, upgradeCost: 165, title: 'Rifle Táctico' },
      { damage: 3, range: 220, fireRate: 3.3, pierce: 1, splash: 0, multiShot: 1, upgradeCost: 255, title: 'Cargador Ampliado' },
      { damage: 4, range: 250, fireRate: 4.1, pierce: 2, splash: 0, multiShot: 1, upgradeCost: 0, title: 'Comando Selva' }
    ]
  },
  artificiero: {
    id: 'artificiero',
    nombre: 'Mono Artificiero',
    rol: 'Daño en Área',
    imagen: monoArtificiero,
    precio: 260,
    color: '#d96b27',
    descripcion: 'Lanza cohetes explosivos que detonan al impactar, dañando a todos los globos cercanos.',
    especial: 'Explosión expansiva ideal contra grupos densos de globos.',
    projectile: 'rocket',
    levels: [
      { damage: 4, range: 175, fireRate: 0.78, pierce: 1, splash: 62, multiShot: 1, upgradeCost: 205, title: 'Cohetes Estándar' },
      { damage: 7, range: 205, fireRate: 0.95, pierce: 1, splash: 80, multiShot: 1, upgradeCost: 315, title: 'Ojiva Pesada' },
      { damage: 12, range: 235, fireRate: 1.15, pierce: 1, splash: 102, multiShot: 1, upgradeCost: 0, title: 'Mega Bombardeo' }
    ]
  },
  laser: {
    id: 'laser',
    nombre: 'Mono Láser',
    rol: 'Rayo Continuo',
    imagen: monoLaser,
    precio: 340,
    color: '#2b8fa3',
    descripcion: 'Dispara haces láser instantáneos de altísima frecuencia que derriten globos.',
    especial: 'Impacto instantáneo sin tiempo de vuelo y salto a objetivo secundario a Nv.3.',
    projectile: 'laser',
    levels: [
      { damage: 2, range: 165, fireRate: 4.2, pierce: 1, splash: 0, multiShot: 1, upgradeCost: 245, title: 'Haz Fotónico' },
      { damage: 3, range: 195, fireRate: 5.4, pierce: 1, splash: 0, multiShot: 1, upgradeCost: 365, title: 'Sobrecarga Plasma' },
      { damage: 5, range: 225, fireRate: 6.6, pierce: 2, splash: 0, multiShot: 1, upgradeCost: 0, title: 'Hiper-Láser Prismático' }
    ]
  },
  francotirador: {
    id: 'francotirador',
    nombre: 'Mono Francotirador',
    rol: 'Daño Masivo',
    imagen: monoFrancotirador,
    precio: 440,
    color: '#8a56ac',
    descripcion: 'Alcance casi global y disparo instantáneo devastador contra globos resistentes y jefes.',
    especial: 'Dispara a través de todo el mapa con críticos devastadores a Nivel 3.',
    projectile: 'sniper',
    levels: [
      { damage: 12, range: 430, fireRate: 0.62, pierce: 1, splash: 0, multiShot: 1, upgradeCost: 325, title: 'Mira Telescópica' },
      { damage: 22, range: 540, fireRate: 0.82, pierce: 1, splash: 0, multiShot: 1, upgradeCost: 465, title: 'Calibre Pesado' },
      { damage: 42, range: 720, fireRate: 1.05, pierce: 1, splash: 0, multiShot: 1, upgradeCost: 0, title: 'Cazador de Jefes' }
    ]
  }
};

export const MONKEY_ORDER = ['basico', 'arco', 'fusil', 'artificiero', 'laser', 'francotirador'];

export const DIFFICULTIES = {
  facil: {
    id: 'facil',
    nombre: 'Fácil',
    vidas: 100,
    monedas: 190,
    speedMult: 0.9,
    rewardMult: 1.12,
    color: '#6b9e4b'
  },
  normal: {
    id: 'normal',
    nombre: 'Normal',
    vidas: 50,
    monedas: 150,
    speedMult: 1.02,
    rewardMult: 1.0,
    color: '#e0b341'
  },
  dificil: {
    id: 'dificil',
    nombre: 'Difícil',
    vidas: 25,
    monedas: 130,
    speedMult: 1.18,
    rewardMult: 0.9,
    color: '#d9534f'
  }
};

export const V2_MAPS = [
  {
    id: 'diagonal',
    nombre: 'Sendero Diagonal',
    dificultad: 'Fácil',
    badge: 'Clásico 2024',
    descripcion: 'El mítico mapa diagonal de 2024 remasterizado con curvas suaves y ríos laterales.',
    pathStyle: 'dirt',
    pathWidth: 46,
    waypoints: [
      { x: -24, y: 78 },
      { x: 210, y: 78 },
      { x: 350, y: 195 },
      { x: 560, y: 265 },
      { x: 740, y: 415 },
      { x: 984, y: 465 }
    ],
    ponds: [
      { x: 110, y: 455, rx: 125, ry: 85, rot: 0.35 },
      { x: 865, y: 82, rx: 120, ry: 82, rot: 0.4 }
    ],
    flowers: [
      { x: 300, y: 90, color: '#d46a8c' },
      { x: 480, y: 145, color: '#6b9cc4' },
      { x: 245, y: 315, color: '#d9777f' },
      { x: 640, y: 140, color: '#e3b341' },
      { x: 515, y: 420, color: '#d46a8c' },
      { x: 790, y: 280, color: '#6b9cc4' }
    ]
  },
  {
    id: 'valle_z',
    nombre: 'Valle en Z',
    dificultad: 'Normal',
    badge: 'Clásico 2024',
    descripcion: 'Recorrido serpenteante en zig-zag con amplias zonas centrales para torres de área.',
    pathStyle: 'dirt',
    pathWidth: 44,
    waypoints: [
      { x: 125, y: -24 },
      { x: 125, y: 115 },
      { x: 760, y: 115 },
      { x: 760, y: 240 },
      { x: 210, y: 240 },
      { x: 210, y: 375 },
      { x: 810, y: 375 },
      { x: 810, y: 472 },
      { x: 330, y: 472 },
      { x: 330, y: 564 }
    ],
    ponds: [
      { x: 70, y: 470, rx: 95, ry: 75, rot: 0.25 },
      { x: 895, y: 65, rx: 88, ry: 68, rot: -0.25 }
    ],
    flowers: [
      { x: 460, y: 55, color: '#e3b341' },
      { x: 490, y: 178, color: '#d46a8c' },
      { x: 485, y: 308, color: '#6b9cc4' },
      { x: 110, y: 300, color: '#d9777f' },
      { x: 885, y: 310, color: '#d46a8c' }
    ]
  },
  {
    id: 'espiral',
    nombre: 'Espiral de la Selva',
    dificultad: 'Normal',
    badge: 'Clásico 2024',
    descripcion: 'Los globos rodean el corazón de la selva antes de escapar por el este.',
    pathStyle: 'dirt',
    pathWidth: 44,
    waypoints: [
      { x: -24, y: 270 },
      { x: 195, y: 270 },
      { x: 195, y: 110 },
      { x: 715, y: 110 },
      { x: 715, y: 430 },
      { x: 420, y: 430 },
      { x: 420, y: 270 },
      { x: 984, y: 270 }
    ],
    ponds: [
      { x: 60, y: 65, rx: 72, ry: 55, rot: -0.3 },
      { x: 895, y: 75, rx: 76, ry: 56, rot: 0.3 },
      { x: 72, y: 472, rx: 84, ry: 58, rot: 0.2 },
      { x: 895, y: 470, rx: 76, ry: 56, rot: -0.25 }
    ],
    flowers: [
      { x: 320, y: 200, color: '#d46a8c' },
      { x: 565, y: 185, color: '#6b9cc4' },
      { x: 575, y: 350, color: '#e3b341' },
      { x: 295, y: 375, color: '#d9777f' }
    ]
  },
  {
    id: 'lago',
    nombre: 'Bucle del Lago',
    dificultad: 'Difícil',
    badge: 'Clásico 2024',
    descripcion: 'Los globos entran y salen por el oeste bordeando un lago cristalino.',
    pathStyle: 'dirt',
    pathWidth: 44,
    waypoints: [
      { x: -24, y: 175 },
      { x: 750, y: 175 },
      { x: 750, y: 82 },
      { x: 525, y: 82 },
      { x: 525, y: 335 },
      { x: 235, y: 335 },
      { x: 235, y: 445 },
      { x: -24, y: 445 }
    ],
    ponds: [
      { x: 765, y: 375, rx: 118, ry: 82, rot: -0.15 }
    ],
    flowers: [
      { x: 180, y: 95, color: '#d46a8c' },
      { x: 365, y: 255, color: '#e3b341' },
      { x: 640, y: 250, color: '#6b9cc4' },
      { x: 430, y: 445, color: '#d9777f' },
      { x: 875, y: 140, color: '#d46a8c' }
    ]
  },
  {
    id: 'templo',
    nombre: 'Cruce del Templo',
    dificultad: 'Experto',
    badge: 'Boceto Original',
    descripcion: 'Inspirado directamente en el boceto original de 2024: camino empedrado con cruces y estanques.',
    pathStyle: 'stone',
    pathWidth: 44,
    waypoints: [
      { x: -24, y: 225 },
      { x: 720, y: 225 },
      { x: 720, y: 380 },
      { x: 420, y: 380 },
      { x: 420, y: 564 }
    ],
    customWaypoints: [
      { x: -24, y: 225 },
      { x: 295, y: 225 },
      { x: 295, y: 95 },
      { x: 485, y: 95 },
      { x: 485, y: 225 },
      { x: 730, y: 225 },
      { x: 730, y: 375 },
      { x: 445, y: 375 },
      { x: 445, y: 564 }
    ],
    ponds: [
      { x: 125, y: 105, rx: 72, ry: 52, rot: -0.2 },
      { x: 855, y: 335, rx: 78, ry: 60, rot: 0.15 }
    ],
    flowers: [
      { x: 130, y: 360, color: '#9c6bb5' },
      { x: 165, y: 415, color: '#cc688d' },
      { x: 830, y: 465, color: '#c95763' },
      { x: 870, y: 435, color: '#d9777f' },
      { x: 605, y: 145, color: '#e3b341' },
      { x: 385, y: 295, color: '#5897b8' }
    ]
  }
];

export function getMapWaypoints(map) {
  return map.customWaypoints || map.waypoints;
}

/**
 * Genera oleadas 100% INFINITAS sin tope en ronda 30:
 * - Escalado progresivo y desafiante desde ronda 3-4
 * - Mini-jefes cada 5 rondas (5, 15, 25, 35...)
 * - Jefes blindados cada 10 rondas (10, 20, 30, 40...)
 * - Enjambres rápidos en rondas 7, 13, 19, 31, 37...
 */
export function buildWave(round) {
  const wave = [];
  const pushGroup = (count, hp, gap = 0.48, opts = {}) => {
    const { isBoss = false, isMiniBoss = false, isFast = false, speedMult = 1 } = opts;
    for (let i = 0; i < count; i++) {
      wave.push({ hp, gap, isBoss, isMiniBoss, isFast, speedMult });
    }
  };

  if (round === 1) {
    pushGroup(12, 1, 0.68);
    return wave;
  }
  if (round === 2) {
    pushGroup(10, 1, 0.5);
    pushGroup(7, 2, 0.56);
    return wave;
  }
  if (round === 3) {
    pushGroup(10, 2, 0.44);
    pushGroup(8, 3, 0.48);
    return wave;
  }
  if (round === 4) {
    pushGroup(12, 2, 0.36);
    pushGroup(10, 3, 0.42);
    pushGroup(5, 4, 0.48);
    return wave;
  }

  const isBossRound = round % 10 === 0;
  const isMiniBossRound = !isBossRound && round % 5 === 0;
  const isFastSwarm = !isBossRound && !isMiniBossRound && round >= 7 && (round - 7) % 6 === 0;

  const baseHp = Math.max(
    2,
    Math.round(round * 1.15 + Math.pow(Math.max(0, round - 10), 1.3) * 0.42)
  );
  const baseGap = Math.max(0.13, 0.48 - round * 0.01);

  if (isBossRound) {
    const tier = round / 10;
    const bossCount = Math.min(8, tier);
    const bossHp = Math.round(145 + (tier - 1) * 190 + Math.pow(tier - 1, 2) * 65);
    const escortCount = Math.min(26, 8 + tier * 4);

    pushGroup(escortCount, Math.max(4, Math.round(baseHp * 0.9)), Math.max(0.16, baseGap));
    pushGroup(bossCount, bossHp, 1.35, { isBoss: true });
    pushGroup(Math.ceil(escortCount * 0.85), Math.round(baseHp * 1.15), Math.max(0.15, baseGap * 0.9), {
      isFast: tier >= 2,
      speedMult: tier >= 2 ? 1.18 : 1
    });
    return wave;
  }

  if (isMiniBossRound) {
    const miniCount = Math.min(6, 1 + Math.floor(round / 15));
    const miniHp = Math.round(48 + round * 10.5 + Math.pow(Math.max(0, round - 5), 1.32) * 2.1);
    const vanguard = Math.min(22, 8 + Math.floor(round * 0.45));

    pushGroup(vanguard, Math.max(3, Math.round(baseHp * 0.85)), Math.max(0.18, baseGap));
    pushGroup(miniCount, miniHp, 1.05, { isMiniBoss: true });
    pushGroup(Math.ceil(vanguard * 0.8), Math.round(baseHp * 1.1), Math.max(0.16, baseGap * 0.92));
    return wave;
  }

  if (isFastSwarm) {
    const swarmCount = Math.min(65, 22 + Math.floor(round * 1.15));
    const fastHp = Math.max(2, Math.round(baseHp * 0.72));
    const fastGap = Math.max(0.11, 0.27 - round * 0.003);

    pushGroup(Math.floor(swarmCount * 0.6), fastHp, fastGap, { isFast: true, speedMult: 1.38 });
    pushGroup(Math.ceil(swarmCount * 0.4), Math.round(fastHp * 1.35), fastGap * 1.15, {
      isFast: true,
      speedMult: 1.32
    });
    return wave;
  }

  // Oleada estándar con escalado infinito y variedad táctica
  const totalCount = Math.min(68, Math.round(16 + round * 1.05));
  const firstHalf = Math.floor(totalCount * 0.5);
  const secondHalf = totalCount - firstHalf;

  pushGroup(firstHalf, baseHp, baseGap);
  if (round >= 11) {
    const runners = Math.min(14, 4 + Math.floor(round * 0.22));
    pushGroup(runners, Math.max(3, Math.round(baseHp * 0.85)), Math.max(0.14, baseGap * 0.72), {
      isFast: true,
      speedMult: 1.26
    });
  }
  pushGroup(secondHalf, Math.round(baseHp * 1.32), Math.max(0.14, baseGap * 0.92));

  return wave;
}

const RANKING_KEY = 'monkeyPopV2Ranking';
const RECORDS_KEY = 'monkeyPopV2Records';

export function getRanking() {
  try {
    const raw = localStorage.getItem(RANKING_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return [
    { id: 'seed-1', nombre: 'Grupo A (2024)', mapa: 'Sendero Diagonal', dificultad: 'Normal', ronda: 18, pops: 420, puntuacion: 4850, fecha: '2024' },
    { id: 'seed-2', nombre: 'Mono Anciano', mapa: 'Cruce del Templo', dificultad: 'Difícil', ronda: 14, pops: 310, puntuacion: 3920, fecha: '2024' },
    { id: 'seed-3', nombre: 'Defensor Selva', mapa: 'Valle en Z', dificultad: 'Normal', ronda: 10, pops: 215, puntuacion: 2400, fecha: '2024' }
  ];
}

export function saveRankingEntry(entry) {
  const list = getRanking();
  const next = [
    ...list,
    {
      ...entry,
      id: `run-${Date.now()}`,
      fecha: new Date().toLocaleDateString('es-ES')
    }
  ]
    .sort((a, b) => b.puntuacion - a.puntuacion)
    .slice(0, 12);
  try {
    localStorage.setItem(RANKING_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function getMapRecords() {
  try {
    const raw = localStorage.getItem(RECORDS_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return {};
}

export function saveMapRecord(mapId, round, won) {
  const records = getMapRecords();
  const prev = records[mapId] || { bestRound: 0, won: false };
  records[mapId] = {
    bestRound: Math.max(prev.bestRound, round),
    won: prev.won || won
  };
  try {
    localStorage.setItem(RECORDS_KEY, JSON.stringify(records));
  } catch {
    // ignore
  }
  return records;
}
