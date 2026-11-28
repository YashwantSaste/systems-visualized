import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import type { BaseAlgorithm } from "../types";

function DetailCard({
  title,
  titleClassName,
  children,
}: {
  title: string;
  titleClassName?: string;
  children: React.ReactNode;
}) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle className={titleClassName}>{title}</CardTitle>
      </CardHeader>
      <CardContent className="text-sm">{children}</CardContent>
    </Card>
  );
}

export default function AlgorithmDetails<T extends BaseAlgorithm>({
  algorithm,
}: {
  algorithm: T;
}) {
  return (
    <section
      aria-label={`${algorithm.name} explained`}
      className="mt-3.5 grid gap-3.5"
    >
      <DetailCard title="What it is">
        <p>{algorithm.description}</p>
      </DetailCard>

      <DetailCard title="How it works">
        <ol className="list-decimal space-y-1 pl-5">
          {algorithm.howItWorks.map((step, index) => (
            <li key={index}>{step}</li>
          ))}
        </ol>
      </DetailCard>

      <div className="grid gap-3.5 sm:grid-cols-2">
        <DetailCard title="Strengths" titleClassName="text-success">
          <ul className="list-disc space-y-1 pl-5">
            {algorithm.strengths.map((item, index) => (
              <li key={index}>{item}</li>
            ))}
          </ul>
        </DetailCard>
        <DetailCard title="Weaknesses" titleClassName="text-destructive">
          <ul className="list-disc space-y-1 pl-5">
            {algorithm.weaknesses.map((item, index) => (
              <li key={index}>{item}</li>
            ))}
          </ul>
        </DetailCard>
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2">
        <DetailCard title="When to use it">
          <p>{algorithm.whenToUse}</p>
        </DetailCard>
        <DetailCard title="What the settings do">
          <p>{algorithm.tuningNotes}</p>
        </DetailCard>
      </div>

      <DetailCard title="Complexity">
        <p>{algorithm.complexity}</p>
      </DetailCard>

      {algorithm.pseudocode !== undefined && (
        <DetailCard title="Sketch">
          <pre className="bg-muted overflow-auto rounded-lg p-3 text-[13px] leading-normal">
            <code>{algorithm.pseudocode}</code>
          </pre>
        </DetailCard>
      )}
    </section>
  );
}
