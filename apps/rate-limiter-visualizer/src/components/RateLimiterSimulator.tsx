import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import LabeledSlider from "./LabeledSlider";
import RateLimiterCanvas from "./RateLimiterCanvas";
import {
  DEFAULT_RATE_LIMITER_CONFIG,
  countAllowedInLastWindow,
  createRateLimiterRuntime,
  isWindowed,
  queueBurst,
  queueEdgeOfWindowSpike,
  resetRateLimiterRuntime,
} from "../simulation/rateLimiterEngine";
import type { RateLimiterConfig } from "../simulation/rateLimiterEngine";
import type { RateLimiterAlgorithm } from "../types";

const BURST_SIZE = 15;

function Metric({ value, label }: { value: string; label: string }) {
  return (
    <div className="border-border bg-card rounded-lg border px-2.5 py-2">
      <b className="block text-xl">{value}</b>
      <span className="text-muted-foreground text-[13px]">{label}</span>
    </div>
  );
}

export default function RateLimiterSimulator({
  algorithm,
}: {
  algorithm: RateLimiterAlgorithm;
}) {
  const windowed = isWindowed(algorithm.id);

  // The runtime lives outside React and is mutated by the animation
  // loop; the interval below re-renders the metric readouts.
  const [runtime] = useState(() =>
    createRateLimiterRuntime(algorithm.id, DEFAULT_RATE_LIMITER_CONFIG),
  );
  const [config, setConfig] = useState<RateLimiterConfig>(
    DEFAULT_RATE_LIMITER_CONFIG,
  );
  const [isPaused, setIsPaused] = useState(false);
  const [, forceRender] = useState(0);

  useEffect(() => {
    resetRateLimiterRuntime(runtime, config);
  }, [runtime, config]);

  useEffect(() => {
    const intervalId = setInterval(
      () => forceRender((count) => count + 1),
      250,
    );
    return () => clearInterval(intervalId);
  }, []);

  const setConfigValue =
    (key: keyof RateLimiterConfig) =>
    (value: number): void =>
      setConfig((previous) => ({ ...previous, [key]: value }));

  const togglePause = (): void => {
    runtime.isPaused = !runtime.isPaused;
    setIsPaused(runtime.isPaused);
  };

  const totalRequests = runtime.allowedCount + runtime.deniedCount;

  return (
    <section aria-label="Simulator" className="grid gap-3.5">
      <Card size="sm">
        <CardContent className="grid gap-3">
          <div className="grid gap-x-4 gap-y-1 [grid-template-columns:repeat(auto-fit,minmax(190px,1fr))]">
            <LabeledSlider
              label="Incoming requests per second"
              value={config.requestsPerSecond}
              min={1}
              max={30}
              onChange={setConfigValue("requestsPerSecond")}
              format={(value) => `${value}/s`}
            />
            {algorithm.id === "token-bucket" && (
              <>
                <LabeledSlider
                  label="Bucket capacity (max burst)"
                  value={config.capacity}
                  min={1}
                  max={30}
                  onChange={setConfigValue("capacity")}
                />
                <LabeledSlider
                  label="Refill rate"
                  value={config.refillPerSecond}
                  min={1}
                  max={20}
                  onChange={setConfigValue("refillPerSecond")}
                  format={(value) => `${value}/s`}
                />
              </>
            )}
            {algorithm.id === "leaky-bucket" && (
              <>
                <LabeledSlider
                  label="Queue capacity"
                  value={config.capacity}
                  min={1}
                  max={30}
                  onChange={setConfigValue("capacity")}
                />
                <LabeledSlider
                  label="Leak rate"
                  value={config.leakPerSecond}
                  min={1}
                  max={20}
                  onChange={setConfigValue("leakPerSecond")}
                  format={(value) => `${value}/s`}
                />
              </>
            )}
            {windowed && (
              <>
                <LabeledSlider
                  label="Limit per window"
                  value={config.limitPerWindow}
                  min={1}
                  max={30}
                  onChange={setConfigValue("limitPerWindow")}
                />
                <LabeledSlider
                  label="Window length"
                  value={config.windowSeconds}
                  min={1}
                  max={10}
                  onChange={setConfigValue("windowSeconds")}
                  format={(value) => `${value} s`}
                />
              </>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => queueBurst(runtime, BURST_SIZE)}>
              Send burst of {BURST_SIZE}
            </Button>
            {windowed && (
              <Button
                variant="outline"
                onClick={() => queueEdgeOfWindowSpike(runtime)}
              >
                Edge-of-window spike
              </Button>
            )}
            <Button variant="outline" onClick={togglePause}>
              {isPaused ? "Resume" : "Pause"}
            </Button>
            <Button variant="outline" onClick={() => setConfig({ ...config })}>
              Reset
            </Button>
          </div>
          <p className="text-muted-foreground text-[13px]">
            Watch the diagram: each dot is a request. Dots that reach the
            limiter either pass through to the server (green) or bounce off
            rejected (red ✕). Changing a setting resets the limiter. The edge
            spike sends a full limit just before a window boundary and again
            just after it.
          </p>
        </CardContent>
      </Card>

      <RateLimiterCanvas runtime={runtime} />

      <div className="grid gap-2 [grid-template-columns:repeat(auto-fit,minmax(120px,1fr))]">
        <Metric value={String(runtime.allowedCount)} label="Allowed" />
        <Metric value={String(runtime.deniedCount)} label="Rejected" />
        <Metric
          value={
            totalRequests
              ? `${Math.round((runtime.allowedCount / totalRequests) * 100)}%`
              : "–"
          }
          label="Acceptance"
        />
        {windowed && (
          <Metric
            value={`${countAllowedInLastWindow(runtime)} / ${config.limitPerWindow}`}
            label={`Allowed in last ${config.windowSeconds}s`}
          />
        )}
      </div>
    </section>
  );
}
