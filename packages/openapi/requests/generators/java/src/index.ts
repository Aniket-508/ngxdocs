import type { CodeUsageGenerator } from "ngxdocs-openapi/requests/generators";

export const java: CodeUsageGenerator = {
  generate: (data) =>
    `HttpRequest request = HttpRequest.newBuilder().uri(URI.create(${JSON.stringify(data.url)})).method(${JSON.stringify(data.method.toUpperCase())}, HttpRequest.BodyPublishers.noBody()).build();`,
  label: "Java",
  lang: "java",
};
