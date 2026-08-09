import type {
  JSExecutableNode,
  JSExecutor,
  JSExecutorConfig,
} from "@ngxdocs/local-md/js/executor";

/** Execute trusted JavaScript with the host engine. */
export function executorNative(options: JSExecutorConfig): JSExecutor {
  const exported: Record<string, unknown> = {};
  const runtime = { ...options.jsx, __ngxdocs_exports: exported };

  return {
    expression(expression, context) {
      return execute(`return (${nodeToCode(expression)});`, {
        ...runtime,
        ...context,
      });
    },
    getExports() {
      return exported;
    },
    program(program, context) {
      let code = nodeToCode(program);
      const scope = { ...runtime, ...context };
      code = code.replace(
        /export\s+const\s+([A-Za-z_$][\w$]*)\s*=\s*([^;]+);?/g,
        (_match, name: string, expression: string) => {
          exported[name] = execute(`return (${expression});`, {
            ...scope,
            ...exported,
          });
          return "";
        }
      );
      code = code.replace(
        /export\s+default\s+([^;]+);?/g,
        (_match, expression: string) => {
          exported["default"] = execute(`return (${expression});`, {
            ...scope,
            ...exported,
          });
          return "";
        }
      );
      return code.trim() ? execute(code, { ...scope, ...exported }) : undefined;
    },
  };
}

function execute(code: string, context: Record<string, unknown>): unknown {
  const evaluator = new Function(
    ...Object.keys(context),
    `"use strict"; ${code}`
  );
  return evaluator(...Object.values(context));
}

function nodeToCode(node: JSExecutableNode): string {
  if (typeof node === "string") {
    return node;
  }
  if (typeof node["source"] === "string") {
    return node["source"];
  }
  if (typeof node["raw"] === "string") {
    return node["raw"];
  }
  if (node.type === "Literal") {
    return JSON.stringify(node["value"]);
  }
  if (node.type === "Identifier") {
    return String(node["name"]);
  }
  throw new TypeError(`Unsupported executable node in ${node.type}`);
}
