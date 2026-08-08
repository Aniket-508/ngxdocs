import { requestHeaders, type CodeUsageGenerator } from "ngxdocs-openapi/requests/generators";
export const javascript: CodeUsageGenerator = {
  label: "JavaScript",
  lang: "js",
  generate(data) {
    return `const response = await fetch(${JSON.stringify(data.url)}, ${JSON.stringify({ method: data.method.toUpperCase(), headers: requestHeaders(data), ...(data.body === undefined ? {} : { body: JSON.stringify(data.body) }) }, null, 2)});`;
  },
};
