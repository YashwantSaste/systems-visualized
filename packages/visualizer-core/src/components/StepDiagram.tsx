import { useEffect, useState } from "react";
import { Button } from "./ui/button";
import { Card, CardContent } from "./ui/card";

export interface DiagramNode {
  readonly id: string;
  readonly label: string;
  readonly sub?: string;
  /** Top-left corner in viewBox units. */
  readonly x: number;
  readonly y: number;
  readonly w?: number;
  readonly h?: number;
  /** Group nodes are drawn as dashed containers behind regular nodes. */
  readonly group?: boolean;
}

export interface DiagramEdge {
  readonly from: string;
  readonly to: string;
}

export interface DiagramStep {
  readonly title: string;
  readonly text: string;
  readonly active?: readonly string[];
  readonly failed?: readonly string[];
  /** Nodes that are not shown during this step. */
  readonly hidden?: readonly string[];
  /** Highlighted arrow between two node ids. */
  readonly flow?: readonly [string, string];
}

export interface DiagramSpec {
  readonly width: number;
  readonly height: number;
  readonly nodes: readonly DiagramNode[];
  readonly edges?: readonly DiagramEdge[];
  readonly steps: readonly DiagramStep[];
}

const DEFAULT_W = 140;
const DEFAULT_H = 52;
const STEP_MS = 2400;

interface Point {
  readonly x: number;
  readonly y: number;
}

function size(node: DiagramNode): { w: number; h: number } {
  return { w: node.w ?? DEFAULT_W, h: node.h ?? DEFAULT_H };
}

function center(node: DiagramNode): Point {
  const { w, h } = size(node);
  return { x: node.x + w / 2, y: node.y + h / 2 };
}

/** Point on the node's border in the direction of the target point. */
function borderPoint(node: DiagramNode, target: Point): Point {
  const { w, h } = size(node);
  const c = center(node);
  const dx = target.x - c.x;
  const dy = target.y - c.y;
  if (dx === 0 && dy === 0) return c;
  const scale = Math.min(
    w / 2 / Math.max(Math.abs(dx), 1e-9),
    h / 2 / Math.max(Math.abs(dy), 1e-9),
  );
  return { x: c.x + dx * scale, y: c.y + dy * scale };
}

function Arrow({
  from,
  to,
  active,
}: {
  from: DiagramNode;
  to: DiagramNode;
  active: boolean;
}) {
  const a = borderPoint(from, center(to));
  const b = borderPoint(to, center(from));
  return (
    <line
      x1={a.x}
      y1={a.y}
      x2={b.x}
      y2={b.y}
      markerEnd={active ? "url(#sv-arrow-active)" : "url(#sv-arrow)"}
      strokeWidth={active ? 2.5 : 1.25}
      strokeDasharray={active ? "6 4" : undefined}
      className={active ? "stroke-primary" : "stroke-muted-foreground/50"}
    >
      {active && (
        <animate
          attributeName="stroke-dashoffset"
          from="20"
          to="0"
          dur="0.8s"
          repeatCount="indefinite"
        />
      )}
    </line>
  );
}

