function round(num: number) {
  return num
    .toFixed(7)
    .replace(/(\.[0-9]+?)0+$/, "$1")
    .replace(/\.0$/, "");
}

function scaled(value: string) {
  return `calc(${value} * var(--tw-prose-size))`;
}

function scaledPx(value: number) {
  return scaled(`${round(value)}px`);
}

function rem(px: number) {
  return `${round(px / 16)}rem`;
}

function scaledRem(px: number) {
  return scaled(rem(px));
}

function em(px: number, base: number) {
  return `${round(px / base)}em`;
}

const colors = {
  "--tw-prose-body":
    "color-mix(in oklab, var(--color-fd-foreground) 90%, transparent)",
  "--tw-prose-bold": `var(--color-fd-foreground)`,
  "--tw-prose-bullets": `var(--color-fd-muted-foreground)`,
  "--tw-prose-captions": `var(--color-fd-foreground)`,
  "--tw-prose-code": `var(--color-fd-foreground)`,
  "--tw-prose-counters": `var(--color-fd-muted-foreground)`,
  "--tw-prose-headings": "var(--color-fd-foreground)",
  "--tw-prose-hr": `var(--color-fd-border)`,
  "--tw-prose-kbd": `var(--color-fd-foreground)`,
  "--tw-prose-kbd-shadows": `color-mix(in oklab, var(--color-fd-primary) 50%, transparent)`,
  "--tw-prose-lead": `var(--color-fd-foreground)`,
  "--tw-prose-links": `var(--color-fd-foreground)`,
  "--tw-prose-quote-borders": `var(--color-fd-border)`,
  "--tw-prose-quotes": `var(--color-fd-foreground)`,
  "--tw-prose-td-borders": `var(--color-fd-border)`,
  "--tw-prose-th-borders": `var(--color-fd-border)`,
};

export const roundedTable = {
  table: {
    background: "var(--color-fd-card)",
    border: "1px solid var(--color-fd-border)",
    borderCollapse: "separate",
    borderRadius: "var(--radius-lg)",
    borderSpacing: "0",
    overflow: "hidden",
  },
  td: {
    "border-inline-start": "1px solid var(--color-fd-border)",
    padding: scaled("var(--spacing) * 2.5"),
    textAlign: "start",
  },
  "td:first-child": {
    "border-inline-start": "none",
  },
  "tfoot th, tfoot td": {
    borderTopColor: "var(--tw-prose-th-borders)",
    borderTopWidth: "1px",
  },
  th: {
    background: "var(--color-fd-muted)",
    "border-inline-start": "1px solid var(--color-fd-border)",
    padding: scaled("var(--spacing) * 2.5"),
    textAlign: "start",
  },
  "th:first-child": {
    "border-inline-start": "none",
  },
  "th:not(tr:last-child *), td:not(tr:last-child *)": {
    "border-bottom": "1px solid var(--color-fd-border)",
  },
  "thead th, thead td": {
    borderBottomColor: "var(--tw-prose-th-borders)",
    borderBottomWidth: "1px",
  },
};

export const normalTable = {
  "tbody td": {
    verticalAlign: "baseline",
  },
  "tbody td, tfoot td": {
    paddingBottom: em(8, 14),
    paddingInlineEnd: em(8, 14),
    paddingInlineStart: em(8, 14),
    paddingTop: em(8, 14),
  },
  "tbody td:first-child, tfoot td:first-child": {
    paddingInlineStart: "0",
  },
  "tbody td:last-child, tfoot td:last-child": {
    paddingInlineEnd: "0",
  },
  "tbody tr": {
    borderBottomColor: "var(--tw-prose-td-borders)",
    borderBottomWidth: "1px",
  },
  "tbody tr:last-child": {
    borderBottomWidth: "0",
  },
  tfoot: {
    borderTopColor: "var(--tw-prose-th-borders)",
    borderTopWidth: "1px",
  },
  "tfoot td": {
    verticalAlign: "top",
  },
  "th, td": {
    textAlign: "start",
  },
  thead: {
    borderBottomColor: "var(--tw-prose-th-borders)",
    borderBottomWidth: "1px",
  },
  "thead th": {
    paddingBottom: em(8, 14),
    paddingInlineEnd: em(8, 14),
    paddingInlineStart: em(8, 14),
    verticalAlign: "bottom",
  },
  "thead th:first-child": {
    paddingInlineStart: "0",
  },
  "thead th:last-child": {
    paddingInlineEnd: "0",
  },
};

