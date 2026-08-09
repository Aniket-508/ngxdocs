import type {
  JSExecutableNode,
  JSExecutor,
  JSExecutorConfig,
} from "@ngxdocs/local-md/js/executor";

/** Small CSP-safe evaluator for literal and expression ESTree nodes. */
export function executorVirtual(_options: JSExecutorConfig): JSExecutor {
  const exported: Record<string, unknown> = {};
  return {
    expression(expression, context) {
      return evaluate(expression, context);
    },
    getExports() {
      return exported;
    },
    program(program, context) {
      if (typeof program === "string") {
        throw new TypeError(
          "The virtual executor requires a structured program node"
        );
      }
      const body = (program["body"] as JSExecutableNode[] | undefined) ?? [];
      let result: unknown;
      for (const statement of body) {
        if (
          typeof statement !== "string" &&
          statement.type === "ExportNamedDeclaration"
        ) {
          const declaration = statement["declaration"] as
            | JSExecutableNode
            | undefined;
          const declarations = declaration
            ? (record(declaration)["declarations"] as
                | JSExecutableNode[]
                | undefined)
            : undefined;
          for (const item of declarations ?? []) {
            const itemRecord = record(item);
            const id = record(itemRecord["id"] as JSExecutableNode);
            const init = itemRecord["init"] as JSExecutableNode;
            exported[String(id["name"])] = evaluate(init, {
              ...context,
              ...exported,
            });
          }
        } else {
          result = evaluate(statement, { ...context, ...exported });
        }
      }
      return result;
    },
  };
}

function evaluate(
  node: JSExecutableNode,
  context: Record<string, unknown>
): unknown {
  if (typeof node === "string") {
    if (node in context) {
      return context[node];
    }
    try {
      return JSON.parse(node);
    } catch {
      throw new TypeError(`Unsupported virtual expression: ${node}`);
    }
  }
  switch (node.type) {
    case "Literal": {
      return node["value"];
    }
    case "Identifier": {
      return context[String(node["name"])];
    }
    case "ExpressionStatement": {
      return evaluate(node["expression"] as JSExecutableNode, context);
    }
    case "ArrayExpression": {
      return ((node["elements"] as JSExecutableNode[]) ?? []).map((item) =>
        evaluate(item, context)
      );
    }
    case "ObjectExpression": {
      return Object.fromEntries(
        ((node["properties"] as JSExecutableNode[]) ?? []).map((property) => {
          const propertyRecord = record(property);
          const key = record(propertyRecord["key"] as JSExecutableNode);
          return [
            String(key["name"] ?? key["value"]),
            evaluate(propertyRecord["value"] as JSExecutableNode, context),
          ];
        })
      );
    }
    case "MemberExpression": {
      const object = evaluate(
        node["object"] as JSExecutableNode,
        context
      ) as Record<string, unknown>;
      const property = record(node["property"] as JSExecutableNode);
      return object?.[String(property["name"] ?? property["value"])];
    }
    case "BinaryExpression":
    case "LogicalExpression": {
      return binary(
        String(node["operator"]),
        evaluate(node["left"] as JSExecutableNode, context),
        evaluate(node["right"] as JSExecutableNode, context)
      );
    }
    default: {
      throw new TypeError(`Unsupported virtual node: ${node.type}`);
    }
  }
}

function record(node: JSExecutableNode): {
  type: string;
  [key: string]: unknown;
} {
  if (typeof node === "string") {
    throw new TypeError(
      `Expected a structured virtual node, received: ${node}`
    );
  }
  return node;
}

function binary(operator: string, left: unknown, right: unknown): unknown {
  if (operator === "+") {
    return (left as number) + (right as number);
  }
  if (operator === "-") {
    return (left as number) - (right as number);
  }
  if (operator === "*") {
    return (left as number) * (right as number);
  }
  if (operator === "/") {
    return (left as number) / (right as number);
  }
  if (operator === "===") {
    return left === right;
  }
  if (operator === "!==") {
    return left !== right;
  }
  if (operator === "&&") {
    return left && right;
  }
  if (operator === "||") {
    return left || right;
  }
  throw new TypeError(`Unsupported virtual operator: ${operator}`);
}
