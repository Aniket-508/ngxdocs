export * from "./lib/base.js";
export * from "./lib/type-table.js";
export type { MarkdownRenderer } from "./markdown.js";
export * from "./lib/remark-auto-type-table.js";
export * from "./cache/fs-cache.js";
export * from "./cache/index.js";

// Backwards-compatible cache classes retained as additional Angular APIs.
export { FileSystemDocCache, MemoryDocCache } from "./compat-cache.js";
