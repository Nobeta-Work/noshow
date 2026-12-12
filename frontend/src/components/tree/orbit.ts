const slots: Record<number, number[]> = {
  1: [.30],
  2: [.238, .762],
  3: [.126, .326, .766],
  4: [.122, .317, .683, .878],
}

// Keep icons on M0 599 Q500 828 1000 599 without measuring the SVG on resize.
export function nodeStyle(count: number, index: number) {
  const x = slots[count]![index]!
  const y = .599 + .458 * x * (1 - x)
  return { left: (x * 100) + '%', top: (y * 100) + '%', '--lag': (-1.3 * index) + 's' }
}

export function orbitPage(index: number, length: number, compact: boolean) {
  const size = compact ? 2 : 4
  const count = Math.max(1, Math.ceil(length / size))
  const current = Math.min(count - 1, Math.floor(Math.max(index, 0) / size))
  return { size, count, current, start: current * size }
}
