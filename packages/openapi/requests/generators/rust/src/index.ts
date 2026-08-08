import { type CodeUsageGenerator } from "ngxdocs-openapi/requests/generators";
export const rust: CodeUsageGenerator = {
  label: "Rust",
  lang: "rust",
  generate: (data) =>
    `let response = reqwest::Client::new().${data.method.toLowerCase()}(${JSON.stringify(data.url)}).send().await?;`,
};
