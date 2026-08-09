import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

import { ChangeDetectionStrategy, Component, input } from "@angular/core";

export * from "./compat";

export type PythonMemberKind =
  | "module"
  | "class"
  | "function"
  | "method"
  | "property"
  | "data";

export interface PythonParameter {
  name: string;
  kind?: string;
  annotation?: string;
  default?: string;
}

export interface PythonMember {
  name: string;
  qualifiedName: string;
  kind: PythonMemberKind;
  signature?: string;
  docstring?: string;
  annotation?: string;
  parameters?: readonly PythonParameter[];
  returns?: string;
  bases?: readonly string[];
  members?: readonly PythonMember[];
}

export interface PythonModule extends PythonMember {
  kind: "module";
  file?: string;
  version?: string;
}

export interface PythonDocFile {
  path: string;
  content: string;
}

export interface IntrospectPythonOptions {
  module: string;
  pythonExecutable?: string;
  cwd?: string;
  env?: Record<string, string | undefined>;
  timeoutMs?: number;
}

export async function introspectPythonModule(
  options: IntrospectPythonOptions
): Promise<PythonModule> {
  const result = await runPython(
    options.pythonExecutable ?? "python3",
    ["-c", PYTHON_INTROSPECTOR, options.module],
    options
  );
  const parsed = JSON.parse(result.stdout) as
    | PythonModule
    | { error: string; traceback?: string };
  if ("error" in parsed) {
    throw new Error(
      `${parsed.error}${parsed.traceback ? `\n${parsed.traceback}` : ""}`
    );
  }
  return parsed;
}

export function pythonModuleToMarkdown(module: PythonModule): string {
  const lines = [`# ${module.name}`, ""];
  if (module.docstring) {
    lines.push(module.docstring, "");
  }
  if (module.version) {
    lines.push(`**Version:** \`${module.version}\``, "");
  }
  for (const member of module.members ?? []) {
    renderMember(member, lines, 2);
  }
  return `${lines.join("\n").trim()}\n`;
}

export function pythonModuleToFiles(
  module: PythonModule,
  options: { splitClasses?: boolean; baseDir?: string } = {}
): PythonDocFile[] {
  const baseDir = options.baseDir ?? "python";
  if (!options.splitClasses) {
    return [
      {
        content: pythonModuleToMarkdown(module),
        path: `${baseDir}/${module.name.replaceAll(".", "/")}.md`,
      },
    ];
  }
  const overview: PythonModule = {
    ...module,
    members: (module.members ?? []).filter((member) => member.kind !== "class"),
  };
  const files: PythonDocFile[] = [
    {
      content: pythonModuleToMarkdown(overview),
      path: `${baseDir}/${module.name.replaceAll(".", "/")}/index.md`,
    },
  ];
  for (const member of module.members ?? []) {
    if (member.kind !== "class") {
      continue;
    }
    files.push({
      content: memberToMarkdown(member),
      path: `${baseDir}/${module.name.replaceAll(".", "/")}/${slugify(member.name)}.md`,
    });
  }
  return files;
}

export async function writePythonDocs(
  module: PythonModule,
  outputDir: string,
  options: { splitClasses?: boolean; baseDir?: string } = {}
): Promise<string[]> {
  const paths: string[] = [];
  for (const file of pythonModuleToFiles(module, options)) {
    const destination = join(outputDir, file.path);
    await mkdir(dirname(destination), { recursive: true });
    await writeFile(destination, file.content);
    paths.push(destination);
  }
  return paths;
}

export function pythonReferenceToStructuredData(module: PythonModule): string {
  const parts: string[] = [module.qualifiedName, module.docstring ?? ""];
  const visit = (member: PythonMember): void => {
    parts.push(
      member.qualifiedName,
      member.signature ?? "",
      member.docstring ?? "",
      member.annotation ?? ""
    );
    for (const child of member.members ?? []) {
      visit(child);
    }
  };
  for (const member of module.members ?? []) {
    visit(member);
  }
  return parts.filter(Boolean).join(" ").replaceAll(/\s+/g, " ").trim();
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: "ngxdocs-python-reference",
  template: `
    <article>
      <h2>{{ module().name }}</h2>
      @if (module().docstring) {
        <p>{{ module().docstring }}</p>
      }
      @for (member of module().members ?? []; track member.qualifiedName) {
        <section [attr.data-kind]="member.kind">
          <h3>{{ member.name }}</h3>
          @if (member.signature) {
            <pre><code>{{ member.signature }}</code></pre>
          }
          @if (member.docstring) {
            <p>{{ member.docstring }}</p>
          }
        </section>
      }
    </article>
  `,
})
export class PythonReference {
  readonly module = input.required<PythonModule>();
}

