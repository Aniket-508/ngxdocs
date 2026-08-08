export default function loader(source: string): string {
  const match = /^---\n([\s\S]*?)\n---/.exec(source);
  return `export default ${JSON.stringify({ raw: match?.[1] ?? "" })};`;
}
