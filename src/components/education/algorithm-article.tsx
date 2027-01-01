import type { ReactNode } from "react";
import Link from "next/link";
import { type CatalogEntry, getEntry, isAlgorithmId } from "@/algorithms/catalog";
import { CopyButton } from "@/components/ui/copy-button";
import { Pseudocode } from "@/components/visualization/pseudocode";
import type { AlgorithmContent } from "@/content/types";

interface AlgorithmArticleProps {
  entry: CatalogEntry;
  content: AlgorithmContent;
  pseudocode: readonly string[];
  code: { readonly java: string; readonly python: string };
}

export function AlgorithmArticle({ entry, content, pseudocode, code }: AlgorithmArticleProps) {
  return (
    <article className="grid grid-cols-1 gap-10 py-12 lg:grid-cols-[minmax(0,1fr)_23rem]">
      <div className="max-w-[70ch] space-y-9">
        <Topic title="The problem">
          <p>{content.problem}</p>
        </Topic>
        <Topic title="Intuition">
          <p>{content.intuition}</p>
        </Topic>
        <Topic title="Input requirements">
          <p>{content.input}</p>
          <BulletList items={entry.preconditions} />
        </Topic>
        <Topic title="Core strategy">
          <p>{content.strategy}</p>
        </Topic>
        <Topic title="Example, step by step">
          <ol className="list-decimal space-y-2 pl-5 marker:font-semibold marker:text-primary">
            {content.example.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </Topic>
        {content.operations && (
          <Topic title="Cost of each operation">
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full bg-surface text-left text-sm">
                <thead className="bg-raised text-fg">
                  <tr>
                    {["Operation", "Average", "Worst case"].map((heading) => (
                      <th key={heading} scope="col" className="px-3 py-2 font-semibold">
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {content.operations.map(([name, average, worst]) => (
                    <tr key={name} className="border-t">
                      <th scope="row" className="px-3 py-2 font-medium text-fg">
                        {name}
                      </th>
                      <td className="px-3 py-2 font-mono">{average}</td>
                      <td className="px-3 py-2 font-mono">{worst}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Topic>
        )}
        <Topic title={`Time complexity: ${entry.time}`}>
          <p>{content.time}</p>
        </Topic>
        <Topic title={`Space complexity: ${entry.space}`}>
          <p>{content.space}</p>
        </Topic>
        <Topic title="Why it is correct">
          <dl className="space-y-3">
            {content.correctness.map(([title, text]) => (
              <div key={title}>
                <dt className="font-medium text-fg">{title}</dt>
                <dd>{text}</dd>
              </div>
            ))}
          </dl>
        </Topic>
        <Topic title="Reference code">
          <p>
            Written for reading and reuse. The visualization above runs AlgoScope&apos;s own
            TypeScript implementation, not this code.
          </p>
          <CodeBlock language="Java" code={code.java} />
          <CodeBlock language="Python" code={code.python} />
        </Topic>
      </div>

      <div className="space-y-8">
        <section aria-label="Pseudocode" className="overflow-hidden rounded-xl border bg-surface">
          <div className="flex h-10 items-center justify-between pr-1 pl-4">
            <h2 className="text-sm font-semibold">Pseudocode</h2>
            <CopyButton label="pseudocode" text={pseudocode.join("\n")} />
          </div>
          <Pseudocode code={pseudocode} />
        </section>
        {entry.cases && (
          <Topic title="Cases">
            <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1">
              {Object.entries({
                Best: entry.cases.best,
                Average: entry.cases.average,
                Worst: entry.cases.worst,
                ...(entry.stable !== undefined && { Stable: entry.stable ? "Yes" : "No" }),
                ...(entry.inPlace !== undefined && { "In place": entry.inPlace ? "Yes" : "No" }),
              }).map(([name, value]) => (
                <div key={name} className="contents">
                  <dt>{name}</dt>
                  <dd className="font-mono text-fg">{value}</dd>
                </div>
              ))}
            </dl>
          </Topic>
        )}
        <Topic title="Common mistakes">
          <BulletList items={content.mistakes} />
        </Topic>
        <Topic title="Edge cases">
          <BulletList items={content.edgeCases} />
        </Topic>
        <Topic title="Applications">
          <BulletList items={content.applications} />
        </Topic>
        <Topic title="Related">
          <ul className="space-y-1.5">
            {entry.related.filter(isAlgorithmId).map((id) => {
              const other = getEntry(id);
              return (
                <li key={id}>
                  <Link
                    href={other.href}
                    className="rounded font-medium text-secondary hover:underline"
                  >
                    {other.name}
                  </Link>
                </li>
              );
            })}
          </ul>
        </Topic>
      </div>
    </article>
  );
}

function Topic({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-2 text-lg font-semibold">{title}</h2>
      <div className="space-y-3 leading-relaxed text-muted">{children}</div>
    </section>
  );
}

function BulletList({ items }: { items: readonly string[] }) {
  return (
    <ul className="list-disc space-y-1.5 pl-5 marker:text-primary">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

function CodeBlock({ language, code }: { language: string; code: string }) {
  return (
    <details className="overflow-hidden rounded-xl border bg-surface">
      <summary className="px-4 py-2.5 text-sm font-semibold text-fg hover:bg-raised">
        {language}
      </summary>
      <div className="relative border-t">
        <div className="absolute top-1.5 right-1.5">
          <CopyButton label={`${language} code`} text={code} />
        </div>
        <pre
          tabIndex={0}
          className="overflow-x-auto p-4 pr-12 font-mono text-[0.8rem] leading-relaxed text-fg"
        >
          {code}
        </pre>
      </div>
    </details>
  );
}