export interface Config {
  css?: Record<string, string | Record<string, string>>[];
}

export const DEFAULT: Config = {
  css: [
    {
      "--tw-prose-size": "1",
      "> ol > li > p:first-child": {
        marginTop: em(20, 16),
      },
      "> ol > li > p:last-child": {
        marginBottom: em(20, 16),
      },
      "> ul > li > p:first-child": {
        marginTop: em(20, 16),
      },
      "> ul > li > p:last-child": {
        marginBottom: em(20, 16),
      },
      "> ul > li p": {
        marginBottom: em(12, 16),
        marginTop: em(12, 16),
      },
      '[class~="lead"]': {
        color: "var(--tw-prose-lead)",
        fontSize: em(20, 16),
        lineHeight: round(32 / 20),
        marginBottom: em(24, 20),
        marginTop: em(24, 20),
      },
      "a code": {
        color: "inherit",
      },
      "a strong": {
        color: "inherit",
      },
      "a:not([data-card])": {
        color: "var(--tw-prose-links)",
        fontWeight: "500",
        textDecoration: "underline",
        textDecorationColor: "var(--color-fd-primary)",
        textDecorationThickness: "1.5px",
        textUnderlineOffset: "3.5px",
        transition: "opacity .2s",
      },
      "a:not([data-card]):hover": {
        opacity: "80%",
      },
      blockquote: {
        borderInlineStartColor: "var(--tw-prose-quote-borders)",
        borderInlineStartWidth: "0.25rem",
        color: "var(--tw-prose-quotes)",
        fontStyle: "italic",
        fontWeight: "500",
        marginBottom: em(32, 20),
        marginTop: em(32, 20),
        paddingInlineStart: em(20, 20),
        quotes: '"\\201C""\\201D""\\2018""\\2019"',
      },
      "blockquote code": {
        color: "inherit",
      },
      "blockquote p:first-of-type::before": {
        content: "open-quote",
      },
      "blockquote p:last-of-type::after": {
        content: "close-quote",
      },
      "blockquote strong": {
        color: "inherit",
      },
      code: {
        background: `var(--color-fd-muted)`,
        border: "solid 1px",
        borderColor: `var(--color-fd-border)`,
        borderRadius: "5px",
        color: "var(--tw-prose-code)",
        fontSize: scaledPx(13),
        fontWeight: "400",
        padding: scaledPx(3),
      },
      color: "var(--tw-prose-body)",
      dd: {
        marginTop: em(8, 16),
        paddingInlineStart: em(26, 16),
      },
      dl: {
        marginBottom: em(20, 16),
        marginTop: em(20, 16),
      },
      dt: {
        color: "var(--tw-prose-headings)",
        fontWeight: "600",
        marginTop: em(20, 16),
      },
      figcaption: {
        color: "var(--tw-prose-captions)",
        fontSize: em(14, 16),
        lineHeight: round(20 / 14),
        marginTop: em(12, 14),
      },
      figure: {
        marginBottom: em(32, 16),
        marginTop: em(32, 16),
      },
      "figure > *": {
        marginBottom: "0",
        marginTop: "0",
      },
      fontSize: scaledRem(16),
      h1: {
        color: "var(--tw-prose-headings)",
        fontSize: scaled("var(--text-3xl)"),
        fontWeight: "800",
        lineHeight: round(40 / 36),
        marginBottom: em(32, 36),
        marginTop: "0",
      },
      "h1 code": {
        color: "inherit",
        fontSize: scaled("var(--text-2xl)"),
      },
      "h1 strong": {
        color: "inherit",
        fontWeight: "900",
      },
      h2: {
        color: "var(--tw-prose-headings)",
        fontSize: em(24, 16),
        fontWeight: "600",
        lineHeight: round(32 / 24),
        marginBottom: em(24, 24),
        marginTop: em(48, 24),
      },
      "h2 + *": {
        marginTop: "0",
      },
      "h2 code": {
        color: "inherit",
        fontSize: em(21, 24),
      },
      "h2 strong": {
        color: "inherit",
        fontWeight: "800",
      },
      h3: {
        color: "var(--tw-prose-headings)",
        fontSize: em(20, 16),
        fontWeight: "600",
        lineHeight: round(32 / 20),
        marginBottom: em(12, 20),
        marginTop: em(32, 20),
      },
      "h3 + *": {
        marginTop: "0",
      },
      "h3 code": {
        color: "inherit",
        fontSize: em(18, 20),
      },
      "h3 strong": {
        color: "inherit",
        fontWeight: "700",
      },
      h4: {
        color: "var(--tw-prose-headings)",
        fontWeight: "600",
        lineHeight: round(24 / 16),
        marginBottom: em(8, 16),
        marginTop: em(24, 16),
      },
      "h4 + *": {
        marginTop: "0",
      },
      "h4 code": {
        color: "inherit",
      },
      "h4 strong": {
        color: "inherit",
        fontWeight: "700",
      },
      hr: {
        borderColor: "var(--tw-prose-hr)",
        borderTopWidth: "1px",
        marginBottom: em(48, 16),
        marginTop: em(48, 16),
      },
      "hr + *": {
        marginTop: "0",
      },
      img: {
        marginBottom: em(32, 16),
        marginTop: em(32, 16),
      },
      kbd: {
        borderRadius: rem(5),
        boxShadow:
          "0 0 0 1px var(--tw-prose-kbd-shadows),0 3px 0 var(--tw-prose-kbd-shadows)",
        color: "var(--tw-prose-kbd)",
        fontFamily: "inherit",
        fontSize: em(14, 16),
        fontWeight: "500",
        paddingBottom: em(3, 16),
        paddingInlineEnd: em(6, 16),
        paddingInlineStart: em(6, 16),
        paddingTop: em(3, 16),
      },
      li: {
        marginBottom: em(8, 16),
        marginTop: em(8, 16),
      },
      lineHeight: scaledRem(28),
      maxWidth: "none",
      ol: {
        listStyleType: "decimal",
        marginBottom: em(20, 16),
        marginTop: em(20, 16),
        paddingInlineStart: em(26, 16),
      },
      "ol > li": {
        paddingInlineStart: em(6, 16),
      },
      "ol > li::marker": {
        color: "var(--tw-prose-counters)",
        fontWeight: "400",
      },
      'ol[type="1"]': {
        listStyleType: "decimal",
      },
      'ol[type="A" s]': {
        listStyleType: "upper-alpha",
      },
      'ol[type="A"]': {
        listStyleType: "upper-alpha",
      },
      'ol[type="I" s]': {
        listStyleType: "upper-roman",
      },
      'ol[type="I"]': {
        listStyleType: "upper-roman",
      },
      'ol[type="a" s]': {
        listStyleType: "lower-alpha",
      },
      'ol[type="a"]': {
        listStyleType: "lower-alpha",
      },
      'ol[type="i" s]': {
        listStyleType: "lower-roman",
      },
      'ol[type="i"]': {
        listStyleType: "lower-roman",
      },
      p: {
        marginBottom: em(20, 16),
        marginTop: em(20, 16),
      },
      picture: {
        display: "block",
        marginBottom: em(32, 16),
        marginTop: em(32, 16),
      },
      "picture > img": {
        marginBottom: "0",
        marginTop: "0",
      },
      strong: {
        color: "var(--tw-prose-bold)",
        fontWeight: "500",
      },
      table: {
        fontSize: em(14, 16),
        lineHeight: round(24 / 14),
        marginBottom: em(32, 16),
        marginTop: em(32, 16),
        tableLayout: "auto",
        width: "100%",
      },
      "thead th": {
        color: "var(--tw-prose-headings)",
        fontWeight: "600",
      },
      "thead th code": {
        color: "inherit",
      },
      "thead th strong": {
        color: "inherit",
      },
      ul: {
        listStyleType: "disc",
        marginBottom: em(20, 16),
        marginTop: em(20, 16),
        paddingInlineStart: scaledRem(16),
      },
      "ul > li": {
        paddingInlineStart: "0",
      },
      "ul > li::marker": {
        color: "var(--tw-prose-bullets)",
      },
      "ul ul, ul ol, ol ul, ol ol": {
        marginBottom: em(12, 16),
        marginTop: em(12, 16),
      },
      video: {
        marginBottom: em(32, 16),
        marginTop: em(32, 16),
      },
    },
    colors,
    {
      "> :first-child": {
        marginTop: "0",
      },
      "> :last-child": {
        marginBottom: "0",
      },
    },
  ],
};

export const SMALL: Config = {
  css: [
    {
      "--tw-prose-size": "0.875",
      "dt, strong, blockquote, h1, h2, h3, h4, kbd, thead th, a:not([data-card])":
        {
          fontWeight: "450",
        },
    },
  ],
};
