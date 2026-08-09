import { requestHeaders } from "ngxdocs-openapi/requests/generators";
import type { CodeUsageGenerator } from "ngxdocs-openapi/requests/generators";
export const javascript: CodeUsageGenerator = {
  generate(data) {
    return `const response = await fetch(${JSON.stringify(data.url)}, ${JSON.stringify({ headers: requestHeaders(data), method: data.method.toUpperCase(), ...(data.body === undefined ? {} : { body: JSON.stringify(data.body) }) }, null, 2)});`;
  },
  label: "JavaScript",
  lang: "js",
};
