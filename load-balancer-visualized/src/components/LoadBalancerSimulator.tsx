import { useEffect, useState } from "react";
import { cn } from "cn";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Slider } from "@/components/ui/slider";
import LabeledSlider from "./LabeledSlider";
import LoadBalancerCanvas from "./LoadBalancerCanvas";
import {
  DEFAULT_LOAD_BALANCER_CONFIG,
  SERVER_COLORS,
  balanceScore,
  createLoadBalancerState,
  resetStatistics,
  spawnRequest,
  syncServerCount,
  toggleServerDown,
} from "../simulation/loadBalancerEngine";
import type { LoadBalancerConfig } from "../simulation/loadBalancerEngine";
import type { LoadBalancerAlgorithm } from "../types";

type NumericConfigKey = Exclude<keyof LoadBalancerConfig, "skewedClients">;

const BURST_SIZE = 30;

function Metric({ value, label }: { value: string; label: string }) {
  return (
    <div className="border-border bg-card rounded-lg border px-2.5 py-2">
      <b className="block text-xl">{value}</b>
      <span className="text-muted-foreground text-[13px]">{label}</span>
    </div>
  );
}

export default function LoadBalancerSimulator({
  algorithm,
}: {
  algorithm: LoadBalancerAlgorithm;
}) {
  // The simulation state lives outside React and is mutated by the
  // animation loop; `refresh` re-renders the surrounding readouts.
  const [simulationState] = useState(createLoadBalancerState);
  const [config, setConfig] = useState<LoadBalancerConfig>(
    DEFAULT_LOAD_BALANCER_CONFIG,
  );
  const [isPaused, setIsPaused] = useState(false);
  const [, forceRender] = useState(0);
  const refresh = (): void => forceRender((count) => count + 1);

  useEffect(() => {
    simulationState.algorithm = algorithm.id;
    simulationState.usesWeights = algorithm.usesWeights;
    resetStatistics(simulationState);
    refresh();
  }, [simulationState, algorithm]);

  useEffect(() => {
    Object.assign(simulationState, config);
    syncServerCount(simulationState);
    refresh();
  }, [simulationState, config]);

  // Periodically refresh the metrics while the canvas animates.
  useEffect(() => {
    const intervalId = setInterval(refresh, 250);
    return () => clearInterval(intervalId);
  }, []);

  const setConfigValue =
    (key: NumericConfigKey) =>
    (value: number): void =>
      setConfig((previous) => ({ ...previous, [key]: value }));

  const sendBurst = (): void => {
    for (let index = 0; index < BURST_SIZE; index++) {
      setTimeout(() => spawnRequest(simulationState), index * 30);
    }
  };

  const togglePause = (): void => {
    simulationState.isPaused = !simulationState.isPaused;
    setIsPaused(simulationState.isPaused);
  };

  const balance = balanceScore(simulationState);
  const totalSent = simulationState.servers.reduce(
    (sum, server) => sum + server.sentCount,
    0,
  );
  const totalWeight = simulationState.servers.reduce(
    (sum, server) => sum + (algorithm.usesWeights ? server.weight : 1),
    0,
  );

  return (
    <section aria-label="Simulator" className="grid gap-3.5">
      <Card size="sm">
        <CardContent className="grid gap-3">
          <div className="grid gap-x-4 gap-y-1 [grid-template-columns:repeat(auto-fit,minmax(190px,1fr))]">
            <LabeledSlider
              label="Requests per second"
              value={config.requestsPerSecond}
              min={1}
              max={40}
              onChange={setConfigValue("requestsPerSecond")}
              format={(value) => `${value}/s`}
            />
            <LabeledSlider
              label="Base service time"
              value={config.serviceTimeMs}
              min={200}
              max={3000}
              step={100}
              onChange={setConfigValue("serviceTimeMs")}
              format={(value) => `${value} ms`}
            />
            <LabeledSlider
              label="Servers"
              value={config.serverCount}
              min={2}
              max={8}
              onChange={setConfigValue("serverCount")}
            />
            <LabeledSlider
              label="Concurrent per server"
              value={config.concurrencyPerServer}
              min={1}
              max={10}
              onChange={setConfigValue("concurrencyPerServer")}
            />
            <LabeledSlider
              label="Health check delay"
              value={config.healthCheckDelaySeconds}
              min={0}
              max={6}
              step={0.5}
              onChange={setConfigValue("healthCheckDelaySeconds")}
              format={(value) => `${value} s`}
            />
          </div>
          <label className="text-muted-foreground flex items-center gap-2 text-[13px]">
            <Checkbox
              checked={config.skewedClients}
              onCheckedChange={(checked) =>
                setConfig((previous) => ({
                  ...previous,
                  skewedClients: checked === true,
                }))
              }
            />
            Skewed clients (a few are very busy)
          </label>
          <div className="flex flex-wrap gap-2">
            <Button onClick={sendBurst}>Send burst</Button>
            <Button variant="outline" onClick={togglePause}>
              {isPaused ? "Resume" : "Pause"}
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                resetStatistics(simulationState);
                refresh();
              }}
            >
              Reset stats
            </Button>
          </div>
          <p className="text-muted-foreground text-[13px]">
            Click a server in the diagram to fail it. Until the health check
            notices, it keeps receiving traffic and those requests fail.
          </p>
        </CardContent>
      </Card>

      <LoadBalancerCanvas
        state={simulationState}
        algorithmTag={algorithm.type}
        onServerToggle={refresh}
      />

      <div className="grid gap-2 [grid-template-columns:repeat(auto-fit,minmax(120px,1fr))]">
        <Metric
          value={String(simulationState.completedCount)}
          label="Completed"
        />
        <Metric value={String(simulationState.failedCount)} label="Failed" />
        <Metric
          value={`${Math.round(simulationState.averageLatencyMs)} ms`}
          label="Average latency"
        />
        <Metric
          value={balance === null ? "–" : `${Math.round(balance * 100)}%`}
          label="Balance score"
        />
      </div>

      <div className="grid gap-1.5 overflow-x-auto">
        {simulationState.servers.map((server, serverIndex) => {
          const share = totalSent ? server.sentCount / totalSent : 0;
          const expectedShare =
            (algorithm.usesWeights ? server.weight : 1) / totalWeight;
          const serverColor = SERVER_COLORS[serverIndex] ?? "#888";
          return (
            <div
              key={serverIndex}
              className={cn(
                "border-border bg-card grid min-w-[740px] items-center gap-3 rounded-lg border px-2.5 py-2 [grid-template-columns:70px_170px_170px_80px_minmax(160px,1fr)]",
                server.isDown && "border-destructive",
              )}
            >
              <b className="flex items-center text-sm">
                <span
                  className="mr-1.5 inline-block size-3 rounded-sm"
                  style={{ background: serverColor }}
                />
                S{serverIndex + 1}
              </b>
              <div className={cn(!algorithm.usesWeights && "opacity-40")}>
                <div className="text-muted-foreground flex justify-between text-[13px]">
                  Weight
                  <output className="tabular-nums">{server.weight}</output>
                </div>
                <Slider
                  aria-label={`Server ${serverIndex + 1} weight`}
                  min={1}
                  max={10}
                  value={[server.weight]}
                  onValueChange={([value]) => {
                    server.weight = value ?? server.weight;
                    simulationState.hashRingKey = "";
                    refresh();
                  }}
                />
              </div>
              <div>
                <div className="text-muted-foreground flex justify-between text-[13px]">
                  Response time ×
                  <output className="tabular-nums">{server.speedFactor}</output>
                </div>
                <Slider
                  aria-label={`Server ${serverIndex + 1} response time multiplier`}
                  min={0.5}
                  max={5}
                  step={0.5}
                  value={[server.speedFactor]}
                  onValueChange={([value]) => {
                    server.speedFactor = value ?? server.speedFactor;
                    refresh();
                  }}
                />
              </div>
              <Button
                variant={server.isDown ? "outline" : "destructive"}
                size="sm"
                onClick={() => {
                  toggleServerDown(simulationState, serverIndex);
                  refresh();
                }}
              >
                {server.isDown ? "Recover" : "Fail"}
              </Button>
              <div>
                <span className="text-muted-foreground text-[13px]">
                  {server.sentCount} sent · {Math.round(share * 100)}% ·{" "}
                  {server.activeCount} active ·{" "}
                  {Math.round(server.smoothedLatencyMs)} ms ·{" "}
                  {server.failedCount} failed
                </span>
                <div className="bg-muted relative mt-1 h-2.5 rounded-full">
                  <div
                    className="absolute inset-y-0 left-0 rounded-full"
                    style={{
                      width: `${share * 100}%`,
                      background: serverColor,
                    }}
                  />
                  <div
                    className="bg-foreground absolute -top-[3px] -bottom-[3px] w-0.5"
                    style={{ left: `${expectedShare * 100}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <p className="text-muted-foreground text-[13px]">
        Bars show each server share of requests; the tick marks the share this
        algorithm should give it. Balance score is 100% when load per unit of
        weight is equal.{" "}
        {!algorithm.usesWeights && (
          <Badge variant="secondary">
            Weight sliders are dimmed: this algorithm ignores weights.
          </Badge>
        )}
      </p>
    </section>
  );
}
