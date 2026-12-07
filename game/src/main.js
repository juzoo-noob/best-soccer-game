// Main boot and game loop for SOLARIS FC
import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_GOAL_NOCTURNE, EVENT_GOAL_SOLARIS, EVENT_KICK, EVENT_WHISTLE } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer, SCREEN_FULLTIME, SCREEN_HALFTIME, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';
import { createAudio } from './audio.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 12345;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas, seed, Boolean(shot));
const audio = createAudio(Boolean(shot));

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, null);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();

  function announce(msg) {
    status.textContent = msg;
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM) {
      if (screen === SCREEN_TITLE || screen === SCREEN_FULLTIME) {
        world.startMatch();
        screen = SCREEN_PLAY;
        audio.playWhistle();
        announce('Match started. Solaris vs Nocturne.');
      } else if (screen === SCREEN_HALFTIME) {
        world.state.matchPhase = 'play';
        screen = SCREEN_PLAY;
        audio.playWhistle();
        announce('Second half started.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Game resumed.');
      }
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Game paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Game resumed.');
      }
    }
  }

  function step() {
    if (screen === SCREEN_TITLE || screen === SCREEN_HALFTIME || screen === SCREEN_FULLTIME || screen === SCREEN_PAUSED) {
      return;
    }

    const dt = STEP;
    const inputVector = input.getVector();
    const sprint = input.isSprint();
    const chargeRelease = input.updateCharge(dt);

    // Aim vector from player position to mouse position
    const mouse = input.getMouse();
    const activePlayer = world.state.solarisPlayers[world.state.activePlayerIndex];
    const aimVector = {
      x: mouse.x - activePlayer.x,
      y: mouse.y - activePlayer.y,
    };
    const aimLen = Math.hypot(aimVector.x, aimVector.y);
    const normalizedAim = aimLen > 1 ? { x: aimVector.x / aimLen, y: aimVector.y / aimLen } : { x: 1, y: 0 };

    const events = world.step(dt, inputVector, sprint, chargeRelease, normalizedAim);

    if (events & EVENT_WHISTLE) {
      audio.playWhistle();
      if (world.state.matchPhase === 'halftime') {
        screen = SCREEN_HALFTIME;
        announce('Half time whistle.');
      } else if (world.state.matchPhase === 'fulltime') {
        screen = SCREEN_FULLTIME;
        announce('Full time whistle. Match ended.');
      }
    }
    if (events & EVENT_GOAL_SOLARIS || events & EVENT_GOAL_NOCTURNE) {
      audio.playGoal();
      announce('Goal scored!');
    }
    if (events & EVENT_KICK) {
      audio.playKick(0.8);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;

    handleActions();

    while (accumulator >= STEP) {
      step();
      accumulator -= STEP;
    }

    renderer.draw(world.state, screen, input.getMouse());
  }

  announce('SOLARIS FC. Press Space or Click to start.');
  requestAnimationFrame(frame);
}

if (shot) {
  runShot(shot);
} else {
  runGame();
}
