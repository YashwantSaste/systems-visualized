import { useState } from "react";
import {
  Button,
  Card,
  CardContent,
  StepDiagram,
} from "@systems-visualized/visualizer-core";
import {
  INITIAL_PROXY_STATE,
  idleDiagram,
  traceRequest,
  type Trace,
} from "../simulation/proxyEngine";
import type { ProxyRequest, ProxyScenario } from "../simulation/types";

interface LogEntry {
  readonly number: number;
  readonly request: ProxyRequest;
  readonly trace: Trace;
}

const LOG_SIZE = 5;

export default function ProxyPlayground({
  scenario,
}: {
  scenario: ProxyScenario;
}) {
  const [log, setLog] = useState<readonly LogEntry[]>([]);
  const latest = log[0];

  const send = (request: ProxyRequest): void =>
    setLog((entries) => {
      const previous = entries[0];
      const trace = traceRequest(
        scenario,
        request,
        previous?.trace.state ?? INITIAL_PROXY_STATE,
      );
      const number = (previous?.number ?? 0) + 1;
      return [{ number, request, trace }, ...entries].slice(0, LOG_SIZE);
    });

  return (
    <section aria-label="Simulator" className="grid gap-3.5">
      <Card size="sm">
        <CardContent className="flex flex-wrap gap-2">
          {scenario.requests.map((request) => (
            <Button key={request.id} onClick={() => send(request)}>
              {request.label}
            </Button>
          ))}
          <Button variant="outline" onClick={() => setLog([])}>
            Reset
          </Button>
        </CardContent>
      </Card>

      {/* A new key restarts the step player for each request. */}
      <StepDiagram
        key={latest?.number ?? 0}
        autoPlay={latest !== undefined}
        spec={latest?.trace.diagram ?? idleDiagram(scenario)}
      />

      {latest && (
        <Card size="sm">
          <CardContent>
            <ul aria-label="Recent requests" className="grid gap-1 text-sm">
              {log.map(({ number, request, trace }) => (
                <li key={number} className="flex justify-between gap-3">
                  <span>
                    {request.method} {request.host}
                    {request.path}
                  </span>
                  <span className="text-muted-foreground">{trace.outcome}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </section>
  );
}
