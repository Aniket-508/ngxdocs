import ts from "typescript";

export interface TwoslashQuery {
  line: number;
  column: number;
  text: string;
  documentation: string;
  tags: Array<{ name: string; text: string }>;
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
  options: AnalyzeTwoslashOptions = {},
): TwoslashResult {
  const fileName = options.fileName ?? "twoslash.ts";
  const lines = source.split(/\r?\n/);
  const queryLines = new Set<number>();
  const queryPositions: Array<{ queryLine: number; targetLine: number; column: number }> = [];
  for (let index = 0; index < lines.length; index += 1) {
    const marker = lines[index].indexOf("^?");
    if (marker < 0 || index === 0) continue;
    queryLines.add(index);
    queryPositions.push({ queryLine: index, targetLine: index - 1, column: marker });
  }
  const code = lines.filter((_line, index) => !queryLines.has(index)).join("\n");
  const versions = new Map([[fileName, 0]]);
  const compilerOptions: ts.CompilerOptions = {
    strict: true,
    target: ts.ScriptTarget.ESNext,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    ...options.compilerOptions,
  };
  const host: ts.LanguageServiceHost = {
    getScriptFileNames: () => [fileName],
    getScriptVersion: (name) => String(versions.get(name) ?? 0),
    getScriptSnapshot: (name) => {
      const value = name === fileName ? source : ts.sys.readFile(name);
      return value === undefined ? undefined : ts.ScriptSnapshot.fromString(value);
    },
    getCurrentDirectory: () => ts.sys.getCurrentDirectory(),
    getCompilationSettings: () => compilerOptions,
    getDefaultLibFileName: (settings) => ts.getDefaultLibFilePath(settings),
    fileExists: ts.sys.fileExists,
    readFile: ts.sys.readFile,
    readDirectory: ts.sys.readDirectory,
  };
  const service = ts.createLanguageService(host, ts.createDocumentRegistry());
  const sourceFile = service.getProgram()?.getSourceFile(fileName);
  const queries: TwoslashQuery[] = [];
  if (sourceFile) {
    for (const position of queryPositions) {
      const offset = sourceFile.getPositionOfLineAndCharacter(position.targetLine, position.column);
      const info = service.getQuickInfoAtPosition(fileName, offset);
      if (!info) continue;
      queries.push({
        line: position.targetLine + 1,
        column: position.column + 1,
        text: ts.displayPartsToString(info.displayParts),
        documentation: ts.displayPartsToString(info.documentation),
        tags: (info.tags ?? []).map((tag) => ({
          name: tag.name,
          text: typeof tag.text === "string" ? tag.text : ts.displayPartsToString(tag.text),
        })),
      });
    }
  }
  const diagnostics = [
    ...service.getSyntacticDiagnostics(fileName),
    ...service.getSemanticDiagnostics(fileName),
    ...service.getSuggestionDiagnostics(fileName),
  ].map((diagnostic): TwoslashDiagnostic => {
    const start = diagnostic.start ?? 0;
    const position = sourceFile?.getLineAndCharacterOfPosition(start) ?? { line: 0, character: 0 };
    return {
      line: position.line + 1,
      column: position.character + 1,
      length: diagnostic.length ?? 0,
      code: diagnostic.code,
      category: categoryName(diagnostic.category),
      message: ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n"),
    };
  });
  service.dispose();
  return { code, queries, diagnostics };
}

function categoryName(category: ts.DiagnosticCategory): TwoslashDiagnostic["category"] {
  switch (category) {
    case ts.DiagnosticCategory.Warning:
      return "warning";
    case ts.DiagnosticCategory.Error:
      return "error";
    case ts.DiagnosticCategory.Suggestion:
      return "suggestion";
    default:
      return "message";
  }
}
