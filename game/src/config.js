// Gobble Dash — tuning constants and the warm autumn palette.
// One job: every number the game balances on lives here, so tuning is one edit.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 620;

export const TURKEY_X = 320;          // turkey's home spot on screen (px from left)
export const TURKEY_MIN_DX = -120;    // how far left the player can drift
export const TURKEY_MAX_DX = 170;     // how far right the player can drift
export const TURKEY_HALF_W = 26;
export const TURKEY_H = 72;

export const BASE_SCROLL = 300;       // world speed at a steady run (px/s)
export const MIN_SCROLL = 180;        // holding Left / A
export const MAX_SCROLL = 430;        // holding Right / D
export const SCROLL_ACCEL = 900;      // how fast scroll speed changes (px/s^2)
export const STUMBLE_TIME = 0.8;      // seconds the turkey stops after a hit
export const INVULN_TIME = 1.2;       // seconds of blinking safety after a hit

export const GRAVITY = 2400;          // px/s^2
export const JUMP_VEL = -860;         // px/s, one hop clears an oven
export const DOUBLE_JUMP_VEL = -720;  // second hop, only with a feather spent? no: always allowed once

export const ESCAPE_METERS = 1000;    // distance that wins the run
export const START_LIVES = 3;
export const START_DASHES = 2;
export const MAX_DASHES = 3;
export const DASH_PUSH = 150;         // px the farmer is shoved back by a dash
export const DASH_SPEED = 620;        // scroll speed during a dash (px/s)
export const DASH_TIME = 0.45;        // seconds a dash lasts

export const FARMER_MIN_SPEED = 252;  // farmer's own world speed (px/s)
export const FARMER_MAX_SPEED = 312;  // at the kitchen approach
export const FARMER_CATCH_GAP = 48;   // gap below this means caught
export const FARMER_WARN_GAP = 190;   // gap below this flashes the warning
export const FARMER_FAR_GAP = 600;    // beyond this the farmer hurries back

export const KNIFE_FALL_SPEED = 950;  // px/s once released
export const KNIFE_TELEGRAPH = 0.75;  // seconds of warning marker before release
export const OVEN_W = 118;
export const OVEN_H = 96;

export const CORN_SCORE = 50;
export const FEATHER_SCORE = 25;
export const ESCAPE_BONUS = 1000;
export const LIFE_BONUS = 250;

export const PALETTE = {
  duskTop: '#5b2a4a', duskMid: '#c65d3b', duskLow: '#f7b267',
  nightTop: '#2e1a3d', nightMid: '#8e3b52', nightLow: '#e07a4a',
  ground: '#7a4a22', groundDark: '#5d3718', grass: '#c98a2e',
  fence: '#8a5a2b', barn: '#a03d2d', barnRoof: '#6e2a1e',
  hay: '#e0a83c', pumpkin: '#e8701f', leaf1: '#d97b29', leaf2: '#b8452a',
  ovenBrick: '#8c4a2f', ovenGlow: '#ff9a2a', ovenFire: '#ffd23e',
  turkeyBody: '#8a5a2b', turkeyWing: '#6e4520', turkeyHead: '#f5d7a1',
  turkeyBeak: '#e8862a', turkeyWattle: '#c62f2f', turkeyTail: '#5d3a1a',
  farmerShirt: '#3e6b8e', farmerOveralls: '#2f4d6b', farmerHat: '#d9b25f',
  farmerSkin: '#e8b98a', knife: '#d7dde3', knifeEdge: '#ffffff',
  corn: '#ffd23e', feather: '#fff3d6',
  hudBg: 'rgba(43,26,18,0.72)', hudText: '#fff3d6', hudAccent: '#ffd23e',
  danger: '#ff4d2e', ok: '#7ed957',
};

export function stageFor(meters) {
  if (meters < 300) return { name: 'FARMYARD', ovenEvery: 620, knifeEvery: 2.6, farmerBoost: 0 };
  if (meters < 650) return { name: 'BARN LANE', ovenEvery: 480, knifeEvery: 2.1, farmerBoost: 22 };
  return { name: 'KITCHEN APPROACH', ovenEvery: 360, knifeEvery: 1.7, farmerBoost: 44 };
}
