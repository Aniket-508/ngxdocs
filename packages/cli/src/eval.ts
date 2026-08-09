import { readFile, readdir } from "node:fs/promises";
import { relative, resolve } from "node:path";

export type EvalCategory =
  | "accuracy"
  | "completeness"
  | "clarity"
  | "consistency"
  | "examples";

export interface EvalTest {
  readonly id: string;
  readonly name: string;
  readonly category: EvalCategory;
  readonly prompt: string;
}

export interface EvalResult {
  readonly file: string;
  readonly testId: string;
  readonly testName: string;
  readonly category: EvalCategory;
  readonly passed: boolean;
  readonly score: number;
  readonly reasoning: string;
  readonly suggestions: readonly string[];
}

export interface EvalReport {
  readonly timestamp: string;
  readonly totalPages: number;
  readonly totalTests: number;
  readonly passed: number;
  readonly failed: number;
  readonly score: number;
  readonly results: readonly EvalResult[];
  readonly summary: Record<EvalCategory, number>;
}

export interface EvalResponse {
  readonly score: number;
  readonly reasoning: string;
  readonly suggestions?: readonly string[];
}

export interface EvalOptions {
  readonly root?: string;
  readonly contentDir?: string;
  readonly endpoint?: string;
  readonly apiKey?: string;
  readonly model?: string;
  readonly concurrency?: number;
  readonly tests?: readonly EvalTest[];
  readonly evaluator?: (input: {
    file: string;
    content: string;
    test: EvalTest;
  }) => Promise<EvalResponse>;
  readonly fetch?: typeof fetch;
}

export const defaultEvalTests: readonly EvalTest[] = [
  {
    category: "accuracy",
    id: "accuracy",
    name: "Technical accuracy",
    prompt: "Check claims and code samples for technical accuracy.",
  },
  {
    category: "completeness",
    id: "completeness",
    name: "Coverage",
    prompt:
      "Check whether important parameters, outcomes, and edge cases are covered.",
  },
  {
    category: "clarity",
    id: "clarity",
    name: "Readability",
    prompt: "Evaluate structure, concision, and readability.",
  },
  {
    category: "consistency",
    id: "consistency",
    name: "Consistency",
    prompt: "Check terminology and formatting consistency.",
  },
  {
    category: "examples",
    id: "examples",
    name: "Examples",
    prompt: "Evaluate whether examples are complete, practical, and runnable.",
  },
];

async function files(directory: string): Promise<string[]> {
  const output: string[] = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = resolve(directory, entry.name);
    if (entry.isDirectory()) {
      output.push(...(await files(file)));
    } else if (/\.mdx?$/i.test(entry.name)) {
      output.push(file);
    }
  }
  return output;
}

async function endpointEvaluator(
  options: EvalOptions,
  input: { file: string; content: string; test: EvalTest }
): Promise<EvalResponse> {
  if (!options.endpoint) {
    throw new Error("An AI endpoint or evaluator callback is required.");
  }
  const response = await (options.fetch ?? fetch)(options.endpoint, {
    body: JSON.stringify({
      messages: [
        {
          content:
            "You evaluate developer documentation. Return JSON with score (0-100), reasoning, and suggestions.",
          role: "system",
        },
        { content: `${input.test.prompt}\n\n${input.content}`, role: "user" },
      ],
      model: options.model ?? "gpt-4.1-mini",
      response_format: { type: "json_object" },
    }),
    headers: {
      "content-type": "application/json",
      ...(options.apiKey ? { authorization: `Bearer ${options.apiKey}` } : {}),
    },
    method: "POST",
  });
  if (!response.ok) {
    throw new Error(`Documentation evaluation failed (${response.status}).`);
  }
  const value = (await response.json()) as Record<string, unknown>;
  const candidate =
    (value["choices"] as { message?: { content?: string } }[] | undefined)?.[0]
      ?.message?.content ?? value;
  const parsed =
    typeof candidate === "string" ? JSON.parse(candidate) : candidate;
  return {
    reasoning: String((parsed as Record<string, unknown>)["reasoning"] ?? ""),
    score: Number((parsed as Record<string, unknown>)["score"] ?? 0),
    suggestions: Array.isArray(
      (parsed as Record<string, unknown>)["suggestions"]
    )
      ? ((parsed as Record<string, unknown>)["suggestions"] as string[])
      : [],
  };
}

export async function evaluateDocs(
  options: EvalOptions = {}
): Promise<EvalReport> {
  const root = resolve(options.root ?? process.cwd());
  const contentRoot = resolve(root, options.contentDir ?? "src/content");
  const pages = await files(contentRoot);
  const tests = options.tests ?? defaultEvalTests;
  const jobs = pages.flatMap((file) => tests.map((test) => ({ file, test })));
  const results: EvalResult[] = [];
  const concurrency = Math.max(1, options.concurrency ?? 3);
  let cursor = 0;
  const run = async () => {
    while (cursor < jobs.length) {
      const job = jobs[cursor++];
      const content = await readFile(job.file, "utf8");
      const response = options.evaluator
        ? await options.evaluator({ content, file: job.file, test: job.test })
        : await endpointEvaluator(options, {
            content,
            file: job.file,
            test: job.test,
          });
      const score = Math.max(0, Math.min(100, Math.round(response.score)));
      results.push({
        category: job.test.category,
        file: relative(root, job.file),
        passed: score >= 70,
        reasoning: response.reasoning,
        score,
        suggestions: response.suggestions ?? [],
        testId: job.test.id,
        testName: job.test.name,
      });
    }
  };
  await Promise.all(
    Array.from({ length: Math.min(concurrency, jobs.length) }, () => run())
  );
  results.sort((left, right) =>
    `${left.file}:${left.testId}`.localeCompare(`${right.file}:${right.testId}`)
  );
  const categories: EvalCategory[] = [
    "accuracy",
    "completeness",
    "clarity",
    "consistency",
    "examples",
  ];
  const summary = Object.fromEntries(
    categories.map((category) => {
      const matching = results.filter((result) => result.category === category);
      return [
        category,
        matching.length
          ? Math.round(
              matching.reduce((sum, result) => sum + result.score, 0) /
                matching.length
            )
          : 0,
      ];
    })
  ) as Record<EvalCategory, number>;
  const passed = results.filter((result) => result.passed).length;
  return {
    failed: results.length - passed,
    passed,
    results,
    score: results.length
      ? Math.round(
          results.reduce((sum, result) => sum + result.score, 0) /
            results.length
        )
      : 0,
    summary,
    timestamp: new Date().toISOString(),
    totalPages: pages.length,
    totalTests: results.length,
  };
}

export function formatEvalReport(
  report: EvalReport,
  format: "json" | "markdown" = "markdown"
): string {
  if (format === "json") {
    return JSON.stringify(report, null, 2);
  }
  return [
    "# ngxdocs evaluation report",
    "",
    `Score: **${report.score}%** · ${report.passed} passed · ${report.failed} failed`,
    "",
    ...report.results.flatMap((result) => [
      `## ${result.passed ? "✓" : "✗"} ${result.file} — ${result.testName}`,
      "",
      `Score: ${result.score}%`,
      "",
      result.reasoning,
      ...(result.suggestions.length
        ? ["", ...result.suggestions.map((suggestion) => `- ${suggestion}`)]
        : []),
      "",
    ]),
  ].join("\n");
}
