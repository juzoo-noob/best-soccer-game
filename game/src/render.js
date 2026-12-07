// Renderer for SOLARIS FC soccer game
import { FIELD, FONT, PALETTE } from './config.js';
import { createRandom } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_HALFTIME = 'halftime';
export const SCREEN_FULLTIME = 'fulltime';

export function createRenderer(canvas, seed = 12345, isShotMode = false) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const prng = createRandom(seed);

  // Pre-render grass texture noise pattern once
  const grassCanvas = document.createElement('canvas');
  grassCanvas.width = 128;
  grassCanvas.height = 128;
  const gCtx = grassCanvas.getContext('2d');
  gCtx.fillStyle = '#2f8f46';
  gCtx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 1500; i++) {
    gCtx.fillStyle = prng() > 0.5 ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.07)';
    gCtx.fillRect(prng() * 128, prng() * 128, 2, 2);
  }
  const grassPattern = context.createPattern(grassCanvas, 'repeat');

  // Pre-generate crowd dots for stands (two tiers behind ad boards)
  const crowdDots = [];
  const crowdPrng = createRandom(seed + 777);
  for (let i = 0; i < 400; i++) {
    crowdDots.push({
      x: FIELD.originX - 50 + crowdPrng() * (FIELD.length + 100),
      y: 360 - FIELD.widthPitch / 2 - 95 + crowdPrng() * 42,
      color: ['#38bdf8', '#ef4444', '#facc15', '#f8fafc', '#a855f7', '#34d399'][Math.floor(crowdPrng() * 6)],
      radius: 2 + crowdPrng() * 1.5,
    });
  }
  for (let i = 0; i < 400; i++) {
    crowdDots.push({
      x: FIELD.originX - 50 + crowdPrng() * (FIELD.length + 100),
      y: 360 + FIELD.widthPitch / 2 + 22 + crowdPrng() * 42,
      color: ['#38bdf8', '#ef4444', '#facc15', '#f8fafc', '#a855f7', '#34d399'][Math.floor(crowdPrng() * 6)],
      radius: 2 + crowdPrng() * 1.5,
    });
  }

  // Pre-generate title screen confetti particles
  const confettiParticles = [];
  const confPrng = createRandom(seed + 999);
  for (let i = 0; i < 120; i++) {
    confettiParticles.push({
      x: confPrng() * FIELD.width,
      y: confPrng() * (FIELD.height * 0.5),
      size: 4 + confPrng() * 6,
      color: ['#38bdf8', '#facc15', '#ef4444', '#34d399', '#a855f7'][Math.floor(confPrng() * 5)],
      vx: -15 + confPrng() * 30,
      vy: 15 + confPrng() * 25,
    });
  }

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function drawText(value, x, y, size, color, align = 'center', baseline = 'alphabetic') {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = baseline;
    context.fillText(value, x, y);
  }

  function drawStadiumAndPitch(state) {
    const { pitch } = state;

    // Backdrop stadium stands
    context.fillStyle = '#080c14';
    context.fillRect(0, 0, FIELD.width, FIELD.height);

    context.fillStyle = '#111827';
    context.fillRect(FIELD.originX - 60, pitch.top - 100, FIELD.length + 120, 100);
    context.fillRect(FIELD.originX - 60, pitch.bottom, FIELD.length + 120, 100);

    // Draw crowd dots in two tiers
    for (let i = 0; i < crowdDots.length; i++) {
      const d = crowdDots[i];
      context.fillStyle = d.color;
      context.beginPath();
      context.arc(d.x, d.y, d.radius, 0, Math.PI * 2);
      context.fill();
    }

    // Ad boards: ZENITH & ORBIT COLA
    context.fillStyle = '#0284c7';
    context.fillRect(FIELD.originX, pitch.top - 20, FIELD.length, 18);
    drawText('ZENITH', FIELD.originX + 280, pitch.top - 8, 12, '#ffffff', 'center');
    drawText('ORBIT COLA', FIELD.originX + 820, pitch.top - 8, 12, '#ffffff', 'center');

    // Floodlight glare cones from 4 corners
    const corners = [
      { x: FIELD.originX, y: pitch.top },
      { x: FIELD.originX + FIELD.length, y: pitch.top },
      { x: FIELD.originX, y: pitch.bottom },
      { x: FIELD.originX + FIELD.length, y: pitch.bottom },
    ];
    for (const c of corners) {
      const grad = context.createRadialGradient(c.x, c.y, 10, c.x, c.y, 400);
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.12)');
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      context.fillStyle = grad;
      context.beginPath();
      context.arc(c.x, c.y, 400, 0, Math.PI * 2);
      context.fill();
    }

    // Pitch grass with stripes & texture noise
    const stripeWidth = 80;
    let green = true;
    for (let x = pitch.left; x < pitch.right; x += stripeWidth) {
      context.fillStyle = green ? PALETTE.grass1 : PALETTE.grass2;
      context.fillRect(x, pitch.top, Math.min(stripeWidth, pitch.right - x), pitch.bottom - pitch.top);

      context.fillStyle = grassPattern;
      context.fillRect(x, pitch.top, Math.min(stripeWidth, pitch.right - x), pitch.bottom - pitch.top);
      green = !green;
    }

    // Pitch lines
    context.strokeStyle = PALETTE.lines;
    context.lineWidth = 3;

    // Outer boundary
    context.strokeRect(pitch.left, pitch.top, FIELD.length, FIELD.widthPitch);

    // Halfway line
    context.beginPath();
    context.moveTo(pitch.centerX, pitch.top);
    context.lineTo(pitch.centerX, pitch.bottom);
    context.stroke();

    // Center circle & spot
    context.beginPath();
    context.arc(pitch.centerX, pitch.centerY, 90, 0, Math.PI * 2);
    context.stroke();

    context.beginPath();
    context.arc(pitch.centerX, pitch.centerY, 5, 0, Math.PI * 2);
    context.fillStyle = PALETTE.lines;
    context.fill();

    // Penalty boxes & Goal areas (Left & Right)
    const boxWidth = 140;
    const boxHeight = 360;
    const goalAreaW = 50;
    const goalAreaH = 180;

    // Left penalty box
    context.strokeRect(pitch.left, pitch.centerY - boxHeight / 2, boxWidth, boxHeight);
    context.strokeRect(pitch.left, pitch.centerY - goalAreaH / 2, goalAreaW, goalAreaH);

    // Right penalty box
    context.strokeRect(pitch.right - boxWidth, pitch.centerY - boxHeight / 2, boxWidth, boxHeight);
    context.strokeRect(pitch.right - goalAreaW, pitch.centerY - goalAreaH / 2, goalAreaW, goalAreaH);

    // Goals & Net mesh grid
    const goalTop = pitch.centerY - pitch.goalWidth / 2;
    const goalBottom = pitch.centerY + pitch.goalWidth / 2;

    context.fillStyle = PALETTE.goalNet;
    context.fillRect(pitch.left - pitch.goalDepth, goalTop, pitch.goalDepth, pitch.goalWidth);
    context.fillRect(pitch.right, goalTop, pitch.goalDepth, pitch.goalWidth);

    // Goal nets mesh grid lines
    context.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    context.lineWidth = 1;
    for (let gx = pitch.left - pitch.goalDepth; gx < pitch.left; gx += 14) {
      context.beginPath(); context.moveTo(gx, goalTop); context.lineTo(gx, goalBottom); context.stroke();
    }
    for (let gy = goalTop; gy <= goalBottom; gy += 14) {
      context.beginPath(); context.moveTo(pitch.left - pitch.goalDepth, gy); context.lineTo(pitch.left, gy); context.stroke();
    }
    for (let gx = pitch.right; gx < pitch.right + pitch.goalDepth; gx += 14) {
      context.beginPath(); context.moveTo(gx, goalTop); context.lineTo(gx, goalBottom); context.stroke();
    }
    for (let gy = goalTop; gy <= goalBottom; gy += 14) {
      context.beginPath(); context.moveTo(pitch.right, gy); context.lineTo(pitch.right + pitch.goalDepth, gy); context.stroke();
    }

    // Goal posts
    context.strokeStyle = PALETTE.goalPost;
    context.lineWidth = 6;
    // Left goal posts
    context.beginPath();
    context.moveTo(pitch.left, goalTop);
    context.lineTo(pitch.left - pitch.goalDepth, goalTop);
    context.lineTo(pitch.left - pitch.goalDepth, goalBottom);
    context.lineTo(pitch.left, goalBottom);
    context.stroke();

    // Right goal posts
    context.beginPath();
    context.moveTo(pitch.right, goalTop);
    context.lineTo(pitch.right + pitch.goalDepth, goalTop);
    context.lineTo(pitch.right + pitch.goalDepth, goalBottom);
    context.lineTo(pitch.right, goalBottom);
    context.stroke();
  }

  function drawEntities(state) {
    const { ball, solarisPlayers, nocturnePlayers, activePlayerIndex } = state;

    // Draw ball trail
    for (let i = 0; i < ball.trail.length; i++) {
      const pt = ball.trail[i];
      const alpha = (i + 1) / (ball.trail.length + 1) * 0.35;
      context.fillStyle = `rgba(248, 250, 252, ${alpha})`;
      context.beginPath();
      context.arc(pt.x, pt.y, ball.radius * 0.75, 0, Math.PI * 2);
      context.fill();
    }

    // Draw ball shadow scaled with height (z)
    const zScale = Math.max(0.35, 1 - (ball.z / 110));
    context.fillStyle = `rgba(0, 0, 0, ${0.45 * zScale})`;
    context.beginPath();
    context.ellipse(ball.x, ball.y + 7, ball.radius * zScale, ball.radius * 0.45 * zScale, 0, 0, Math.PI * 2);
    context.fill();

    // Draw ball body with pattern & seams
    context.fillStyle = PALETTE.ball;
    context.beginPath();
    context.arc(ball.x, ball.y - ball.z, ball.radius, 0, Math.PI * 2);
    context.fill();

    context.fillStyle = PALETTE.ballPattern;
    context.beginPath();
    context.arc(ball.x - 1.5, ball.y - ball.z - 1.5, ball.radius * 0.4, 0, Math.PI * 2);
    context.fill();

    context.strokeStyle = '#64748b';
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(ball.x - 4, ball.y - ball.z - 4);
    context.lineTo(ball.x + 4, ball.y - ball.z + 4);
    context.stroke();

    // Draw Solaris players (richer appearance: radial shading, rim ring, facing notch, jersey number, shadow)
    for (let i = 0; i < solarisPlayers.length; i++) {
      const p = solarisPlayers[i];
      // Soft elliptical shadow
      context.fillStyle = 'rgba(0, 0, 0, 0.4)';
      context.beginPath();
      context.ellipse(p.x + 2, p.y + 7, p.radius * 0.85, p.radius * 0.4, 0, 0, Math.PI * 2);
      context.fill();

      // Body radial gradient
      const baseColor = p.isGk ? '#0284c7' : PALETTE.solaris;
      const grad = context.createRadialGradient(p.x - 3, p.y - 3, 2, p.x, p.y, p.radius);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.35, baseColor);
      grad.addColorStop(1, PALETTE.solarisTrim);
      context.fillStyle = grad;
      context.beginPath();
      context.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      context.fill();

      // Trim ring
      context.strokeStyle = PALETTE.solarisTrim;
      context.lineWidth = 2;
      context.beginPath();
      context.arc(p.x, p.y, p.radius - 0.5, 0, Math.PI * 2);
      context.stroke();

      // Facing notch/boot
      const angle = Math.atan2(p.vy || 0, p.vx || 1);
      const notchX = p.x + Math.cos(angle) * (p.radius - 2);
      const notchY = p.y + Math.sin(angle) * (p.radius - 2);
      context.fillStyle = '#ffffff';
      context.beginPath();
      context.arc(notchX, notchY, 2.5, 0, Math.PI * 2);
      context.fill();

      // Jersey number (dark on light kit)
      drawText(p.number, p.x, p.y + 1, 11, '#0f172a', 'center', 'middle');

      // Active player indicator arc
      if (!p.isGk && i === activePlayerIndex) {
        context.strokeStyle = '#facc15';
        context.lineWidth = 2.5;
        context.beginPath();
        context.arc(p.x, p.y, p.radius + 6, -Math.PI * 0.75, Math.PI * 0.25);
        context.stroke();
      }
    }

    // Draw Nocturne players
    for (let i = 0; i < nocturnePlayers.length; i++) {
      const p = nocturnePlayers[i];
      // Soft elliptical shadow
      context.fillStyle = 'rgba(0, 0, 0, 0.4)';
      context.beginPath();
      context.ellipse(p.x + 2, p.y + 7, p.radius * 0.85, p.radius * 0.4, 0, 0, Math.PI * 2);
      context.fill();

      // Body radial gradient
      const baseColor = p.isGk ? '#7f1d1d' : PALETTE.nocturne;
      const grad = context.createRadialGradient(p.x - 3, p.y - 3, 2, p.x, p.y, p.radius);
      grad.addColorStop(0, '#fca5a5');
      grad.addColorStop(0.35, baseColor);
      grad.addColorStop(1, PALETTE.nocturneTrim);
      context.fillStyle = grad;
      context.beginPath();
      context.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      context.fill();

      // Trim ring
      context.strokeStyle = PALETTE.nocturneTrim;
      context.lineWidth = 2;
      context.beginPath();
      context.arc(p.x, p.y, p.radius - 0.5, 0, Math.PI * 2);
      context.stroke();

      // Facing notch/boot
      const angle = Math.atan2(p.vy || 0, p.vx || -1);
      const notchX = p.x + Math.cos(angle) * (p.radius - 2);
      const notchY = p.y + Math.sin(angle) * (p.radius - 2);
      context.fillStyle = '#ffffff';
      context.beginPath();
      context.arc(notchX, notchY, 2.5, 0, Math.PI * 2);
      context.fill();

      // Jersey number (white on dark kit)
      drawText(p.number, p.x, p.y + 1, 11, '#f8fafc', 'center', 'middle');
    }
  }

  function drawHud(state) {
    // Broadcast style scoreboard badge fully above pitch (y: 12 to 60)
    const boardWidth = 420;
    const boardHeight = 48;
    const boardX = FIELD.width / 2 - boardWidth / 2;
    const boardY = 12;

    context.fillStyle = 'rgba(15, 23, 42, 0.95)';
    context.beginPath();
    context.roundRect ? context.roundRect(boardX, boardY, boardWidth, boardHeight, 10) : context.rect(boardX, boardY, boardWidth, boardHeight);
    context.fill();
    context.strokeStyle = '#334155';
    context.lineWidth = 2;
    context.stroke();

    // Team color chips
    context.fillStyle = PALETTE.solaris;
    context.fillRect(boardX + 16, boardY + 14, 12, 20);
    context.fillStyle = PALETTE.nocturne;
    context.fillRect(boardX + boardWidth - 28, boardY + 14, 12, 20);

    drawText('SOLARIS', boardX + 75, boardY + 24, 15, PALETTE.solaris, 'center', 'middle');
    const scoreStr = `${state.scoreSolaris} - ${state.scoreNocturne}`;
    drawText(scoreStr, FIELD.width / 2, boardY + 24, 22, PALETTE.text, 'center', 'middle');
    drawText('NOCTURNE', boardX + boardWidth - 75, boardY + 24, 15, PALETTE.nocturne, 'center', 'middle');

    // Match clock in its own box below scoreboard or top right
    const matchMin = Math.min(45, Math.floor(state.clockSeconds * (45 / 150)));
    const clockDisplay = state.half === 1 ? `${matchMin}'` : `${45 + matchMin}'`;
    
    context.fillStyle = 'rgba(15, 23, 42, 0.90)';
    context.fillRect(FIELD.width / 2 - 50, boardY + boardHeight + 4, 100, 26);
    context.strokeStyle = '#334155';
    context.lineWidth = 1.5;
    context.strokeRect(FIELD.width / 2 - 50, boardY + boardHeight + 4, 100, 26);
    drawText(clockDisplay, FIELD.width / 2, boardY + boardHeight + 17, 16, PALETTE.muted, 'center', 'middle');

    // Goal Banner overlay
    if (state.matchPhase === 'goal') {
      context.fillStyle = 'rgba(15, 23, 42, 0.82)';
      context.fillRect(0, 260, FIELD.width, 200);
      const scorerText = state.goalScorerTeam === 1 ? 'GOAL! SOLARIS FC SCORES!' : 'GOAL! NOCTURNE SCORES!';
      drawText(scorerText, FIELD.width / 2, 360, 48, PALETTE.accent, 'center');
    }
  }

  function drawReticle(mouse) {
    if (!mouse || !mouse.active) return;
    context.strokeStyle = PALETTE.reticle;
    context.lineWidth = 2;
    context.beginPath();
    context.arc(mouse.x, mouse.y, 14, 0, Math.PI * 2);
    context.stroke();

    context.beginPath();
    context.moveTo(mouse.x - 20, mouse.y); context.lineTo(mouse.x - 6, mouse.y);
    context.moveTo(mouse.x + 6, mouse.y); context.lineTo(mouse.x + 20, mouse.y);
    context.moveTo(mouse.x, mouse.y - 20); context.lineTo(mouse.x, mouse.y - 6);
    context.moveTo(mouse.x, mouse.y + 6); context.lineTo(mouse.x, mouse.y + 20);
    context.stroke();
  }

  function drawPanel(title, lines, prompt) {
    const width = 640;
    const height = 360;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;

    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, width, height);
    context.strokeStyle = '#334155';
    context.lineWidth = 3;
    context.strokeRect(x, y, width, height);

    drawText(title, FIELD.width / 2, y + 60, 42, PALETTE.text, 'center');

    for (let i = 0; i < lines.length; i++) {
      drawText(lines[i], FIELD.width / 2, y + 130 + i * 32, 20, PALETTE.muted, 'center');
    }

    drawText(prompt, FIELD.width / 2, y + height - 50, 22, PALETTE.accent, 'center');
  }

  function drawVignette() {
    const grad = context.createRadialGradient(FIELD.width / 2, FIELD.height / 2, 400, FIELD.width / 2, FIELD.height / 2, 750);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0.65)');
    context.fillStyle = grad;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  function draw(state, screen, mouse) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);

    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawStadiumAndPitch(state);
    drawEntities(state);
    drawHud(state);

    // Reticle on user team only during play (not in shot frames)
    if (screen === SCREEN_PLAY && !isShotMode) {
      drawReticle(mouse);
    }

    drawVignette();

    if (screen === SCREEN_TITLE) {
      // Draw subtle confetti on title screen
      for (let i = 0; i < confettiParticles.length; i++) {
        const cp = confettiParticles[i];
        cp.x += cp.vx * 0.016;
        cp.y += cp.vy * 0.016;
        if (cp.y > FIELD.height) cp.y = 0;
        if (cp.x < 0) cp.x = FIELD.width;
        if (cp.x > FIELD.width) cp.x = 0;

        context.fillStyle = cp.color;
        context.fillRect(cp.x, cp.y, cp.size, cp.size * 0.6);
      }

      drawPanel(
        'SOLARIS FC',
        [
          'Sky-Blue SOLARIS vs Dark-Red NOCTURNE',
          'Move: Arrow Keys / WASD  |  Sprint: Shift',
          'Pass / Shoot: Hold Space & release for power',
          'Aim: Mouse Cursor Reticle',
        ],
        'Press Space, Enter, or Click to Start Match'
      );
    } else if (screen === SCREEN_PAUSED) {
      drawPanel('PAUSED', ['Game paused.', 'Press P or Esc to resume.'], 'Press P to Resume');
    } else if (screen === SCREEN_HALFTIME) {
      drawPanel('HALF TIME', [`Score: Solaris ${state.scoreSolaris} - ${state.scoreNocturne} Nocturne`, 'Teams switch sides for the second half.'], 'Press Space or Click to Start Second Half');
    } else if (screen === SCREEN_FULLTIME) {
      const winner = state.scoreSolaris > state.scoreNocturne ? 'SOLARIS FC WINS!' : state.scoreSolaris < state.scoreNocturne ? 'NOCTURNE WINS!' : 'FULL TIME: DRAW!';
      drawPanel('FULL TIME', [winner, `Final Score: Solaris ${state.scoreSolaris} - ${state.scoreNocturne} Nocturne`], 'Press Space or Click to Play Again');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
