/** Returns INP from the ten longest interactions and the total interaction count. */
export function inpOf(longest: number[], count: number): number {
  if (!longest.length) return 0
  return longest[Math.min(longest.length - 1, Math.min(9, Math.floor(count / 50)))]!
}
