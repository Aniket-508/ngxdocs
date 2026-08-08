import {
  compileExecutableMdx,
  localMd as createLocalMd,
  type LocalMarkdownOptions,
} from "@ngxdocs/local-md";
export * from "@ngxdocs/local-md";
export interface MarkdownCompilerOptions {
  components?: Record<string, never>;
}
export function createMarkdownCompiler(options: MarkdownCompilerOptions = {}) {
  return { compile: (source: string) => compileExecutableMdx(source, { runtime: options }) };
}
export function localMd(options: LocalMarkdownOptions) {
  return createLocalMd(options);
}
