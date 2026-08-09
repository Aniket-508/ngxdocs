import type { CodeUsageGenerator } from "ngxdocs-openapi/requests/generators";

export const csharp: CodeUsageGenerator = {
  generate: (data) =>
    `var request = new HttpRequestMessage(HttpMethod.${data.method[0].toUpperCase() + data.method.slice(1).toLowerCase()}, ${JSON.stringify(data.url)});\nvar response = await client.SendAsync(request);`,
  label: "C#",
  lang: "csharp",
};
