import type { MarkedExtension, Tokens } from "marked";

const STEPS_PATTERN = /^<Steps\b[^>]*>([\s\S]*?)<\/Steps>\s*(?:\n|$)/;
const STEP_PATTERN = /<Step\b([^>]*)>([\s\S]*?)<\/Step>/g;
const TITLE_PATTERN = /\btitle="([^"]+)"/;

interface StepsToken extends Tokens.Generic {
  type: "ngxdocsSteps";
  raw: string;
  items: { title: string; tokens: Tokens.Generic[] }[];
}

export const stepsExtension: MarkedExtension = {
  extensions: [
    {
      level: "block",
      name: "ngxdocsSteps",
      renderer(token) {
        const value = token as StepsToken;
        const items = value.items
          .map(
            (item) =>
              `<section class="doc-step"><h3>${item.title}</h3>${this.parser.parse(item.tokens)}</section>`
          )
          .join("");
        return `<div class="doc-steps">${items}</div>`;
      },
      start: (source) => {
        const index = source.indexOf("<Steps");
        return index === -1 ? undefined : index;
      },
      tokenizer(source) {
        const match = STEPS_PATTERN.exec(source);
        if (!match) {
          return undefined;
        }
        const items: StepsToken["items"] = [];
        STEP_PATTERN.lastIndex = 0;
        let item: RegExpExecArray | null;
        while ((item = STEP_PATTERN.exec(match[1])) !== null) {
          const title =
            TITLE_PATTERN.exec(item[1])?.[1] ?? `Step ${items.length + 1}`;
          items.push({
            title,
            tokens: this.lexer.blockTokens(item[2].trim(), []),
          });
        }
        if (items.length === 0) {
          return undefined;
        }
        return {
          items,
          raw: match[0],
          type: "ngxdocsSteps",
        } satisfies StepsToken;
      },
    },
  ],
};
