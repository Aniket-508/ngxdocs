export type JSExecutableNode =
  | string
  | { type: string; [key: string]: unknown };

export interface JSExecutor {
  program(program: JSExecutableNode, context: Record<string, unknown>): unknown;
  expression(
    expression: JSExecutableNode,
    context: Record<string, unknown>
  ): unknown;
  getExports(): Record<string, unknown>;
}

export interface JSExecutorConfig {
  jsx: Record<string, unknown>;
  filePath: string;
}
