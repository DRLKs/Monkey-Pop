import { CANVAS_H, CANVAS_W } from './v2Data';

/**
 * Caché de capas estáticas pre-renderizadas por mapa (offscreen canvas 960x540)
 * y obstáculos decorativos deterministas.
 */
const sceneryCache = new Map();
const obstacleCache = new Map();
const ambientParticlesCache = new Map();

// Generador pseudoaleatorio determinista (Mulberry32) para que cada mapa sea consistente
function hashString(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createRng(seedStr) {
  let a = hashString(seedStr);
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function distToSeg(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - ax, py - ay);
  let t = ((px - ax) * dx + (py - ay) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function minDistToPath(x, y, pathData) {
  let minD = Infinity;
  for (const seg of pathData.segs) {
    const d = distToSeg(x, y, seg.a.x, seg.a.y, seg.b.x, seg.b.y);
    if (d < minD) minD = d;
  }
  return minD;
}

function isNearPond(x, y, ponds, pad = 16) {
  for (const pond of ponds || []) {
    const cos = Math.cos(-(pond.rot || 0));
    const sin = Math.sin(-(pond.rot || 0));
    const dx = x - pond.x;
    const dy = y - pond.y;
    const lx = dx * cos - dy * sin;
    const ly = dx * sin + dy * cos;
    const rx = pond.rx + pad;
    const ry = pond.ry + pad;
    if ((lx * lx) / (rx * rx) + (ly * ly) / (ry * ry) < 1) return true;
  }
  return false;
}

/**
 * Genera y cachea los elementos decorativos con colisión (rocas grandes / árboles interiores)
 * ubicados en zonas secundarias/periféricas para no bloquear áreas tácticas clave.
 */
export function getSceneryObstacles(map, pathData) {
  if (obstacleCache.has(map.id)) return obstacleCache.get(map.id);

  const rng = createRng(`${map.id}_obstacles_v2`);
  const obstacles = [];
  const pathClear = (map.pathWidth || 44) * 0.5 + 34;

  // 1. Árboles perimetrales (bordes del escenario, enmarcan la selva)
  const edgeCandidates = [];
  for (let x = 10; x <= CANVAS_W - 10; x += 38) {
    edgeCandidates.push({ x: x + (rng() - 0.5) * 20, y: 12 + rng() * 14 });
    edgeCandidates.push({ x: x + (rng() - 0.5) * 20, y: CANVAS_H - 12 - rng() * 14 });
  }
  for (let y = 36; y <= CANVAS_H - 36; y += 40) {
    edgeCandidates.push({ x: 12 + rng() * 14, y: y + (rng() - 0.5) * 18 });
    edgeCandidates.push({ x: CANVAS_W - 12 - rng() * 14, y: y + (rng() - 0.5) * 18 });
  }

  for (const pt of edgeCandidates) {
    if (minDistToPath(pt.x, pt.y, pathData) < pathClear + 6) continue;
    if (isNearPond(pt.x, pt.y, map.ponds, 14)) continue;
    const overlaps = obstacles.some((o) => Math.hypot(o.x - pt.x, o.y - pt.y) < 30);
    if (overlaps) continue;
    const r = 18 + rng() * 11;
    const kind = rng() < 0.24 ? 'palm' : 'tree';
    obstacles.push({ x: pt.x, y: pt.y, r, kind, seed: rng(), edge: true });
  }

  // 2. Rocas con musgo y troncos en rincones alejados del camino (muy pocos interiores)
  let interiorRocks = 0;
  let attempts = 0;
  while (interiorRocks < 5 && attempts < 140) {
    attempts++;
    const x = 52 + rng() * (CANVAS_W - 104);
    const y = 48 + rng() * (CANVAS_H - 96);
    // Preferir zonas alejadas del camino para no estorbar buenos puntos de torre
    const dPath = minDistToPath(x, y, pathData);
    if (dPath < pathClear + 46) continue;
    if (isNearPond(x, y, map.ponds, 22)) continue;
    if (obstacles.some((o) => Math.hypot(o.x - x, o.y - y) < 62)) continue;

    const kind = interiorRocks < 3 ? 'rock' : 'log';
    const r = kind === 'rock' ? 14 + rng() * 6 : 15 + rng() * 5;
    obstacles.push({ x, y, r, kind, seed: rng(), edge: false });
    interiorRocks++;
  }

  obstacleCache.set(map.id, obstacles);
  return obstacles;
}

// ---------- Funciones de dibujo orgánico ----------

function drawForestFloor(ctx, map, rng) {
  // Base verde bosque profundo
  const baseGrad = ctx.createLinearGradient(0, 0, CANVAS_W, CANVAS_H);
  baseGrad.addColorStop(0, '#2b4720');
  baseGrad.addColorStop(0.45, '#335226');
  baseGrad.addColorStop(1, '#233b1a');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Parches amplios de terreno musgoso y sombra de copa
  for (let i = 0; i < 42; i++) {
    const x = rng() * CANVAS_W;
    const y = rng() * CANVAS_H;
    const rx = 50 + rng() * 110;
    const ry = 35 + rng() * 80;
    const rot = rng() * Math.PI;
    const tone = rng();
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    if (tone < 0.4) {
      ctx.fillStyle = 'rgba(28, 48, 21, 0.36)'; // sombra bosque
    } else if (tone < 0.78) {
      ctx.fillStyle = 'rgba(71, 107, 50, 0.24)'; // musgo oliva
    } else {
      ctx.fillStyle = 'rgba(98, 126, 62, 0.14)'; // claro cálido
    }
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Claros de luz solar suaves
  for (let i = 0; i < 5; i++) {
    const cx = 140 + rng() * (CANVAS_W - 280);
    const cy = 90 + rng() * (CANVAS_H - 180);
    const rad = 110 + rng() * 110;
    const sunGrad = ctx.createRadialGradient(cx, cy, 8, cx, cy, rad);
    sunGrad.addColorStop(0, 'rgba(182, 198, 106, 0.13)');
    sunGrad.addColorStop(0.55, 'rgba(130, 158, 72, 0.05)');
    sunGrad.addColorStop(1, 'rgba(130, 158, 72, 0)');
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Briznas de hierba y textura orgánica fina
  for (let i = 0; i < 520; i++) {
    const gx = rng() * CANVAS_W;
    const gy = rng() * CANVAS_H;
    const len = 4 + rng() * 6;
    const lean = (rng() - 0.5) * 4;
    ctx.strokeStyle = rng() < 0.5 ? 'rgba(78, 114, 54, 0.42)' : 'rgba(26, 44, 19, 0.45)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.quadraticCurveTo(gx + lean * 0.5, gy - len * 0.5, gx + lean, gy - len);
    ctx.stroke();
  }
}

function drawPondStatic(ctx, pond, rng) {
  ctx.save();
  ctx.translate(pond.x, pond.y);
  ctx.rotate(pond.rot || 0);

  // Anillo de vegetación húmeda / musgo oscuro
  ctx.fillStyle = '#253d1c';
  ctx.beginPath();
  ctx.ellipse(0, 0, pond.rx + 15, pond.ry + 15, 0, 0, Math.PI * 2);
  ctx.fill();

  // Orilla de arena y tierra húmeda
  const shoreGrad = ctx.createRadialGradient(0, 0, Math.min(pond.rx, pond.ry) * 0.7, 0, 0, pond.rx + 10);
  shoreGrad.addColorStop(0, '#7d6847');
  shoreGrad.addColorStop(0.7, '#9e845c');
  shoreGrad.addColorStop(1, '#594b34');
  ctx.fillStyle = shoreGrad;
  ctx.beginPath();
  ctx.ellipse(0, 0, pond.rx + 9, pond.ry + 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Piedrecillas de orilla
  const stoneCount = Math.floor((pond.rx + pond.ry) * 0.18);
  for (let i = 0; i < stoneCount; i++) {
    const a = (Math.PI * 2 * i) / stoneCount + rng() * 0.35;
    const sx = Math.cos(a) * (pond.rx + 3 + rng() * 5);
    const sy = Math.sin(a) * (pond.ry + 3 + rng() * 5);
    ctx.fillStyle = rng() < 0.5 ? '#7c8279' : '#9aa096';
    ctx.beginPath();
    ctx.ellipse(sx, sy, 3 + rng() * 4.5, 2 + rng() * 3, a, 0, Math.PI * 2);
    ctx.fill();
  }

  // Agua turquesa natural (profundidad por capas)
  const wGrad = ctx.createRadialGradient(-pond.rx * 0.18, -pond.ry * 0.18, 6, 0, 0, Math.max(pond.rx, pond.ry));
  wGrad.addColorStop(0, '#2b8fa3');
  wGrad.addColorStop(0.55, '#1d6f82');
  wGrad.addColorStop(1, '#124a59');
  ctx.fillStyle = wGrad;
  ctx.beginPath();
  ctx.ellipse(0, 0, pond.rx, pond.ry, 0, 0, Math.PI * 2);
  ctx.fill();

  // Sombra interior de la orilla
  ctx.strokeStyle = 'rgba(10, 36, 44, 0.45)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(0, 0, pond.rx - 2, pond.ry - 2, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Nenúfares (lily pads)
  const padCount = Math.max(3, Math.floor((pond.rx * pond.ry) / 2100));
  for (let i = 0; i < padCount; i++) {
    const a = rng() * Math.PI * 2;
    const dist = 0.25 + rng() * 0.5;
    const px = Math.cos(a) * pond.rx * dist;
    const py = Math.sin(a) * pond.ry * dist;
    const pr = 7 + rng() * 6;
    const notch = rng() * Math.PI * 2;

    // Sombra bajo el nenúfar
    ctx.fillStyle = 'rgba(8, 34, 42, 0.35)';
    ctx.beginPath();
    ctx.arc(px + 2, py + 2.5, pr, 0, Math.PI * 2);
    ctx.fill();

    // Hoja de nenúfar
    ctx.fillStyle = rng() < 0.5 ? '#3a6b31' : '#4a7c3a';
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.arc(px, py, pr, notch + 0.25, notch + Math.PI * 2 - 0.25);
    ctx.closePath();
    ctx.fill();

    // Nervadura sutil
    ctx.strokeStyle = 'rgba(130, 168, 92, 0.35)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + Math.cos(notch + Math.PI) * pr * 0.8, py + Math.sin(notch + Math.PI) * pr * 0.8);
    ctx.stroke();

    // Flor de loto ocasional
    if (rng() < 0.42) {
      for (let k = 0; k < 6; k++) {
        const fa = (Math.PI * 2 * k) / 6;
        ctx.fillStyle = k % 2 === 0 ? '#f6d5d9' : '#eab3be';
        ctx.beginPath();
        ctx.ellipse(px + Math.cos(fa) * 3.2, py + Math.sin(fa) * 3.2, 2.8, 1.5, fa, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#e5b94c';
      ctx.beginPath();
      ctx.arc(px, py, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Juncos y cañas en la orilla
  const reedClusters = 5 + Math.floor(rng() * 4);
  for (let c = 0; c < reedClusters; c++) {
    const a = rng() * Math.PI * 2;
    const bx = Math.cos(a) * (pond.rx + 4);
    const by = Math.sin(a) * (pond.ry + 4);
    for (let r = 0; r < 4; r++) {
      const rx = bx + (rng() - 0.5) * 10;
      const ry = by + (rng() - 0.5) * 8;
      const h = 10 + rng() * 9;
      const lean = (rng() - 0.5) * 7;
      ctx.strokeStyle = '#3d5c2b';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.quadraticCurveTo(rx + lean * 0.4, ry - h * 0.6, rx + lean, ry - h);
      ctx.stroke();
      if (r === 0 && rng() < 0.65) {
        // Espiga de junco
        ctx.strokeStyle = '#6b4728';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(rx + lean * 0.72, ry - h * 0.72);
        ctx.lineTo(rx + lean * 0.96, ry - h * 0.96);
        ctx.stroke();
      }
    }
  }

  ctx.restore();
}

function drawDirtPath(ctx, map, pathData, rng) {
  const pw = map.pathWidth || 44;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const strokePath = (width, color) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    pathData.pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();
  };

  // Borde de transición herboso / tierra oscura
  strokePath(pw + 18, 'rgba(31, 49, 22, 0.55)');
  strokePath(pw + 10, '#624325');
  strokePath(pw + 3, '#7d5834');
  strokePath(pw - 4, '#a97f50');
  strokePath(pw - 14, '#c8a273');

  // Rodadas sutiles (surcos del camino)
  ctx.strokeStyle = 'rgba(105, 72, 39, 0.28)';
  ctx.lineWidth = 3.5;
  for (const offset of [-pw * 0.22, pw * 0.22]) {
    ctx.beginPath();
    for (let i = 0; i < pathData.segs.length; i++) {
      const seg = pathData.segs[i];
      const ang = Math.atan2(seg.b.y - seg.a.y, seg.b.x - seg.a.x);
      const nx = -Math.sin(ang) * offset;
      const ny = Math.cos(ang) * offset;
      ctx.moveTo(seg.a.x + nx, seg.a.y + ny);
      ctx.lineTo(seg.b.x + nx, seg.b.y + ny);
    }
    ctx.stroke();
  }

  // Guijarros, motas de arena y piedrecillas a lo largo del camino
  for (const seg of pathData.segs) {
    const steps = Math.max(4, Math.floor(seg.len / 11));
    const ang = Math.atan2(seg.b.y - seg.a.y, seg.b.x - seg.a.x);
    const nx = -Math.sin(ang);
    const ny = Math.cos(ang);

    for (let s = 0; s < steps; s++) {
      const t = (s + rng()) / steps;
      const side = (rng() - 0.5) * (pw - 6);
      const px = seg.a.x + (seg.b.x - seg.a.x) * t + nx * side;
      const py = seg.a.y + (seg.b.y - seg.a.y) * t + ny * side;

      ctx.fillStyle =
        rng() < 0.35
          ? 'rgba(92, 62, 34, 0.45)'
          : rng() < 0.7
            ? 'rgba(218, 188, 145, 0.45)'
            : 'rgba(126, 129, 120, 0.55)';
      ctx.beginPath();
      ctx.ellipse(px, py, 1.4 + rng() * 2.4, 1 + rng() * 1.6, rng() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }

    // Matas de hierba en los bordes del camino
    const edgeSteps = Math.max(2, Math.floor(seg.len / 28));
    for (let e = 0; e < edgeSteps; e++) {
      const t = (e + rng()) / edgeSteps;
      const sign = rng() < 0.5 ? -1 : 1;
      const ex = seg.a.x + (seg.b.x - seg.a.x) * t + nx * sign * (pw * 0.5 + 3 + rng() * 3);
      const ey = seg.a.y + (seg.b.y - seg.a.y) * t + ny * sign * (pw * 0.5 + 3 + rng() * 3);
      ctx.fillStyle = rng() < 0.5 ? '#2f4e22' : '#436630';
      ctx.beginPath();
      ctx.arc(ex, ey, 2.5 + rng() * 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawStonePath(ctx, map, pathData, rng) {
  const pw = map.pathWidth || 44;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const strokePath = (width, color) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    pathData.pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();
  };

  // Base de tierra musgosa y mortero oscuro
  strokePath(pw + 18, 'rgba(30, 48, 22, 0.55)');
  strokePath(pw + 10, '#495247');
  strokePath(pw + 2, '#5c635a');
  strokePath(pw - 2, '#686e66');

  // Losas individuales de piedra tallada a lo largo de cada segmento
  const stoneShades = ['#7c8279', '#8b9187', '#9aa096', '#adb3a8', '#737a70'];

  for (const seg of pathData.segs) {
    const ang = Math.atan2(seg.b.y - seg.a.y, seg.b.x - seg.a.x);
    const slabLen = 19;
    const count = Math.max(2, Math.floor(seg.len / slabLen));
    const rows = 2;
    const rowWidth = (pw - 6) / rows;

    for (let i = 0; i < count; i++) {
      const distAlong = (i + 0.5) * (seg.len / count);
      for (let r = 0; r < rows; r++) {
        const stagger = r % 2 === 0 ? 0 : slabLen * 0.35;
        const d = Math.min(seg.len - 4, distAlong + (stagger - slabLen * 0.17));
        const lateral = (r - (rows - 1) / 2) * rowWidth + (rng() - 0.5) * 1.6;

        const cx = seg.a.x + Math.cos(ang) * d - Math.sin(ang) * lateral;
        const cy = seg.a.y + Math.sin(ang) * d + Math.cos(ang) * lateral;

        const w = slabLen - 3.2 + (rng() - 0.5) * 2.2;
        const h = rowWidth - 3.2 + (rng() - 0.5) * 1.8;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(ang + (rng() - 0.5) * 0.08);

        // Sombra / junta de mortero
        ctx.fillStyle = '#3d443c';
        ctx.beginPath();
        ctx.roundRect(-w / 2 - 0.6, -h / 2 - 0.6, w + 1.2, h + 1.2, 3.2);
        ctx.fill();

        // Cuerpo de la losa
        ctx.fillStyle = stoneShades[Math.floor(rng() * stoneShades.length)];
        ctx.beginPath();
        ctx.roundRect(-w / 2, -h / 2, w, h, 2.8);
        ctx.fill();

        // Bisel iluminado superior
        ctx.strokeStyle = 'rgba(225, 232, 218, 0.28)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-w / 2 + 2, h / 2 - 2);
        ctx.lineTo(-w / 2 + 2, -h / 2 + 2);
        ctx.lineTo(w / 2 - 2, -h / 2 + 2);
        ctx.stroke();

        // Musgo ocasional en las esquinas de la losa
        if (rng() < 0.34) {
          ctx.fillStyle = rng() < 0.5 ? 'rgba(62, 95, 44, 0.72)' : 'rgba(79, 114, 54, 0.65)';
          const mx = (rng() < 0.5 ? -1 : 1) * (w * 0.34);
          const my = (rng() < 0.5 ? -1 : 1) * (h * 0.34);
          ctx.beginPath();
          ctx.ellipse(mx, my, 3.5 + rng() * 2.5, 2 + rng() * 2, rng() * Math.PI, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }
    }
  }

  // Esquinas / uniones reforzadas con losa redonda musgosa
  for (let i = 1; i < pathData.pts.length - 1; i++) {
    const p = pathData.pts[i];
    ctx.fillStyle = '#868d83';
    ctx.strokeStyle = '#3f463e';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(p.x, p.y, pw * 0.36, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function drawJungleTree(ctx, x, y, r, seed) {
  const rng = createRng(`tree_${Math.round(x)}_${Math.round(y)}_${Math.round(seed * 1000)}`);

  // Sombra proyectada en el suelo
  ctx.fillStyle = 'rgba(12, 24, 10, 0.38)';
  ctx.beginPath();
  ctx.ellipse(x + r * 0.32, y + r * 0.34, r * 1.12, r * 0.88, 0.25, 0, Math.PI * 2);
  ctx.fill();

  // Pequeño tronco visible en la base
  ctx.fillStyle = '#533922';
  ctx.beginPath();
  ctx.arc(x + r * 0.08, y + r * 0.14, r * 0.26, 0, Math.PI * 2);
  ctx.fill();

  // Capa 1: follaje profundo en sombra
  ctx.fillStyle = '#1b3114';
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI * 2 * i) / 6 + rng() * 0.4;
    const dist = r * (0.34 + rng() * 0.22);
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * dist, y + Math.sin(a) * dist, r * (0.55 + rng() * 0.16), 0, Math.PI * 2);
    ctx.fill();
  }

  // Capa 2: follaje medio bosque
  ctx.fillStyle = rng() < 0.5 ? '#2b4720' : '#315024';
  for (let i = 0; i < 5; i++) {
    const a = (Math.PI * 2 * i) / 5 + rng() * 0.5;
    const dist = r * (0.24 + rng() * 0.18);
    ctx.beginPath();
    ctx.arc(x - 1.5 + Math.cos(a) * dist, y - 2 + Math.sin(a) * dist, r * (0.48 + rng() * 0.14), 0, Math.PI * 2);
    ctx.fill();
  }

  // Capa 3: copa iluminada
  ctx.fillStyle = rng() < 0.5 ? '#426630' : '#4c7236';
  for (let i = 0; i < 3; i++) {
    const a = -Math.PI * 0.75 + i * 0.75 + rng() * 0.3;
    const dist = r * 0.22;
    ctx.beginPath();
    ctx.arc(x - 3 + Math.cos(a) * dist, y - 3.5 + Math.sin(a) * dist, r * 0.38, 0, Math.PI * 2);
    ctx.fill();
  }

  // Brillo cálido en la cima
  ctx.fillStyle = 'rgba(136, 166, 86, 0.35)';
  ctx.beginPath();
  ctx.arc(x - r * 0.2, y - r * 0.22, r * 0.24, 0, Math.PI * 2);
  ctx.fill();
}

function drawPalmTree(ctx, x, y, r, seed) {
  const rng = createRng(`palm_${Math.round(x)}_${Math.round(y)}_${Math.round(seed * 1000)}`);

  // Sombra
  ctx.fillStyle = 'rgba(12, 24, 10, 0.32)';
  ctx.beginPath();
  ctx.ellipse(x + r * 0.38, y + r * 0.35, r * 1.15, r * 0.75, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // Tronco curvo corto visto desde arriba
  ctx.strokeStyle = '#6e4e30';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 6, y + 8);
  ctx.quadraticCurveTo(x + 2, y + 3, x, y);
  ctx.stroke();

  // Frondas arqueadas de palmera
  const fronds = 7;
  const baseRot = rng() * Math.PI * 2;
  for (let i = 0; i < fronds; i++) {
    const a = baseRot + (Math.PI * 2 * i) / fronds + (rng() - 0.5) * 0.18;
    const len = r * (1.18 + rng() * 0.28);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);

    ctx.fillStyle = i % 2 === 0 ? '#365c27' : '#467031';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(len * 0.48, -r * 0.32, len, 0);
    ctx.quadraticCurveTo(len * 0.48, r * 0.26, 0, 0);
    ctx.fill();

    // Nervio central de la hoja
    ctx.strokeStyle = 'rgba(132, 162, 84, 0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(len * 0.9, 0);
    ctx.stroke();

    ctx.restore();
  }

  // Cocos en el centro
  ctx.fillStyle = '#5c3c20';
  for (let c = 0; c < 3; c++) {
    const ca = (Math.PI * 2 * c) / 3;
    ctx.beginPath();
    ctx.arc(x + Math.cos(ca) * 3.5, y + Math.sin(ca) * 3.5, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawMossyRock(ctx, x, y, r, seed) {
  const rng = createRng(`rock_${Math.round(x)}_${Math.round(y)}_${Math.round(seed * 1000)}`);

  // Sombra
  ctx.fillStyle = 'rgba(12, 22, 10, 0.35)';
  ctx.beginPath();
  ctx.ellipse(x + 3, y + 4, r * 1.05, r * 0.78, 0.1, 0, Math.PI * 2);
  ctx.fill();

  // Polígono irregular de roca
  const verts = 7;
  ctx.beginPath();
  for (let i = 0; i < verts; i++) {
    const a = (Math.PI * 2 * i) / verts;
    const rr = r * (0.78 + rng() * 0.32);
    const px = x + Math.cos(a) * rr;
    const py = y + Math.sin(a) * rr * 0.82;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = '#686e66';
  ctx.fill();
  ctx.strokeStyle = '#474e45';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Cara superior iluminada
  ctx.fillStyle = '#8b9187';
  ctx.beginPath();
  ctx.ellipse(x - r * 0.14, y - r * 0.14, r * 0.56, r * 0.42, -0.3, 0, Math.PI * 2);
  ctx.fill();

  // Parche de musgo
  ctx.fillStyle = '#446831';
  ctx.beginPath();
  ctx.ellipse(x + r * 0.18, y - r * 0.12, r * 0.38, r * 0.26, 0.4, 0, Math.PI * 2);
  ctx.fill();
}

function drawFallenLog(ctx, x, y, r, seed) {
  const rng = createRng(`log_${Math.round(x)}_${Math.round(y)}_${Math.round(seed * 1000)}`);
  const ang = (rng() - 0.5) * 1.4;
  const len = r * 2.1;
  const thick = r * 0.62;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);

  // Sombra
  ctx.fillStyle = 'rgba(12, 22, 10, 0.32)';
  ctx.beginPath();
  ctx.roundRect(-len / 2 + 2, -thick / 2 + 3.5, len, thick, thick / 2);
  ctx.fill();

  // Tronco
  ctx.fillStyle = '#68482b';
  ctx.beginPath();
  ctx.roundRect(-len / 2, -thick / 2, len, thick, thick / 2);
  ctx.fill();

  // Corteza clara superior
  ctx.fillStyle = '#85603d';
  ctx.beginPath();
  ctx.roundRect(-len / 2 + 2, -thick / 2 + 1, len - 4, thick * 0.45, thick / 4);
  ctx.fill();

  // Anillos de corte en un extremo
  ctx.fillStyle = '#b48f60';
  ctx.beginPath();
  ctx.ellipse(len / 2 - 2, 0, 3.2, thick * 0.44, 0, 0, Math.PI * 2);
  ctx.fill();

  // Musgo sobre el tronco
  ctx.fillStyle = '#3f632d';
  ctx.beginPath();
  ctx.ellipse(-len * 0.14, -thick * 0.18, len * 0.22, thick * 0.32, 0.15, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawBush(ctx, x, y, r, rng) {
  ctx.fillStyle = 'rgba(12, 24, 10, 0.28)';
  ctx.beginPath();
  ctx.ellipse(x + 2, y + 3, r * 1.05, r * 0.8, 0, 0, Math.PI * 2);
  ctx.fill();

  const tones = ['#233b1a', '#2e4d22', '#426630'];
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = tones[i];
    const ox = (rng() - 0.5) * r * 0.55;
    const oy = (rng() - 0.5) * r * 0.45 - i * 1.2;
    ctx.beginPath();
    ctx.arc(x + ox, y + oy, r * (0.72 - i * 0.12), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWildflowerCluster(ctx, x, y, color, rng) {
  // Pequeñas hojas base
  ctx.fillStyle = '#2d4b21';
  for (let l = 0; l < 3; l++) {
    const la = (Math.PI * 2 * l) / 3 + rng();
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(la) * 5, y + Math.sin(la) * 5, 4.5, 2.2, la, 0, Math.PI * 2);
    ctx.fill();
  }

  // Flor principal
  for (let k = 0; k < 5; k++) {
    const a = (Math.PI * 2 * k) / 5;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * 4.2, y + Math.sin(a) * 4.2, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#f2d06b';
  ctx.beginPath();
  ctx.arc(x, y, 2.1, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Construye o devuelve el offscreen canvas estático pre-renderizado para un mapa.
 */
export function getSceneryCanvas(map, pathData) {
  if (sceneryCache.has(map.id)) return sceneryCache.get(map.id);

  const offscreen = document.createElement('canvas');
  offscreen.width = CANVAS_W;
  offscreen.height = CANVAS_H;
  const ctx = offscreen.getContext('2d');
  const rng = createRng(`${map.id}_scenery_v2`);

  // 1. Suelo orgánico de selva tropical
  drawForestFloor(ctx, map, rng);

  // 2. Estanques con orillas de arena/piedra, nenúfares y juncos
  for (const pond of map.ponds || []) {
    drawPondStatic(ctx, pond, rng);
  }

  // 3. Camino (tierra con guijarros/rodadas o piedra con losas individuales y musgo)
  if (map.pathStyle === 'stone') {
    drawStonePath(ctx, map, pathData, rng);
  } else {
    drawDirtPath(ctx, map, pathData, rng);
  }

  // 4. Arbustos bajos y flores silvestres decorativas (no bloquean torres)
  const pathClear = (map.pathWidth || 44) * 0.5 + 14;
  for (let i = 0; i < 32; i++) {
    const bx = 24 + rng() * (CANVAS_W - 48);
    const by = 24 + rng() * (CANVAS_H - 48);
    if (minDistToPath(bx, by, pathData) < pathClear) continue;
    if (isNearPond(bx, by, map.ponds, 14)) continue;
    drawBush(ctx, bx, by, 7 + rng() * 5, rng);
  }

  // Flores definidas en el mapa + flores silvestres extra
  const flowerPalette = ['#d9777f', '#e3b341', '#c77d9e', '#6f9ec4', '#e8d7b0'];
  for (const f of map.flowers || []) {
    drawWildflowerCluster(ctx, f.x, f.y, f.color, rng);
  }
  for (let i = 0; i < 16; i++) {
    const fx = 36 + rng() * (CANVAS_W - 72);
    const fy = 36 + rng() * (CANVAS_H - 72);
    if (minDistToPath(fx, fy, pathData) < pathClear + 6) continue;
    if (isNearPond(fx, fy, map.ponds, 18)) continue;
    drawWildflowerCluster(ctx, fx, fy, flowerPalette[Math.floor(rng() * flowerPalette.length)], rng);
  }

  // 5. Obstáculos y árboles (rocas, troncos, palmeras, árboles frondosos)
  const obstacles = getSceneryObstacles(map, pathData);
  // Ordenar por Y para dar profundidad natural
  const sorted = [...obstacles].sort((a, b) => a.y - b.y);
  for (const ob of sorted) {
    if (ob.kind === 'rock') {
      drawMossyRock(ctx, ob.x, ob.y, ob.r, ob.seed);
    } else if (ob.kind === 'log') {
      drawFallenLog(ctx, ob.x, ob.y, ob.r, ob.seed);
    } else if (ob.kind === 'palm') {
      drawPalmTree(ctx, ob.x, ob.y, ob.r, ob.seed);
    } else {
      drawJungleTree(ctx, ob.x, ob.y, ob.r, ob.seed);
    }
  }

  // 6. Viñeta selvática sutil en los bordes para profundidad
  const vig = ctx.createRadialGradient(
    CANVAS_W * 0.5,
    CANVAS_H * 0.5,
    CANVAS_W * 0.34,
    CANVAS_W * 0.5,
    CANVAS_H * 0.5,
    CANVAS_W * 0.65
  );
  vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vig.addColorStop(1, 'rgba(10, 20, 8, 0.32)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  sceneryCache.set(map.id, offscreen);
  return offscreen;
}

/**
 * Dibuja la capa base del escenario (offscreen cacheado + ondas suaves animadas en el agua).
 */
export function renderSceneryBase(ctx, map, pathData, elapsed) {
  const cached = getSceneryCanvas(map, pathData);
  ctx.drawImage(cached, 0, 0);

  // Animación ligera en el agua (brillos y ondas sutiles)
  for (const pond of map.ponds || []) {
    ctx.save();
    ctx.translate(pond.x, pond.y);
    ctx.rotate(pond.rot || 0);

    const wave1 = Math.sin(elapsed * 1.6 + pond.x * 0.02) * 4;
    const wave2 = Math.cos(elapsed * 1.2 + pond.y * 0.02) * 3;

    ctx.strokeStyle = 'rgba(176, 226, 232, 0.22)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(-pond.rx * 0.14 + wave1, -pond.ry * 0.12, pond.rx * 0.42, pond.ry * 0.24, 0, 0.2, Math.PI * 1.4);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(205, 240, 244, 0.16)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(pond.rx * 0.16 + wave2, pond.ry * 0.14, pond.rx * 0.28, pond.ry * 0.16, 0, Math.PI, Math.PI * 2.3);
    ctx.stroke();

    ctx.restore();
  }
}

function getAmbientParticles(mapId) {
  if (ambientParticlesCache.has(mapId)) return ambientParticlesCache.get(mapId);
  const rng = createRng(`${mapId}_ambient_v2`);
  const list = [];
  for (let i = 0; i < 18; i++) {
    list.push({
      x: rng() * CANVAS_W,
      y: rng() * CANVAS_H,
      speedX: 7 + rng() * 12,
      speedY: 4 + rng() * 9,
      size: 2.2 + rng() * 3.4,
      phase: rng() * Math.PI * 2,
      isLeaf: i < 7,
      tint: i < 7 ? (rng() < 0.5 ? '#5b7f3c' : '#7a9448') : '#f3e5a6'
    });
  }
  ambientParticlesCache.set(mapId, list);
  return list;
}

/**
 * Capa ambiental en primer plano sutil: rayos de sol suaves, motas de polen y hojas a la deriva.
 */
export function renderSceneryForeground(ctx, map, elapsed) {
  const particles = getAmbientParticles(map.id);

  ctx.save();
  // Rayos de sol diagonales muy tenues
  const rayShift = Math.sin(elapsed * 0.35) * 14;
  const rayGrad = ctx.createLinearGradient(0, 0, CANVAS_W * 0.6, CANVAS_H * 0.7);
  rayGrad.addColorStop(0, 'rgba(235, 224, 155, 0.055)');
  rayGrad.addColorStop(0.5, 'rgba(235, 224, 155, 0.02)');
  rayGrad.addColorStop(1, 'rgba(235, 224, 155, 0)');
  ctx.fillStyle = rayGrad;
  ctx.beginPath();
  ctx.moveTo(90 + rayShift, 0);
  ctx.lineTo(240 + rayShift, 0);
  ctx.lineTo(480 + rayShift, CANVAS_H);
  ctx.lineTo(280 + rayShift, CANVAS_H);
  ctx.closePath();
  ctx.fill();

  // Hojas y motas de luz flotantes
  for (const p of particles) {
    const px = ((p.x + elapsed * p.speedX) % (CANVAS_W + 40)) - 20;
    const py = ((p.y + elapsed * p.speedY + Math.sin(elapsed * 1.4 + p.phase) * 10) % (CANVAS_H + 40)) - 20;

    if (p.isLeaf) {
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(elapsed * 0.8 + p.phase);
      ctx.globalAlpha = 0.42;
      ctx.fillStyle = p.tint;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size * 1.5, p.size * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      const pulse = 0.16 + 0.18 * (0.5 + 0.5 * Math.sin(elapsed * 2.1 + p.phase));
      ctx.globalAlpha = pulse;
      ctx.fillStyle = p.tint;
      ctx.beginPath();
      ctx.arc(px, py, p.size * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}