function memberToMarkdown(member: PythonMember): string {
  const lines = [`# ${member.name}`, ""];
  renderMember(member, lines, 2, false);
  return `${lines.join("\n").trim()}\n`;
}

function renderMember(
  member: PythonMember,
  lines: string[],
  level: number,
  heading = true
): void {
  if (heading) {
    lines.push(`${"#".repeat(level)} ${member.name}`, "");
  }
  if (member.signature) {
    lines.push("```python", member.signature, "```", "");
  }
  if (member.bases?.length) {
    lines.push(
      `**Bases:** ${member.bases.map((base) => `\`${base}\``).join(", ")}`,
      ""
    );
  }
  if (member.docstring) {
    lines.push(member.docstring, "");
  }
  if (member.parameters?.length) {
    lines.push(
      "| Parameter | Type | Default |",
      "| --- | --- | --- |",
      ...member.parameters.map(
        (parameter) =>
          `| \`${parameter.name}\` | ${parameter.annotation ?? "—"} | ${parameter.default ?? "—"} |`
      ),
      ""
    );
  }
  if (member.returns) {
    lines.push(`**Returns:** \`${member.returns}\``, "");
  }
  for (const child of member.members ?? []) {
    renderMember(child, lines, Math.min(level + 1, 6));
  }
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, "-")
    .replaceAll(/^-|-$/g, "");
}

function runPython(
  executable: string,
  args: readonly string[],
  options: IntrospectPythonOptions
): Promise<{ stdout: string; stderr: string }> {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(executable, args, {
      cwd: options.cwd,
      env: { ...process.env, ...options.env },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    child.stdout.setEncoding("utf8").on("data", (chunk: string) => {
      stdout += chunk;
    });
    child.stderr.setEncoding("utf8").on("data", (chunk: string) => {
      stderr += chunk;
    });
    const timer = setTimeout(() => {
      child.kill("SIGTERM");
      reject(
        new Error(
          `Python introspection timed out after ${options.timeoutMs ?? 15_000}ms`
        )
      );
    }, options.timeoutMs ?? 15_000);
    child.once("error", (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.once("exit", (code) => {
      clearTimeout(timer);
      if (code === 0) {
        resolvePromise({ stderr, stdout });
      } else {
        reject(new Error(`Python exited with code ${code}: ${stderr}`));
      }
    });
  });
}

const PYTHON_INTROSPECTOR = String.raw`
import importlib, inspect, json, sys, traceback

def annotation(value):
    if value is inspect.Signature.empty:
        return None
    return getattr(value, "__name__", str(value))

def document(value, name, qualified, kind=None):
    if kind is None:
        kind = "class" if inspect.isclass(value) else "function" if inspect.isfunction(value) or inspect.isbuiltin(value) else "data"
    item = {"name": name, "qualifiedName": qualified, "kind": kind, "docstring": inspect.getdoc(value)}
    try:
        signature = inspect.signature(value)
        item["signature"] = f"{name}{signature}"
        item["parameters"] = [{"name": parameter.name, "kind": str(parameter.kind), "annotation": annotation(parameter.annotation), "default": None if parameter.default is inspect.Signature.empty else repr(parameter.default)} for parameter in signature.parameters.values()]
        item["returns"] = annotation(signature.return_annotation)
    except (TypeError, ValueError):
        pass
    if inspect.isclass(value):
        item["bases"] = [base.__qualname__ for base in value.__bases__ if base is not object]
        item["members"] = []
        for child_name, child in inspect.getmembers(value):
            if child_name.startswith("_") or getattr(child, "__module__", None) != getattr(value, "__module__", None):
                continue
            child_kind = "method" if inspect.isroutine(child) else "property" if isinstance(child, property) else None
            if child_kind:
                item["members"].append(document(child, child_name, f"{qualified}.{child_name}", child_kind))
    return item

try:
    module = importlib.import_module(sys.argv[1])
    result = {"name": module.__name__, "qualifiedName": module.__name__, "kind": "module", "file": getattr(module, "__file__", None), "version": getattr(module, "__version__", None), "docstring": inspect.getdoc(module), "members": []}
    for name, value in inspect.getmembers(module):
        if name.startswith("_") or getattr(value, "__module__", None) != module.__name__:
            continue
        if inspect.isclass(value) or inspect.isfunction(value) or inspect.isbuiltin(value):
            result["members"].append(document(value, name, f"{module.__name__}.{name}"))
    print(json.dumps(result))
except Exception as error:
    print(json.dumps({"error": str(error), "traceback": traceback.format_exc()}))
`;
