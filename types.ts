
export enum GameState {
  START,
  PLAYING,
  GAMEOVER
}

export interface Vector {
  x: number;
  y: number;
}

export interface Fruit {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  emoji: string;
  isSliced: boolean;
  type: 'fruit' | 'bomb' | 'time';
  rotation: number;
  rotationSpeed: number;
}

export interface SlicedFruitPart {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rotation: number;
  rotationSpeed: number;
  emoji: string;
  opacity: number;
  color: string;
  side: 'left' | 'right';
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
}

export interface SlashPoint {
  x: number;
  y: number;
  time: number;
}
