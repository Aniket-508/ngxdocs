import { requestHeaders } from "ngxdocs-openapi/requests/generators";
import type { CodeUsageGenerator } from "ngxdocs-openapi/requests/generators";
export const python: CodeUsageGenerator = {
  generate(data) {
    return `import requests\n\nresponse = requests.request(${JSON.stringify(data.method.toUpperCase())}, ${JSON.stringify(data.url)}, headers=${JSON.stringify(requestHeaders(data))}${data.body === undefined ? "" : `, json=${JSON.stringify(data.body)}`})\nprint(response.text)`;
  },
  label: "Python",
  lang: "python",
};
export function generatePythonObject(value: unknown): string {
  return JSON.stringify(value)
    .replaceAll(/true/g, "True")
    .replaceAll(/false/g, "False")
    .replaceAll(/null/g, "None");
}