export default function StepDiagram({
  spec,
  autoPlay = false,
}: {
  spec: DiagramSpec;
  /** Start playing as soon as the diagram mounts. */
  autoPlay?: boolean;
}) {
  const [stepIndex, setStepIndex] = useState(0);
  const [playing, setPlaying] = useState(autoPlay);
  const lastIndex = spec.steps.length - 1;
  const step = spec.steps[stepIndex];

  useEffect(() => {
    if (!playing) return;
    if (stepIndex >= lastIndex) {
      setPlaying(false);
      return;
    }
    const timer = setTimeout(() => setStepIndex((i) => i + 1), STEP_MS);
    return () => clearTimeout(timer);
  }, [playing, stepIndex, lastIndex]);

  if (!step) return null;

  const byId = new Map(spec.nodes.map((node) => [node.id, node]));
  const hidden = new Set(step.hidden ?? []);
  const active = new Set(step.active ?? []);
  const failed = new Set(step.failed ?? []);
  const visible = (id: string): boolean => byId.has(id) && !hidden.has(id);

  const flowFrom = step.flow ? byId.get(step.flow[0]) : undefined;
  const flowTo = step.flow ? byId.get(step.flow[1]) : undefined;

  const groups = spec.nodes.filter((n) => n.group && !hidden.has(n.id));
  const nodes = spec.nodes.filter((n) => !n.group && !hidden.has(n.id));

  const play = (): void => {
    if (stepIndex >= lastIndex) setStepIndex(0);
    setPlaying(true);
  };

  return (
    <Card>
      <CardContent className="grid gap-3">
        <svg
          viewBox={`0 0 ${spec.width} ${spec.height}`}
          className="h-auto w-full"
          role="img"
          aria-label={step.title}
        >
          <defs>
            <marker
              id="sv-arrow"
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M0,0 L10,5 L0,10 z" className="fill-muted-foreground/50" />
            </marker>
            <marker
              id="sv-arrow-active"
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M0,0 L10,5 L0,10 z" className="fill-primary" />
            </marker>
          </defs>

          {groups.map((node) => {
            const { w, h } = size(node);
            return (
              <g key={node.id}>
                <rect
                  x={node.x}
                  y={node.y}
                  width={w}
                  height={h}
                  rx={12}
                  strokeDasharray="5 4"
                  className="fill-muted/40 stroke-border"
                />
                <text
                  x={node.x + 12}
                  y={node.y + 20}
                  className="fill-muted-foreground text-[12px] font-semibold tracking-wide uppercase"
                >
                  {node.label}
                </text>
              </g>
            );
          })}

          {(spec.edges ?? []).map((edge) => {
            const from = byId.get(edge.from);
            const to = byId.get(edge.to);
            if (!from || !to || !visible(edge.from) || !visible(edge.to)) {
              return null;
            }
            return (
              <Arrow
                key={`${edge.from}-${edge.to}`}
                from={from}
                to={to}
                active={false}
              />
            );
          })}

          {flowFrom &&
            flowTo &&
            visible(flowFrom.id) &&
            visible(flowTo.id) && (
              <Arrow from={flowFrom} to={flowTo} active />
            )}

          {nodes.map((node) => {
            const { w, h } = size(node);
            const isFailed = failed.has(node.id);
            const isActive = active.has(node.id);
            const rectClass = isFailed
              ? "fill-destructive/10 stroke-destructive"
              : isActive
                ? "fill-primary/10 stroke-primary"
                : "fill-card stroke-border";
            return (
              <g key={node.id}>
                <rect
                  x={node.x}
                  y={node.y}
                  width={w}
                  height={h}
                  rx={8}
                  strokeWidth={isActive || isFailed ? 2.5 : 1.25}
                  className={rectClass}
                />
                <text
                  x={node.x + w / 2}
                  y={node.y + (node.sub ? h / 2 - 4 : h / 2 + 5)}
                  textAnchor="middle"
                  className="fill-foreground text-[13px] font-medium"
                >
                  {node.label}
                </text>
                {node.sub && (
                  <text
                    x={node.x + w / 2}
                    y={node.y + h / 2 + 13}
                    textAnchor="middle"
                    className="fill-muted-foreground text-[11px]"
                  >
                    {node.sub}
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        <div aria-live="polite" className="min-h-20 text-sm">
          <p className="text-muted-foreground text-xs">
            Step {stepIndex + 1} of {spec.steps.length}
          </p>
          <p className="font-medium">{step.title}</p>
          <p className="text-muted-foreground max-w-[75ch]">{step.text}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            disabled={stepIndex === 0}
            onClick={() => {
              setPlaying(false);
              setStepIndex((i) => Math.max(0, i - 1));
            }}
          >
            Back
          </Button>
          <Button
            variant="outline"
            disabled={stepIndex >= lastIndex}
            onClick={() => {
              setPlaying(false);
              setStepIndex((i) => Math.min(lastIndex, i + 1));
            }}
          >
            Next
          </Button>
          {playing ? (
            <Button variant="secondary" onClick={() => setPlaying(false)}>
              Pause
            </Button>
          ) : (
            <Button onClick={play}>
              {stepIndex >= lastIndex ? "Replay" : "Play"}
            </Button>
          )}
          <Button
            variant="ghost"
            onClick={() => {
              setPlaying(false);
              setStepIndex(0);
            }}
          >
            Reset
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
