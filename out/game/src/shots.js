// Screenshot staging for SOLARIS FC (?shot=start|play|end)
import { STEP } from './config.js';
import { SCREEN_FULLTIME, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

export function stageShot(name, world) {
  world.resetMatch();

  if (name === 'play') {
    // Action frame requirement: ALL 10 outfield players + 2 keepers on pitch.
    // Ball near right penalty box with 3 attackers and 2 defenders in pressing duel,
    // keepers on their lines, other midfielders spread in formation.
    // Clock 23', score 1-0.
    world.state.scoreSolaris = 1;
    world.state.scoreNocturne = 0;
    world.state.half = 1;
    world.state.clockSeconds = 23 * (150 / 45); // 23'
    world.state.matchPhase = 'play';

    const pitch = world.state.pitch;

    // Ball near right penalty box
    world.state.ball.x = pitch.right - 170;
    world.state.ball.y = pitch.centerY + 20;
    world.state.ball.z = 0;
    world.state.ball.vx = 140;
    world.state.ball.vy = -50;
    world.state.ball.possessor = null;

    // Keepers on their lines
    world.state.solarisPlayers[0].x = pitch.left + 30;
    world.state.solarisPlayers[0].y = pitch.centerY;
    world.state.nocturnePlayers[0].x = pitch.right - 30;
    world.state.nocturnePlayers[0].y = pitch.centerY;

    // 3 Solaris attackers & 2 Nocturne defenders clustered around ball in pressing duel
    world.state.solarisPlayers[1].x = world.state.ball.x - 22;
    world.state.solarisPlayers[1].y = world.state.ball.y - 18;
    world.state.solarisPlayers[2].x = world.state.ball.x - 35;
    world.state.solarisPlayers[2].y = world.state.ball.y + 24;
    world.state.solarisPlayers[3].x = world.state.ball.x - 60;
    world.state.solarisPlayers[3].y = world.state.ball.y - 5;

    world.state.nocturnePlayers[1].x = world.state.ball.x + 18;
    world.state.nocturnePlayers[1].y = world.state.ball.y - 12;
    world.state.nocturnePlayers[2].x = world.state.ball.x + 25;
    world.state.nocturnePlayers[2].y = world.state.ball.y + 22;

    // Other midfielders spread in formation
    world.state.solarisPlayers[4].x = pitch.centerX - 160;
    world.state.solarisPlayers[4].y = pitch.centerY - 110;
    world.state.solarisPlayers[5].x = pitch.centerX - 220;
    world.state.solarisPlayers[5].y = pitch.centerY + 130;

    world.state.nocturnePlayers[3].x = pitch.centerX + 130;
    world.state.nocturnePlayers[3].y = pitch.centerY - 100;
    world.state.nocturnePlayers[4].x = pitch.centerX + 180;
    world.state.nocturnePlayers[4].y = pitch.centerY + 110;
    world.state.nocturnePlayers[5].x = pitch.centerX + 260;
    world.state.nocturnePlayers[5].y = pitch.centerY;

    return { screen: SCREEN_PLAY };
  } else if (name === 'end') {
    // End screen requirement: clock reads 90', full time panel, score 3-2
    world.state.scoreSolaris = 3;
    world.state.scoreNocturne = 2;
    world.state.half = 2;
    world.state.clockSeconds = 150; // 90 mins
    world.state.matchPhase = 'fulltime';
    return { screen: SCREEN_FULLTIME };
  } else {
    // Title screen
    world.state.matchPhase = 'title';
    return { screen: SCREEN_TITLE };
  }
}
