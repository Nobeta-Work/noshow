// A manual choice lives until the next local 06:00/18:00 boundary or a reload.
// Setting local hours (instead of adding 12 hours) follows DST transitions.
export function skyAt(now: Date, overrideUntil: number) {
  const hour = now.getHours()
  const night = hour < 6 || hour >= 18
  const boundary = new Date(now).setHours(hour < 6 ? 6 : hour < 18 ? 18 : 30, 0, 0, 0)
  return { night, boundary, eclipse: overrideUntil === boundary ? !night : night }
}
