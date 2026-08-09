import type { CodeUsageGeneratorRegistry } from "ngxdocs-openapi/requests/generators";
import { csharp } from "ngxdocs-openapi/requests/generators/csharp";
import { curl } from "ngxdocs-openapi/requests/generators/curl";
import { go } from "ngxdocs-openapi/requests/generators/go";
import { java } from "ngxdocs-openapi/requests/generators/java";
import { javascript } from "ngxdocs-openapi/requests/generators/javascript";
import { python } from "ngxdocs-openapi/requests/generators/python";
import { rust } from "ngxdocs-openapi/requests/generators/rust";

export function registerDefault(registry: CodeUsageGeneratorRegistry) {
  return registry
    .add("curl", curl)
    .add("js", javascript)
    .add("go", go)
    .add("python", python)
    .add("java", java)
    .add("csharp", csharp)
    .add("rust", rust);
}
