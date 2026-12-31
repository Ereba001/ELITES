export function spinTargetRotation(
  categories: string[],
  target: string,
  currentRotation: number,
): number {
  const n = categories.length
  const index = categories.indexOf(target)
  if (index < 0 || n === 0) return currentRotation
  const segment = 360 / n
  const segmentCenter = index * segment + segment / 2
  const base = -segmentCenter
  const normalized = ((base % 360) + 360) % 360
  const currentMod = ((currentRotation % 360) + 360) % 360
  let delta = normalized - currentMod
  if (delta < 0) delta += 360
  return currentRotation + 360 * 5 + delta
}
