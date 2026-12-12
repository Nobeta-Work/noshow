import type { Lantern } from './lanterns'

export interface TreeScene {
  readonly growing: boolean
  readonly disk: { x: number; y: number; r: number }
  draw(seconds: number, still: boolean, lights: Lantern[]): void
  onDisk(x: number, y: number): boolean
  breeze(x: number, y: number, seconds: number, tap: boolean): void
}

export function makeTree(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  deviceScale: number,
  seed: number,
  lowPower: boolean,
  sprout: boolean,
  eclipse: boolean,
): TreeScene
