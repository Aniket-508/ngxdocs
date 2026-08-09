export function anchorSegments(...segments: string[]): string {
  return segments
    .filter(Boolean)
    .map((value) =>
      value
        .trim()
        .toLowerCase()
        .replaceAll(/[^a-z0-9]+/g, "-")
        .replaceAll(/^-|-$/g, "")
    )
    .join("--");
}
export function anchorIdStartsWith(id: string, prefix: string): boolean {
  return id === prefix || id.startsWith(`${prefix}--`);
}
