import { compileMdxRuntime } from "ngxdocs-mdx";

export default async function loader(
  this: { async?(): (error: Error | null, code?: string) => void },
  source: string
) {
  const code = `export default ${JSON.stringify(await compileMdxRuntime(source))};`;
  const callback = this.async?.();
  if (callback) {
    callback(null, code);
  }
  return code;
}
