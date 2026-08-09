import type { CodeUsageGenerator } from "ngxdocs-openapi/requests/generators";

export const go: CodeUsageGenerator = {
  generate: (data) =>
    `req, _ := http.NewRequest(${JSON.stringify(data.method.toUpperCase())}, ${JSON.stringify(data.url)}, nil)\nres, _ := http.DefaultClient.Do(req)`,
  label: "Go",
  lang: "go",
};
