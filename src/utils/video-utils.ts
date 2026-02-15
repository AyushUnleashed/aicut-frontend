export async function detectVideoFps(_videoUrl: string): Promise<number> {
  return 30
}

export function calculateVideoDuration(
  blocks: Array<{ start: number; end: number }>
): number {
  if (blocks.length === 0) return 0
  return Math.max(...blocks.map((b) => b.end))
}
