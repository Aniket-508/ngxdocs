import type { Type } from "@angular/core";
import type { MdxRuntimeDocument } from "ngxdocs-mdx";

export interface FileInfo {
  path: string;
  fullPath: string;
}

export interface DocData {
  body: MdxRuntimeDocument | Type<unknown> | unknown;
  toc?: readonly unknown[];
  structuredData?: unknown;
  _exports?: Record<string, unknown>;
  lastModified?: number;
}

export interface DocMethods {
  info: FileInfo;
  getText?(type?: "raw" | "processed"): Promise<string>;
}

export interface MetaMethods {
  info: FileInfo;
}

export interface InternalTypeConfig {
  DocData: DocData;
}
