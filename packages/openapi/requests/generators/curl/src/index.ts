import { requestHeaders } from "ngxdocs-openapi/requests/generators";
import type { CodeUsageGenerator } from "ngxdocs-openapi/requests/generators";
export const curl: CodeUsageGenerator = {
  generate(data) {
    const lines = [
      `curl -X ${data.method.toUpperCase()} ${JSON.stringify(data.url)}`,
    ];
    for (const [key, value] of Object.entries(requestHeaders(data))) {
      lines.push(`-H ${JSON.stringify(`${key}: ${value}`)}`);
    }
    if (data.body !== undefined) {
      lines.push(`-d ${JSON.stringify(JSON.stringify(data.body))}`);
    }
    return lines.join(" \\\n  ");
  },
  label: "cURL",
  lang: "bash",
};
