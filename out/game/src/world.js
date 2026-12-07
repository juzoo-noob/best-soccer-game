// Soccer game world logic for SOLARIS FC
import { FIELD } from './config.js';

export const EVENT_NONE = 0;
export const EVENT_GOAL_SOLARIS = 1;
export const EVENT_GOAL_NOCTURNE = 2;
export const EVENT_KICK = 4;
export const EVENT_WHISTLE = 8;

export function createWorld(random) {
  const pitch = {
    left: FIELD.originX,
    right: FIELD.originX + FIELD.length,
    top: 360 - FIELD.widthPitch / 2,
    bottom: 360 + FIELD.widthPitch / 2,
    centerX: FIELD.originX + FIELD.length / 2,
    centerY: 360,
    goalWidth: FIELD.goalWidth,
    goalDepth: FIELD.goalDepth,
  };

  const ball = {
    x: pitch.centerX,
    y: pitch.centerY,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    radius: 10,
    trail: [],
    possessor: null,
  };

  // Teams: 6 players each (1 GK, 5 outfield players -> total 10 outfield + 2 keepers)
  const solarisPlayers = [
    { id: 's0', team: 1, isGk: true, number: 1, x: pitch.left + 25, y: 360, vx: 0, vy: 0, radius: 15, stamina: 1.0, maxSpeed: 210, baseHomeX: pitch.left + 40, baseHomeY: 360 },
    { id: 's1', team: 1, isGk: false, number: 2, x: pitch.centerX - 260, y: 240, vx: 0, vy: 0, radius: 15, stamina: 1.0, maxSpeed: 260, baseHomeX: pitch.centerX - 280, baseHomeY: 220 },
    { id: 's2', team: 1, isGk: false, number: 3, x: pitch.centerX - 260, y: 480, vx: 0, vy: 0, radius: 15, stamina: 1.0, maxSpeed: 260, baseHomeX: pitch.centerX - 280, baseHomeY: 500 },
    { id: 's3', team: 1, isGk: false, number: 4, x: pitch.centerX - 150, y: 220, vx: 0, vy: 0, radius: 15, stamina: 1.0, maxSpeed: 280, baseHomeX: pitch.centerX - 160, baseHomeY: 260 },
    { id: 's4', team: 1, isGk: false, number: 5, x: pitch.centerX - 150, y: 500, vx: 0, vy: 0, radius: 15, stamina: 1.0, maxSpeed: 280, baseHomeX: pitch.centerX - 160, baseHomeY: 460 },
    { id: 's5', team: 1, isGk: false, number: 6, x: pitch.centerX - 80, y: 360, vx: 0, vy: 0, radius: 15, stamina: 1.0, maxSpeed: 290, baseHomeX: pitch.centerX - 100, baseHomeY: 360 },
  ];

  const nocturnePlayers = [
    { id: 'n0', team: 2, isGk: true, number: 1, x: pitch.right - 25, y: 360, vx: 0, vy: 0, radius: 15, stamina: 1.0, maxSpeed: 210, baseHomeX: pitch.right - 40, baseHomeY: 360 },
    { id: 'n1', team: 2, isGk: false, number: 2, x: pitch.centerX + 260, y: 240, vx: 0, vy: 0, radius: 15, stamina: 1.0, maxSpeed: 260, baseHomeX: pitch.centerX + 280, baseHomeY: 220 },
    { id: 'n2', team: 2, isGk: false, number: 3, x: pitch.centerX + 260, y: 480, vx: 0, vy: 0, radius: 15, stamina: 1.0, maxSpeed: 260, baseHomeX: pitch.centerX + 280, baseHomeY: 500 },
    { id: 'n3', team: 2, isGk: false, number: 4, x: pitch.centerX + 150, y: 220, vx: 0, vy: 0, radius: 15, stamina: 1.0, maxSpeed: 280, baseHomeX: pitch.centerX + 160, baseHomeY: 260 },
    { id: 'n4', team: 2, isGk: false, number: 5, x: pitch.centerX + 150, y: 500, vx: 0, vy: 0, radius: 15, stamina: 1.0, maxSpeed: 280, baseHomeX: pitch.centerX + 160, baseHomeY: 460 },
    { id: 'n5', team: 2, isGk: false, number: 6, x: pitch.centerX + 80, y: 360, vx: 0, vy: 0, radius: 15, stamina: 1.0, maxSpeed: 290, baseHomeX: pitch.centerX + 100, baseHomeY: 360 },
  ];

  const state = {
    pitch,
    ball,
    solarisPlayers,
    nocturnePlayers,
    scoreSolaris: 0,
    scoreNocturne: 0,
    half: 1, // 1 or 2
    clockSeconds: 0, // 0 to 150 seconds per half (mapping to 45 mins)
    matchPhase: 'title', // 'title', 'kickoff', 'play', 'halftime', 'fulltime', 'goal'
    activePlayerIndex: 1, // index in solarisPlayers (non-GK)
    goalScorerTeam: 0,
    goalBannerTimer: 0,
    matchEnded: false,
  };

  function resetPositions(kickoffTeam = 1) {
    ball.x = pitch.centerX;
    ball.y = pitch.centerY;
    ball.z = 0;
    ball.vx = 0;
    ball.vy = 0;
    ball.vz = 0;
    ball.possessor = null;
    ball.trail = [];

    // Solaris positions
    solarisPlayers[0].x = pitch.left + 30; solarisPlayers[0].y = 360; solarisPlayers[0].vx = 0; solarisPlayers[0].vy = 0;
    solarisPlayers[1].x = pitch.centerX - 260; solarisPlayers[1].y = 220; solarisPlayers[1].vx = 0; solarisPlayers[1].vy = 0;
    solarisPlayers[2].x = pitch.centerX - 260; solarisPlayers[2].y = 500; solarisPlayers[2].vx = 0; solarisPlayers[2].vy = 0;
    solarisPlayers[3].x = pitch.centerX - 160; solarisPlayers[3].y = 260; solarisPlayers[3].vx = 0; solarisPlayers[3].vy = 0;
    solarisPlayers[4].x = pitch.centerX - 160; solarisPlayers[4].y = 460; solarisPlayers[4].vx = 0; solarisPlayers[4].vy = 0;
    solarisPlayers[5].x = kickoffTeam === 1 ? pitch.centerX - 15 : pitch.centerX - 100; solarisPlayers[5].y = 360; solarisPlayers[5].vx = 0; solarisPlayers[5].vy = 0;

    // Nocturne positions
    nocturnePlayers[0].x = pitch.right - 30; nocturnePlayers[0].y = 360; nocturnePlayers[0].vx = 0; nocturnePlayers[0].vy = 0;
    nocturnePlayers[1].x = pitch.centerX + 260; nocturnePlayers[1].y = 220; nocturnePlayers[1].vx = 0; nocturnePlayers[1].vy = 0;
    nocturnePlayers[2].x = pitch.centerX + 260; nocturnePlayers[2].y = 500; nocturnePlayers[2].vx = 0; nocturnePlayers[2].vy = 0;
    nocturnePlayers[3].x = pitch.centerX + 160; nocturnePlayers[3].y = 260; nocturnePlayers[3].vx = 0; nocturnePlayers[3].vy = 0;
    nocturnePlayers[4].x = pitch.centerX + 160; nocturnePlayers[4].y = 460; nocturnePlayers[4].vx = 0; nocturnePlayers[4].vy = 0;
    nocturnePlayers[5].x = kickoffTeam === 2 ? pitch.centerX + 15 : pitch.centerX + 100; nocturnePlayers[5].y = 360; nocturnePlayers[5].vx = 0; nocturnePlayers[5].vy = 0;
  }

  function resetMatch() {
    state.scoreSolaris = 0;
    state.scoreNocturne = 0;
    state.half = 1;
    state.clockSeconds = 0;
    state.matchPhase = 'play';
    state.matchEnded = false;
    resetPositions(1);
  }

  function startMatch() {
    resetMatch();
  }

  function updateActivePlayer() {
    // Find closest Solaris non-GK player to ball
    let closestIdx = 1;
    let minDist = Infinity;
    for (let i = 1; i < solarisPlayers.length; i++) {
      const p = solarisPlayers[i];
      const dist = Math.hypot(p.x - ball.x, p.y - ball.y);
      if (dist < minDist) {
        minDist = dist;
        closestIdx = i;
      }
    }
    state.activePlayerIndex = closestIdx;
  }

  function step(dt, inputVector, sprint, chargePowerRelease, aimVector) {
    if (state.matchPhase === 'title' || state.matchPhase === 'halftime' || state.matchPhase === 'fulltime') {
      return EVENT_NONE;
    }

    let events = EVENT_NONE;

    if (state.matchPhase === 'goal') {
      state.goalBannerTimer -= dt;
      if (state.goalBannerTimer <= 0) {
        state.matchPhase = 'play';
        resetPositions(state.goalScorerTeam === 1 ? 2 : 1);
      }
      return events;
    }

    // Clock progression: 150 seconds per half = 45 match minutes
    state.clockSeconds += dt;
    const maxHalfSeconds = 150;
    if (state.clockSeconds >= maxHalfSeconds) {
      if (state.half === 1) {
        state.half = 2;
        state.clockSeconds = 0;
        state.matchPhase = 'halftime';
        return EVENT_WHISTLE;
      } else {
        state.matchPhase = 'fulltime';
        state.matchEnded = true;
        return EVENT_WHISTLE;
      }
    }

    updateActivePlayer();

    // Update Ball Trail
    ball.trail.push({ x: ball.x, y: ball.y });
    if (ball.trail.length > 8) ball.trail.shift();

    // Ball physics if free
    if (ball.possessor === null) {
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;
      ball.vx *= 0.98;
      ball.vy *= 0.98;

      if (ball.z > 0) {
        ball.z -= 200 * dt;
        if (ball.z < 0) ball.z = 0;
      }

      // Pitch boundaries bounce
      if (ball.y - ball.radius < pitch.top) {
        ball.y = pitch.top + ball.radius;
        ball.vy *= -0.6;
      } else if (ball.y + ball.radius > pitch.bottom) {
        ball.y = pitch.bottom - ball.radius;
        ball.vy *= -0.6;
      }

      // Goal check (left and right goals)
      const goalTop = 360 - pitch.goalWidth / 2;
      const goalBottom = 360 + pitch.goalWidth / 2;

      if (ball.x - ball.radius <= pitch.left) {
        if (ball.y >= goalTop && ball.y <= goalBottom && ball.z < 45) {
          // Nocturne goal!
          state.scoreNocturne += 1;
          state.goalScorerTeam = 2;
          state.matchPhase = 'goal';
          state.goalBannerTimer = 2.5;
          return EVENT_GOAL_NOCTURNE;
        } else {
          ball.x = pitch.left + ball.radius;
          ball.vx *= -0.6;
        }
      } else if (ball.x + ball.radius >= pitch.right) {
        if (ball.y >= goalTop && ball.y <= goalBottom && ball.z < 45) {
          // Solaris goal!
          state.scoreSolaris += 1;
          state.goalScorerTeam = 1;
          state.matchPhase = 'goal';
          state.goalBannerTimer = 2.5;
          return EVENT_GOAL_SOLARIS;
        } else {
          ball.x = pitch.right - ball.radius;
          ball.vx *= -0.6;
        }
      }
    } else {
      // Ball held by possessor
      const p = ball.possessor;
      const faceAngle = Math.atan2(aimVector.y, aimVector.x);
      ball.x = p.x + Math.cos(faceAngle) * (p.radius + 4);
      ball.y = p.y + Math.sin(faceAngle) * (p.radius + 4);
      ball.z = 0;
      ball.vx = p.vx;
      ball.vy = p.vy;

      // Handle shot / pass release
      if (chargePowerRelease > 0) {
        const speed = 350 + chargePowerRelease * 550;
        ball.vx = Math.cos(faceAngle) * speed;
        ball.vy = Math.sin(faceAngle) * speed;
        ball.z = chargePowerRelease * 20; // chip/air shot
        ball.possessor = null;
        events |= EVENT_KICK;
      }
    }

    // Move Solaris players
    for (let i = 0; i < solarisPlayers.length; i++) {
      const p = solarisPlayers[i];
      if (p.isGk) {
        // Goalkeeper tracks ball vertically within goal
        const targetY = Math.max(pitch.top + pitch.goalWidth / 2 - 30, Math.min(pitch.bottom - pitch.goalWidth / 2 + 30, ball.y));
        const dy = targetY - p.y;
        p.y += dy * 3.5 * dt;
        p.x = pitch.left + 30;
      } else if (i === state.activePlayerIndex && ball.possessor === null) {
        // User controlled
        const spd = sprint && p.stamina > 0.1 ? p.maxSpeed * 1.4 : p.maxSpeed;
        if (sprint) p.stamina = Math.max(0, p.stamina - dt * 0.4);
        else p.stamina = Math.min(1.0, p.stamina + dt * 0.3);

        p.vx = inputVector.x * spd;
        p.vy = inputVector.y * spd;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      } else {
        // AI positioning for Solaris outfield
        const homeX = p.baseHomeX + (ball.x - pitch.centerX) * 0.22;
        const homeY = p.baseHomeY + (ball.y - 360) * 0.22;
        const dx = homeX - p.x;
        const dy = homeY - p.y;
        p.vx = dx * 2.2;
        p.vy = dy * 2.2;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }

      // Clamp Solaris inside pitch
      p.x = Math.max(pitch.left + 10, Math.min(pitch.centerX - 5, p.x));
      p.y = Math.max(pitch.top + 10, Math.min(pitch.bottom - 10, p.y));

      // Check ball pickup / tackle
      if (ball.possessor === null && Math.hypot(p.x - ball.x, p.y - ball.y) < p.radius + ball.radius + 6) {
        ball.possessor = p;
      }
    }

    // Move Nocturne AI players
    for (let i = 0; i < nocturnePlayers.length; i++) {
      const p = nocturnePlayers[i];
      if (p.isGk) {
        // Diving keeper
        const targetY = Math.max(pitch.top + pitch.goalWidth / 2 - 30, Math.min(pitch.bottom - pitch.goalWidth / 2 + 30, ball.y));
        const dy = targetY - p.y;
        p.y += dy * 4.0 * dt;
        p.x = pitch.right - 30;
      } else {
        // AI tactical movement: press ball or hold formation
        const distToBall = Math.hypot(ball.x - p.x, ball.y - p.y);
        let targetX = p.baseHomeX;
        let targetY = p.baseHomeY;

        if (distToBall < 350 || (ball.x > pitch.centerX && ball.possessor?.team === 1)) {
          // Press ball carrier or ball
          targetX = ball.x + (i === 1 ? -30 : 20);
          targetY = ball.y + (i % 2 === 0 ? 40 : -40);
        }

        const dx = targetX - p.x;
        const dy = targetY - p.y;
        const d = Math.hypot(dx, dy);
        const spd = p.maxSpeed * 0.95;
        if (d > 2) {
          p.vx = (dx / d) * spd;
          p.vy = (dy / d) * spd;
        } else {
          p.vx = 0;
          p.vy = 0;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        // Clamp Nocturne inside pitch
        p.x = Math.max(pitch.centerX + 5, Math.min(pitch.right - 10, p.x));
        p.y = Math.max(pitch.top + 10, Math.min(pitch.bottom - 10, p.y));

        // Nocturne tackle / ball pickup
        if (ball.possessor === null && distToBall < p.radius + ball.radius + 6) {
          if (random() < 0.75) {
            ball.possessor = p;
          }
        } else if (ball.possessor?.team === 1 && distToBall < p.radius + ball.radius + 15) {
          // Contact tackle chance
          if (random() < 0.03) {
            ball.possessor = null;
            ball.vx = -250 + random() * 100;
            ball.vy = -100 + random() * 200;
          }
        }
      }
    }

    if (ball.possessor?.team === 2) {
      // Nocturne AI shooting/passing when near goal
      const distToSolarisGoal = Math.hypot(pitch.left - ball.x, 360 - ball.y);
      if (distToSolarisGoal < 400 && random() < 0.02) {
        const angleToGoal = Math.atan2(360 + (random() * 80 - 40) - ball.y, pitch.left - ball.x);
        ball.possessor.vx = 0;
        ball.possessor.vy = 0;
        ball.vx = Math.cos(angleToGoal) * 550;
        ball.vy = Math.sin(angleToGoal) * 550;
        ball.possessor = null;
      }
    }

    return events;
  }

  return { state, startMatch, resetMatch, step };
}
