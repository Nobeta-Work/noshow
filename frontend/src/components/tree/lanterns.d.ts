export interface Lantern {
  arrived: number
  departed: number | null
}

export function syncLights(lights: Lantern[], count: number, now: number, compact: boolean, still: boolean): void

export function paintLanterns(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  seconds: number,
  eclipse: boolean,
  lowPower: boolean,
  still: boolean,
  lights: Lantern[],
): void
