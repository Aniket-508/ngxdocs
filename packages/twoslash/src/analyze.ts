import ts from "typescript";

export interface TwoslashQuery {
  line: number;
  column: number;
  text: string;
  documentation: string;
  tags: { name: string; text: string }[];
}

export interface TwoslashDiagnostic {
  line: number;
  column: number;
  length: number;
  code: number;
  category: "warning" | "error" | "suggestion" | "message";
  message: string;
}

export interface TwoslashResult {
  code: string;
  queries: TwoslashQuery[];
  diagnostics: TwoslashDiagnostic[];
}

export interface AnalyzeTwoslashOptions {
  fileName?: string;
  compilerOptions?: ts.CompilerOptions;
}

export function analyzeTwoslash(
  source: string,
  options: AnalyzeTwoslashOptions = {}
): TwoslashResult {
  const fileName = options.fileName ?? "twoslash.ts";
  const lines = source.split(/\r?\n/);
  const queryLines = new Set<number>();
  const queryPositions: {
    queryLine: number;
    targetLine: number;
    column: number;
  }[] = [];
  for (let index = 0; index < lines.length; index += 1) {
    const marker = lines[index].indexOf("^?");
    if (marker === -1 || index === 0) {
      continue;
    }
    queryLines.add(index);
    queryPositions.push({
      column: marker,
      queryLine: index,
      targetLine: index - 1,
    });
  }
  const code = lines
    .filter((_line, index) => !queryLines.has(index))
    .join("\n");
  const versions = new Map([[fileName, 0]]);
  const compilerOptions: ts.CompilerOptions = {
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    strict: true,
    target: ts.ScriptTarget.ESNext,
    ...options.compilerOptions,
  };
  const host: ts.LanguageServiceHost = {
    fileExists: ts.sys.fileExists,
    getCompilationSettings: () => compilerOptions,
    getCurrentDirectory: () => ts.sys.getCurrentDirectory(),
    getDefaultLibFileName: (settings) => ts.getDefaultLibFilePath(settings),
    getScriptFileNames: () => [fileName],
    getScriptSnapshot: (name) => {
      const value = name === fileName ? source : ts.sys.readFile(name);
      return value === undefined
        ? undefined
        : ts.ScriptSnapshot.fromString(value);
    },
    getScriptVersion: (name) => String(versions.get(name) ?? 0),
    readDirectory: ts.sys.readDirectory,
    readFile: ts.sys.readFile,
  };
  const service = ts.createLanguageService(host, ts.createDocumentRegistry());
  const sourceFile = service.getProgram()?.getSourceFile(fileName);
  const queries: TwoslashQuery[] = [];
  if (sourceFile) {
    for (const position of queryPositions) {
      const offset = sourceFile.getPositionOfLineAndCharacter(
        position.targetLine,
        position.column
      );
      const info = service.getQuickInfoAtPosition(fileName, offset);
      if (!info) {
        continue;
      }
      queries.push({
        column: position.column + 1,
        documentation: ts.displayPartsToString(info.documentation),
        line: position.targetLine + 1,
        tags: (info.tags ?? []).map((tag) => ({
          name: tag.name,
          text:
            typeof tag.text === "string"
              ? tag.text
              : ts.displayPartsToString(tag.text),
        })),
        text: ts.displayPartsToString(info.displayParts),
      });
    }
  }
  const diagnostics = [
    ...service.getSyntacticDiagnostics(fileName),
    ...service.getSemanticDiagnostics(fileName),
    ...service.getSuggestionDiagnostics(fileName),
  ].map((diagnostic): TwoslashDiagnostic => {
    const start = diagnostic.start ?? 0;
    const position = sourceFile?.getLineAndCharacterOfPosition(start) ?? {
      character: 0,
      line: 0,
    };
    return {
      category: categoryName(diagnostic.category),
      code: diagnostic.code,
      column: position.character + 1,
      length: diagnostic.length ?? 0,
      line: position.line + 1,
      message: ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n"),
    };
  });
  service.dispose();
  return { code, diagnostics, queries };
}

function categoryName(
  category: ts.DiagnosticCategory
): TwoslashDiagnostic["category"] {
  switch (category) {
    case ts.DiagnosticCategory.Warning: {
      return "warning";
    }
    case ts.DiagnosticCategory.Error: {
      return "error";
    }
    case ts.DiagnosticCategory.Suggestion: {
      return "suggestion";
    }
    default: {
      return "message";
    }
  }
}
