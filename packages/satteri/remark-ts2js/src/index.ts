import { defineSatteriTransform } from "@ngxdocs/satteri";

export interface RemarkTs2jsOptions {
  lang?: string;
}
export function remarkTs2js(_options: RemarkTs2jsOptions = {}) {
  return defineSatteriTransform("remark-ts2js", (value) =>
    value.replaceAll(
      /```ts\n([\s\S]*?)```/g,
      (_match, code: string) =>
        `\`\`\`js\n${code.replaceAll(/:\s*[A-Za-z_$][\w.$<>[\]| ]*/g, "")}\`\`\``
    )
  );
}
