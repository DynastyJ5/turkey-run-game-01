// All drawing, in the fixed 1280x720 logical field, scaled to the canvas. Autumn farm at dawn:
// a warm sky, a barn and silo on the horizon, fences and trees scrolling past, and the turkey
// running from the farmer toward the forest gate. The HUD shows score, distance to the forest,
// hearts and speed; the title and end screens are panels over the same farm.
import {
  ESCAPE_DISTANCE,
  FARMER,
  FIELD,
  LIVES,
  OBSTACLES,
  PALETTE,
  TURKEY,
} from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** A stable hash of an integer, for placing fences and trees without storing them. */
function hash(n) {
  let h = (n * 2654435761) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h, 0x5bd1e995);
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = FIELD.width * dpr;
    canvas.height = FIELD.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawSky(distance) {
    const grad = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    grad.addColorStop(0, PALETTE.skyTop);
    grad.addColorStop(0.55, PALETTE.skyMid);
    grad.addColorStop(1, PALETTE.skyLow);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
    // Low sun, and clouds drifting slower than the ground.
    ctx.fillStyle = PALETTE.sun;
    ctx.beginPath();
    ctx.arc(1050, 120, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 243, 196, 0.35)';
    ctx.beginPath();
    ctx.arc(1050, 120, 74, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.cloud;
    for (let i = 0; i < 5; i += 1) {
      const cx = (((i * 317 + 120 - distance * 12) % 1500) + 1500) % 1500 - 110;
      const cy = 70 + i * 34;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 62, 18, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 44, cy + 6, 44, 14, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawHills(distance) {
    ctx.fillStyle = PALETTE.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, FIELD.groundY);
    for (let x = 0; x <= FIELD.width; x += 80) {
      const y = FIELD.groundY - 90 - Math.sin((x + distance * 30) * 0.004) * 46;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(FIELD.width, FIELD.groundY);
    ctx.closePath();
    ctx.fill();
    // The barn and silo stand on the far hill, sliding past slowly.
    const barnX = FIELD.width - ((distance * 30) % 1600);
    ctx.fillStyle = PALETTE.silo;
    ctx.fillRect(barnX + 150, FIELD.groundY - 190, 44, 120);
    ctx.beginPath();
    ctx.arc(barnX + 172, FIELD.groundY - 190, 22, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = PALETTE.barn;
    ctx.fillRect(barnX, FIELD.groundY - 150, 140, 100);
    ctx.fillStyle = PALETTE.barnRoof;
    ctx.beginPath();
    ctx.moveTo(barnX - 10, FIELD.groundY - 148);
    ctx.lineTo(barnX + 70, FIELD.groundY - 196);
    ctx.lineTo(barnX + 150, FIELD.groundY - 148);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#fff6e6';
    ctx.lineWidth = 4;
    ctx.strokeRect(barnX + 52, FIELD.groundY - 108, 36, 58);
    ctx.beginPath();
    ctx.moveTo(barnX + 52, FIELD.groundY - 108);
    ctx.lineTo(barnX + 88, FIELD.groundY - 50);
    ctx.moveTo(barnX + 88, FIELD.groundY - 108);
    ctx.lineTo(barnX + 52, FIELD.groundY - 50);
    ctx.stroke();
    // Near hill, darker, and the forest gate waiting at the end of the run.
    ctx.fillStyle = PALETTE.hillNear;
    ctx.beginPath();
    ctx.moveTo(0, FIELD.groundY);
    for (let x = 0; x <= FIELD.width; x += 80) {
      const y = FIELD.groundY - 34 - Math.sin((x + distance * 55) * 0.006 + 2) * 22;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(FIELD.width, FIELD.groundY);
    ctx.closePath();
    ctx.fill();
  }

  function drawGround(distance) {
    ctx.fillStyle = PALETTE.ground;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = PALETTE.grass;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 10);
    // Fence posts and grass tufts, placed by segment hash so the ground never repeats visibly.
    const seg = 90;
    const first = Math.floor((distance * 40) / seg);
    for (let i = first; i < first + 16; i += 1) {
      const x = i * seg - distance * 40 + 20;
      if (x < -20 || x > FIELD.width + 20) continue;
      if (hash(i) < 0.45) {
        ctx.fillStyle = PALETTE.fence;
        ctx.fillRect(x, FIELD.groundY - 34, 8, 36);
        ctx.fillRect(x + 3, FIELD.groundY - 40, 2, 6);
      }
      if (hash(i + 500) < 0.6) {
        ctx.strokeStyle = PALETTE.grassDark;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + 30, FIELD.groundY + 2);
        ctx.lineTo(x + 26, FIELD.groundY - 8);
        ctx.moveTo(x + 36, FIELD.groundY + 2);
        ctx.lineTo(x + 38, FIELD.groundY - 10);
        ctx.stroke();
      }
    }
    // A tree now and then, darker and closer than the hills.
    for (let i = first; i < first + 16; i += 1) {
      if (hash(i + 900) >= 0.22) continue;
      const x = i * seg - distance * 40 + 60;
      if (x < -60 || x > FIELD.width + 60) continue;
      ctx.fillStyle = '#5a3d20';
      ctx.fillRect(x - 5, FIELD.groundY - 70, 10, 72);
      ctx.fillStyle = PALETTE.tree;
      ctx.beginPath();
      ctx.arc(x, FIELD.groundY - 96, 34, 0, Math.PI * 2);
      ctx.arc(x - 24, FIELD.groundY - 76, 24, 0, Math.PI * 2);
      ctx.arc(x + 24, FIELD.groundY - 76, 24, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawOven(item) {
    const { x, y, width, height } = item;
    ctx.fillStyle = PALETTE.oven;
    roundRect(x, y, width, height, 8);
    ctx.fill();
    ctx.fillStyle = '#1a1a1e';
    ctx.fillRect(x + 10, y + 10, width - 20, 18);
    // The door glows: this oven is hot, and it is why the turkey is running.
    ctx.fillStyle = PALETTE.ovenGlow;
    roundRect(x + 14, y + 38, width - 28, height - 52, 6);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 220, 120, 0.85)';
    ctx.fillRect(x + 22, y + 48, width - 44, 6);
    ctx.fillRect(x + 22, y + 62, width - 44, 6);
    ctx.strokeStyle = '#c9ced6';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + width / 2 - 14, y + height - 10);
    ctx.lineTo(x + width / 2 + 14, y + height - 10);
    ctx.stroke();
    // Heat shimmer: three little flames above the chimney.
    ctx.fillStyle = PALETTE.ovenGlow;
    for (let i = 0; i < 3; i += 1) {
      const fx = x + 24 + i * 24;
      const fy = y - 8 - Math.sin(item.bobPhase + i) * 4;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.quadraticCurveTo(fx + 7, fy - 12, fx + 14, fy);
      ctx.quadraticCurveTo(fx + 7, fy - 4, fx, fy);
      ctx.fill();
    }
  }

  function drawFence(item) {
    const { x, y, width, height } = item;
    ctx.fillStyle = PALETTE.fence;
    ctx.fillRect(x + 4, y, 10, height);
    ctx.fillRect(x + width - 14, y, 10, height);
    ctx.fillRect(x, y + 10, width, 9);
    ctx.fillRect(x, y + height / 2, width, 9);
  }

  function drawHay(item) {
    const { x, y, width, height } = item;
    ctx.fillStyle = '#d9a441';
    ctx.beginPath();
    ctx.ellipse(x + width / 2, y + height / 2, width / 2, height / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#a87c22';
    ctx.lineWidth = 3;
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.ellipse(x + width / 2, y + height / 2, width / 2 - 8, height / 2 - 6 - Math.abs(i) * 4, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function drawPumpkin(item) {
    const { x, y, width, height } = item;
    ctx.fillStyle = '#e8762a';
    ctx.beginPath();
    ctx.ellipse(x + width / 2, y + height / 2 + 4, width / 2, height / 2 - 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b85a17';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + width / 2 - 12, y + 6);
    ctx.quadraticCurveTo(x + width / 2 - 16, y + height / 2, x + width / 2 - 12, y + height - 4);
    ctx.moveTo(x + width / 2 + 12, y + 6);
    ctx.quadraticCurveTo(x + width / 2 + 16, y + height / 2, x + width / 2 + 12, y + height - 4);
    ctx.stroke();
    ctx.fillStyle = '#4a7029';
    ctx.fillRect(x + width / 2 - 3, y - 8, 6, 12);
  }

  function drawKnife(item) {
    const { x, y } = item;
    const w = item.width;
    // A wooden stand holds the carving knife blade-down at head height: slide under it.
    // The blade tapers to a point, like a real carving knife, its edge toward the turkey.
    ctx.fillStyle = PALETTE.knifeHandle;
    ctx.fillRect(x + 4, y - 34, 8, 34);
    ctx.fillRect(x + w - 12, y - 34, 8, 34);
    ctx.fillRect(x, y - 40, w, 8);
    ctx.fillStyle = PALETTE.knifeBlade;
    ctx.beginPath();
    ctx.moveTo(x + 12, y - 32);
    ctx.lineTo(x + w - 12, y - 32);
    ctx.quadraticCurveTo(x + w - 18, y + 8, x + w / 2 + 6, y + 28);
    ctx.quadraticCurveTo(x + 22, y + 8, x + 12, y - 32);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#9aa3b0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 14, y - 26);
    ctx.quadraticCurveTo(x + 20, y + 6, x + w / 2, y + 20);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.moveTo(x + 18, y - 28);
    ctx.lineTo(x + w - 34, y - 28);
    ctx.quadraticCurveTo(x + w - 36, y + 2, x + w / 2 + 2, y + 18);
    ctx.quadraticCurveTo(x + 26, y + 2, x + 18, y - 28);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  function drawPickup(item) {
    const bob = Math.sin(item.bobPhase) * 4;
    const cx = item.x + item.width / 2;
    const cy = item.y + item.height / 2 + bob;
    if (item.type === 'corn') {
      ctx.fillStyle = PALETTE.corn;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 11, 15, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c99a1e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - 6, cy - 8);
      ctx.lineTo(cx + 4, cy + 10);
      ctx.moveTo(cx + 2, cy - 10);
      ctx.lineTo(cx + 8, cy + 6);
      ctx.stroke();
      ctx.fillStyle = '#7db24a';
      ctx.beginPath();
      ctx.moveTo(cx - 4, cy + 12);
      ctx.lineTo(cx + 8, cy + 16);
      ctx.lineTo(cx + 2, cy + 6);
      ctx.closePath();
      ctx.fill();
    } else if (item.type === 'pie') {
      ctx.fillStyle = PALETTE.pie;
      ctx.beginPath();
      ctx.moveTo(cx - 14, cy + 8);
      ctx.lineTo(cx + 14, cy + 8);
      ctx.lineTo(cx, cy - 12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(cx, cy + 2, 4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = PALETTE.feather;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 6, 14, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c9962a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - 4, cy + 12);
      ctx.lineTo(cx + 6, cy - 12);
      ctx.stroke();
    }
  }

  function drawTurkey(player, time) {
    const sliding = player.sliding;
    const airborne = !player.onGround;
    const run = player.runPhase;
    const bodyY = FIELD.groundY - (sliding ? TURKEY.slideHeight : TURKEY.height);
    const top = airborne ? player.y : bodyY;
    const cx = player.x + TURKEY.width / 2;
    const bob = airborne ? 0 : Math.sin(run * 2) * 2;
    const blink = player.invulnerable > 0 && Math.floor(time * 12) % 2 === 0;
    ctx.save();
    if (blink) ctx.globalAlpha = 0.35;
    if (sliding) {
      // Low and long, beak forward, tail up behind.
      ctx.fillStyle = PALETTE.turkeyBody;
      ctx.beginPath();
      ctx.ellipse(cx, top + 14, 34, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.tail[1];
      ctx.beginPath();
      ctx.moveTo(cx - 30, top + 12);
      ctx.lineTo(cx - 48, top - 6);
      ctx.lineTo(cx - 26, top + 4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.head;
      ctx.beginPath();
      ctx.arc(cx + 32, top + 8, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.beak;
      ctx.beginPath();
      ctx.moveTo(cx + 40, top + 6);
      ctx.lineTo(cx + 50, top + 10);
      ctx.lineTo(cx + 40, top + 12);
      ctx.closePath();
      ctx.fill();
    } else {
      // Tail fan, body, wing, head with wattle, and running legs.
      for (let i = 0; i < 5; i += 1) {
        ctx.fillStyle = PALETTE.tail[i % PALETTE.tail.length];
        ctx.save();
        ctx.translate(cx - 26, top + 26 + bob);
        ctx.rotate(-0.9 + i * 0.45);
        ctx.beginPath();
        ctx.ellipse(-16, 0, 20, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = PALETTE.turkeyBody;
      ctx.beginPath();
      ctx.ellipse(cx, top + 30 + bob, 26, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.turkeyDark;
      ctx.beginPath();
      ctx.ellipse(cx - 4, top + 38 + bob, 18, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      // Wing: tucked while running, spread while jumping.
      ctx.fillStyle = '#a06a3c';
      ctx.beginPath();
      if (airborne) {
        ctx.ellipse(cx - 6, top + 14 + bob, 20, 9, -0.7, 0, Math.PI * 2);
      } else {
        ctx.ellipse(cx - 2, top + 30 + bob, 15, 10, 0.3, 0, Math.PI * 2);
      }
      ctx.fill();
      // Legs: two orange sticks, alternating while running, tucked up while jumping.
      ctx.strokeStyle = '#e8a33c';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      if (airborne) {
        ctx.beginPath();
        ctx.moveTo(cx - 8, top + 50 + bob);
        ctx.lineTo(cx - 13, top + 62 + bob);
        ctx.moveTo(cx + 8, top + 50 + bob);
        ctx.lineTo(cx + 13, top + 62 + bob);
        ctx.stroke();
      } else {
        const legSwing = Math.sin(run * 2) * 10;
        ctx.beginPath();
        ctx.moveTo(cx - 8, top + 50 + bob);
        ctx.lineTo(cx - 8 + legSwing, FIELD.groundY);
        ctx.moveTo(cx + 8, top + 50 + bob);
        ctx.lineTo(cx + 8 - legSwing, FIELD.groundY);
        ctx.stroke();
      }
      // Head, beak and wattle.
      ctx.fillStyle = PALETTE.head;
      ctx.beginPath();
      ctx.arc(cx + 18, top + 8 + bob, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#222';
      ctx.beginPath();
      ctx.arc(cx + 22, top + 5 + bob, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.beak;
      ctx.beginPath();
      ctx.moveTo(cx + 28, top + 6 + bob);
      ctx.lineTo(cx + 40, top + 10 + bob);
      ctx.lineTo(cx + 28, top + 13 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.wattle;
      ctx.beginPath();
      ctx.ellipse(cx + 26, top + 16 + bob, 4, 8, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawFarmer(player, farmerGap, distance) {
    const fx = player.x - farmerGap;
    if (fx + FARMER.width < -20) return;
    const run = player.runPhase * 1.15;
    const top = FIELD.groundY - FARMER.height;
    const cx = fx + FARMER.width / 2;
    const bob = Math.abs(Math.sin(run * 2)) * 3;
    // Legs pumping, overalls, red shirt, straw hat, and a reaching arm.
    ctx.strokeStyle = PALETTE.farmerPants;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    const swing = Math.sin(run * 2) * 12;
    ctx.beginPath();
    ctx.moveTo(cx - 6, top + 56);
    ctx.lineTo(cx - 6 + swing, FIELD.groundY);
    ctx.moveTo(cx + 6, top + 56);
    ctx.lineTo(cx + 6 - swing, FIELD.groundY);
    ctx.stroke();
    ctx.fillStyle = PALETTE.farmerPants;
    ctx.fillRect(cx - 14, top + 44, 28, 22);
    ctx.fillStyle = PALETTE.farmerShirt;
    roundRect(cx - 18, top + 16, 36, 34, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerSkin;
    ctx.beginPath();
    ctx.arc(cx + 12, top + 8, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerHat;
    ctx.beginPath();
    ctx.ellipse(cx + 12, top + 2, 18, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(cx - 2, top - 10, 26, 12);
    // The reaching arm: the closer he is, the further it stretches.
    const reach = 14 + Math.max(0, 60 - farmerGap) * 0.25;
    ctx.strokeStyle = PALETTE.farmerShirt;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx + 14, top + 26);
    ctx.lineTo(cx + 14 + reach, top + 20 - bob);
    ctx.stroke();
    ctx.fillStyle = PALETTE.farmerSkin;
    ctx.beginPath();
    ctx.arc(cx + 14 + reach, top + 20 - bob, 5, 0, Math.PI * 2);
    ctx.fill();
    // "GOBBLE" anger: a shout bubble when he is right behind the turkey.
    if (farmerGap < 110) {
      ctx.fillStyle = '#fff';
      roundRect(cx + 30, top - 34, 86, 26, 8);
      ctx.fill();
      ctx.fillStyle = '#c94f38';
      ctx.font = 'bold 15px ' + 'system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('COME BACK!', cx + 73, top - 16);
    }
  }

  function drawForestGate(distance) {
    // The gate itself, drawn at the end of the run: two pines and a wooden arch.
    const gx = FIELD.width - 260;
    ctx.fillStyle = PALETTE.treeDark;
    ctx.beginPath();
    ctx.moveTo(gx - 30, FIELD.groundY);
    ctx.lineTo(gx, FIELD.groundY - 190);
    ctx.lineTo(gx + 30, FIELD.groundY);
    ctx.closePath();
    ctx.moveTo(gx + 150, FIELD.groundY);
    ctx.lineTo(gx + 180, FIELD.groundY - 190);
    ctx.lineTo(gx + 210, FIELD.groundY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#6e4a22';
    ctx.fillRect(gx + 24, FIELD.groundY - 120, 12, 120);
    ctx.fillRect(gx + 156, FIELD.groundY - 120, 12, 120);
    ctx.fillRect(gx + 10, FIELD.groundY - 128, 172, 12);
    ctx.fillStyle = '#2f5220';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('FOREST', gx + 96, FIELD.groundY - 140);
  }

  function drawHud(state, best, muted) {
    const distance = Math.floor(state.distance);
    const remaining = Math.max(0, ESCAPE_DISTANCE - distance);
    ctx.fillStyle = PALETTE.panel;
    roundRect(16, 14, 560, 64, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'left';
    ctx.font = 'bold 22px ' + 'system-ui, sans-serif';
    ctx.fillText(`SCORE ${Math.floor(state.score)}`, 32, 40);
    ctx.font = '16px ' + 'system-ui, sans-serif';
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`BEST ${best}`, 32, 64);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 20px ' + 'system-ui, sans-serif';
    ctx.fillText(`${distance} m  ·  ${remaining} m to the forest`, 220, 40);
    // Progress bar to the forest.
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    roundRect(220, 50, 320, 12, 6);
    ctx.fill();
    ctx.fillStyle = PALETTE.good;
    roundRect(220, 50, Math.max(8, 320 * (distance / ESCAPE_DISTANCE)), 12, 6);
    ctx.fill();
    // Hearts on the right, and the speed.
    for (let i = 0; i < LIVES; i += 1) {
      const hx = FIELD.width - 180 + i * 34;
      const hy = 34;
      ctx.fillStyle = i < state.lives ? '#ff5340' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.moveTo(hx, hy + 8);
      ctx.bezierCurveTo(hx - 12, hy - 4, hx - 4, hy - 12, hx, hy - 4);
      ctx.bezierCurveTo(hx + 4, hy - 12, hx + 12, hy - 4, hx, hy + 8);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 18px ' + 'system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`${Math.round(state.speed / 40)} km/h`, FIELD.width - 24, 40);
    ctx.font = '14px ' + 'system-ui, sans-serif';
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(muted ? 'M: sound off' : 'M: sound on', FIELD.width - 24, 62);
    ctx.textAlign = 'left';
    // Farmer proximity warning when he is closing in.
    if (state.farmerGap < 120 && !state.outcome) {
      ctx.fillStyle = PALETTE.danger;
      ctx.font = 'bold 26px ' + 'system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText("HE'S RIGHT BEHIND YOU — RUN!", FIELD.width / 2, 116);
      ctx.textAlign = 'left';
    }
  }

  function drawPanel(title, lines, accent) {
    ctx.fillStyle = 'rgba(20, 10, 4, 0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.panel;
    roundRect(320, 130, 640, 440, 18);
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'center';
    ctx.font = 'bold 54px ' + 'system-ui, sans-serif';
    ctx.fillText(title, FIELD.width / 2, 210);
    ctx.font = '20px ' + 'system-ui, sans-serif';
    ctx.fillStyle = PALETTE.muted;
    lines.forEach((line, i) => ctx.fillText(line, FIELD.width / 2, 262 + i * 34));
    ctx.textAlign = 'left';
  }

  function draw(state, screen, best, muted) {
    ctx.clearRect(0, 0, FIELD.width, FIELD.height);
    drawSky(state.distance);
    drawHills(state.distance);
    drawGround(state.distance);
    if (state.outcome === 'escaped') drawForestGate(state.distance);
    for (const item of state.items) {
      if (!item.active) continue;
      if (item.kind === 'pickup') drawPickup(item);
      else if (item.type === 'oven') drawOven(item);
      else if (item.type === 'fence') drawFence(item);
      else if (item.type === 'hay') drawHay(item);
      else if (item.type === 'pumpkin') drawPumpkin(item);
      else if (item.type === 'knife') drawKnife(item);
    }
    if (screen !== SCREEN_TITLE) drawFarmer(state.player, state.farmerGap, state.distance);
    drawTurkey(state.player, state.time);
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED || screen === SCREEN_OVER) {
      drawHud(state, best, muted);
    }
    if (screen === SCREEN_TITLE) {
      drawPanel('GOBBLE RUN', [
        'Thanksgiving is coming — and you are the main course.',
        'Outrun the farmer, dodge his oven and his carving knife,',
        'and reach the forest 1500 m away to escape.',
        '',
        'SPACE / ↑ / click — jump      ↓ — slide under the knife',
        'P — pause      R — restart      M — sound',
        '',
        'Press SPACE or click to run!',
      ], PALETTE.panelEdge);
      if (best > 0) {
        ctx.fillStyle = PALETTE.text;
        ctx.textAlign = 'center';
        ctx.font = 'bold 20px ' + 'system-ui, sans-serif';
        ctx.fillText(`Best score: ${best}`, FIELD.width / 2, 540);
        ctx.textAlign = 'left';
      }
    } else if (screen === SCREEN_PAUSED) {
      drawPanel('PAUSED', ['The farmer waits for no turkey.', '', 'P or SPACE — keep running'], PALETTE.panelEdge);
    } else if (screen === SCREEN_OVER) {
      if (state.outcome === 'escaped') {
        drawPanel('ESCAPED!', [
          'You made it to the forest — no Thanksgiving dinner today.',
          '',
          `Score ${Math.floor(state.score)}   ·   Best ${best}`,
          '',
          'Press R or SPACE to run again',
        ], PALETTE.good);
      } else {
        drawPanel('CAUGHT!', [
          'The farmer got you. The oven was already warm...',
          '',
          `Score ${Math.floor(state.score)}   ·   Best ${best}`,
          '',
          'Press R or SPACE to try again',
        ], PALETTE.danger);
      }
    }
  }

  return { draw };
}
