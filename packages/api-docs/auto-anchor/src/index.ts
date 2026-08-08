export function anchorSegments(...segments: string[]): string {
  return segments
    .filter(Boolean)
    .map((value) =>
      value
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, ""),
    )
    .join("--");
}
export function anchorIdStartsWith(id: string, prefix: string): boolean {
  return id === prefix || id.startsWith(`${prefix}--`);
}
