/** Projection depth from face width + style (inches) */
export function mouldingDepthInches(type: 'simple' | 'bezel' | 'victorian', thicknessIn: number) {
  if (type === 'simple') return Math.max(0.25, thicknessIn * 0.55)
  if (type === 'bezel') return Math.max(0.35, thicknessIn * 0.72)
  // Chunkier silhouette for Victorian (~0.7× face)
  return Math.max(0.5, thicknessIn * 0.7)
}
