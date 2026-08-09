import { parseMacroId } from "ngxdocs-mdx/macro";

export default function loader(source: string): string {
  return source.replaceAll(/ngxdocs-mdx\/macro\?[^"']+/g, (id) =>
    JSON.stringify(parseMacroId(id))
  );
}
