import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import AlgorithmDetails from "./AlgorithmDetails";
import LoadBalancerSimulator from "./LoadBalancerSimulator";
import type { LoadBalancerAlgorithm } from "../types";

interface AlgorithmPageProps {
  algorithm: LoadBalancerAlgorithm;
  allAlgorithms: readonly LoadBalancerAlgorithm[];
}

export default function AlgorithmPage({
  algorithm,
  allAlgorithms,
}: AlgorithmPageProps) {
  const index = allAlgorithms.findIndex((entry) => entry.id === algorithm.id);
  const previousAlgorithm = allAlgorithms[index - 1];
  const nextAlgorithm = allAlgorithms[index + 1];

  const navigateTo = (target: LoadBalancerAlgorithm | undefined): void => {
    if (target) location.hash = `#/${target.id}`;
  };

  return (
    <article>
      <h1 className="mb-1 flex items-center gap-2 text-2xl font-bold">
        {algorithm.name}
        <Badge variant="secondary">{algorithm.type}</Badge>
      </h1>
      <p className="text-muted-foreground mb-3.5 max-w-[75ch]">
        {algorithm.tagline}
      </p>

      <LoadBalancerSimulator algorithm={algorithm} />

      <AlgorithmDetails algorithm={algorithm} />

      <div className="mt-3.5 flex justify-between gap-2">
        <Button
          variant="outline"
          disabled={!previousAlgorithm}
          onClick={() => navigateTo(previousAlgorithm)}
        >
          {previousAlgorithm
            ? `Previous: ${previousAlgorithm.name}`
            : "Start of list"}
        </Button>
        <Button
          variant="outline"
          disabled={!nextAlgorithm}
          onClick={() => navigateTo(nextAlgorithm)}
        >
          {nextAlgorithm ? `Next: ${nextAlgorithm.name}` : "End of list"}
        </Button>
      </div>
    </article>
  );
}
