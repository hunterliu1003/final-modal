const directions: Record<string, { x: number, y: number }> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
}

/** Where an arrow key goes: a step, or five with Shift. Nothing for another key. */
export function arrowStep({ key, shiftKey, altKey, ctrlKey, metaKey }: KeyboardEvent, step: number) {
  const direction = directions[key]
  if (!direction || altKey || ctrlKey || metaKey)
    return
  const distance = step * (shiftKey ? 5 : 1)
  return { x: direction.x * distance, y: direction.y * distance }
}
