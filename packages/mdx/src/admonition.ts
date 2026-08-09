import type { MarkedExtension, Tokens } from "marked";

export type AdmonitionKind = "tip" | "info" | "note" | "warning" | "caution";

const KIND_PATTERN =
  /^:::(tip|info|note|warning|caution)\s*\n([\s\S]*?)\n:::(?:\n|$)/;

interface AdmonitionToken extends Tokens.Generic {
  type: "admonition";
  raw: string;
  kind: AdmonitionKind;
  tokens: Tokens.Generic[];
}

export const admonitionExtension: MarkedExtension = {
  extensions: [
    {
      level: "block",
      name: "admonition",
      renderer(token) {
        const t = token as AdmonitionToken;
        const inner = this.parser.parse(t.tokens);
        return `<aside class="admonition admonition-${t.kind}">${inner}</aside>`;
      },
      start(src) {
        const i = src.indexOf("\n:::");
        return i === -1 ? (src.startsWith(":::") ? 0 : undefined) : i + 1;
      },
      tokenizer(src) {
        const match = KIND_PATTERN.exec(src);
        if (!match) {
          return undefined;
        }
        const [raw, kind, body] = match;
        return {
          kind: kind as AdmonitionKind,
          raw,
          tokens: this.lexer.blockTokens(body.trim(), []),
          type: "admonition",
        } satisfies AdmonitionToken;
      },
    },
  ],
};
