import { requestHeaders, type CodeUsageGenerator } from "ngxdocs-openapi/requests/generators";
export const python: CodeUsageGenerator = {
  label: "Python",
  lang: "python",
  generate(data) {
    return `import requests\n\nresponse = requests.request(${JSON.stringify(data.method.toUpperCase())}, ${JSON.stringify(data.url)}, headers=${JSON.stringify(requestHeaders(data))}${data.body === undefined ? "" : `, json=${JSON.stringify(data.body)}`})\nprint(response.text)`;
  },
};
export function generatePythonObject(value: unknown): string {
  return JSON.stringify(value)
    .replace(/true/g, "True")
    .replace(/false/g, "False")
    .replace(/null/g, "None");
}
