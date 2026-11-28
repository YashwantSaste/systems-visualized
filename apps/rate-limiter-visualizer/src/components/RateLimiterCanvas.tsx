import { useEffect, useRef } from "react";
import { readCanvasTheme } from "@systems-visualized/visualizer-core";
import {
  HISTORY_SPAN_SECONDS,
  isWindowed,
  stepRateLimiterSimulation,
} from "../simulation/rateLimiterEngine";
import type { RateLimiterRuntime } from "../simulation/rateLimiterEngine";

const CANVAS_HEIGHT = 330;
const MAX_FRAME_SECONDS = 0.05;
const FULL_CIRCLE = Math.PI * 2;

/** Vertical layout of the two bands. */
const FLOW_CENTER_Y = 85;
const LIMITER_BOX_WIDTH = 120;
const LIMITER_BOX_HEIGHT = 110;
const LIMITER_BOX_TOP = 30;
const TIMELINE_LABEL_Y = 192;
const TIMELINE_TOP = 205;
const TIMELINE_HEIGHT = 104;

function drawRejectedCross(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
): void {
  context.beginPath();
  context.moveTo(x - size, y - size);
  context.lineTo(x + size, y + size);
  context.moveTo(x + size, y - size);
  context.lineTo(x - size, y + size);
  context.stroke();
}

function draw(
  context: CanvasRenderingContext2D,
  runtime: RateLimiterRuntime,
  width: number,
): void {
  const theme = readCanvasTheme();
  const now = runtime.now;
  const config = runtime.config;
  const gauge = runtime.limiter.gauge(now);

  const limiterCenterX = width * 0.46;
  const limiterLeft = limiterCenterX - LIMITER_BOX_WIDTH / 2;
  const limiterRight = limiterCenterX + LIMITER_BOX_WIDTH / 2;
  const limiterBottom = LIMITER_BOX_TOP + LIMITER_BOX_HEIGHT;

  const serverBoxWidth = 96;
  const serverBoxHeight = 64;
  const serverLeft = width - 24 - serverBoxWidth;
  const serverTop = FLOW_CENTER_Y - serverBoxHeight / 2;

  context.clearRect(0, 0, width, CANVAS_HEIGHT);
  context.textBaseline = "middle";
  context.font = `12px ${theme.fontFamily}`;

  // ---- Flow band: incoming -> limiter -> server ----

  // Lane guide lines.
  context.strokeStyle = theme.border;
  context.lineWidth = 1;
  context.globalAlpha = 0.6;
  context.beginPath();
  context.moveTo(20, FLOW_CENTER_Y);
  context.lineTo(limiterLeft, FLOW_CENTER_Y);
  context.moveTo(limiterRight, FLOW_CENTER_Y);
  context.lineTo(serverLeft, FLOW_CENTER_Y);
  context.stroke();
  context.globalAlpha = 1;

  context.fillStyle = theme.mutedForeground;
  context.textAlign = "left";
  context.fillText("incoming", 20, 20);
  context.textAlign = "center";
  context.fillStyle = theme.success;
  context.fillText("allowed", (limiterRight + serverLeft) / 2, 20);

  // Limiter box with a fill gauge that rises with the limiter's level.
  context.beginPath();
  context.roundRect(
    limiterLeft,
    LIMITER_BOX_TOP,
    LIMITER_BOX_WIDTH,
    LIMITER_BOX_HEIGHT,
    10,
  );
  context.fillStyle = theme.card;
  context.fill();
  context.lineWidth = 2;
  context.strokeStyle = gauge.isRejecting ? theme.destructive : theme.border;
  context.stroke();

  const gaugeInnerLeft = limiterLeft + 10;
  const gaugeInnerWidth = LIMITER_BOX_WIDTH - 20;
  const gaugeInnerTop = LIMITER_BOX_TOP + 32;
  const gaugeInnerHeight = LIMITER_BOX_HEIGHT - 44;
  const fillFraction = Math.min(1, gauge.value / gauge.max);
  const fillHeight = gaugeInnerHeight * fillFraction;

  context.fillStyle = theme.muted;
  context.fillRect(
    gaugeInnerLeft,
    gaugeInnerTop,
    gaugeInnerWidth,
    gaugeInnerHeight,
  );
  context.fillStyle = gauge.isRejecting ? theme.destructive : theme.primary;
  context.fillRect(
    gaugeInnerLeft,
    gaugeInnerTop + gaugeInnerHeight - fillHeight,
    gaugeInnerWidth,
    fillHeight,
  );
  context.strokeStyle = theme.border;
  context.lineWidth = 1;
  context.strokeRect(
    gaugeInnerLeft,
    gaugeInnerTop,
    gaugeInnerWidth,
    gaugeInnerHeight,
  );

  context.fillStyle = theme.foreground;
  context.textAlign = "center";
  context.font = `600 13px ${theme.fontFamily}`;
  context.fillText("Limiter", limiterCenterX, LIMITER_BOX_TOP + 17);
  context.font = `12px ${theme.fontFamily}`;
  context.fillStyle = gauge.isRejecting
    ? theme.destructive
    : theme.mutedForeground;
  context.fillText(gauge.label, limiterCenterX, limiterBottom + 16);

  // Server box: where allowed requests end up.
  context.beginPath();
  context.roundRect(serverLeft, serverTop, serverBoxWidth, serverBoxHeight, 10);
  context.fillStyle = theme.primary;
  context.fill();
  context.fillStyle = theme.primaryForeground;
  context.font = `600 13px ${theme.fontFamily}`;
  context.fillText(
    "Server",
    serverLeft + serverBoxWidth / 2,
    FLOW_CENTER_Y - 8,
  );
  context.font = `11px ${theme.fontFamily}`;
  context.fillText(
    `${runtime.allowedCount} served`,
    serverLeft + serverBoxWidth / 2,
    FLOW_CENTER_Y + 10,
  );
  context.font = `12px ${theme.fontFamily}`;

  // Request dots.
  for (const request of runtime.animatedRequests) {
    if (request.phase === "approaching") {
      // Not yet launched (staggered burst member).
      if (request.progress < 0) continue;
      const dotX = 20 + (limiterLeft - 8 - 20) * request.progress;
      const dotY = FLOW_CENTER_Y + request.laneOffset * 26;
      context.beginPath();
      context.arc(dotX, dotY, 4.5, 0, FULL_CIRCLE);
      context.fillStyle = theme.mutedForeground;
      context.fill();
    } else if (request.phase === "passing") {
      const dotX =
        limiterRight + (serverLeft - limiterRight) * request.progress;
      const dotY = FLOW_CENTER_Y + request.laneOffset * 14;
      context.beginPath();
      context.arc(dotX, dotY, 4.5, 0, FULL_CIRCLE);
      context.fillStyle = theme.success;
      context.fill();
    } else {
      // Rejected: bounce back off the limiter, falling and fading.
      const crossX =
        limiterLeft - 8 - request.progress * 46 + request.laneOffset * 8;
      const crossY =
        FLOW_CENTER_Y + request.laneOffset * 20 + request.progress * 46;
      context.globalAlpha = 1 - request.progress;
      context.strokeStyle = theme.destructive;
      context.lineWidth = 2;
      drawRejectedCross(context, crossX, crossY, 4.5);
      context.globalAlpha = 1;
    }
  }

  // ---- Timeline band: the last 20 seconds of decisions ----

  const timeToX = (time: number): number =>
    16 + (width - 32) * (1 - (now - time) / HISTORY_SPAN_SECONDS);
  const hasWindowBoundaries =
    runtime.algorithmId === "fixed-window" ||
    runtime.algorithmId === "sliding-window-counter";
  const hasRollingWindow =
    runtime.algorithmId === "sliding-window-log" ||
    runtime.algorithmId === "sliding-window-counter";

  context.fillStyle = theme.mutedForeground;
  context.textAlign = "left";
  context.fillText(
    `Last ${HISTORY_SPAN_SECONDS} seconds of requests`,
    16,
    TIMELINE_LABEL_Y,
  );
  context.textAlign = "right";
  context.fillText("now", width - 16, TIMELINE_LABEL_Y);
  context.textAlign = "left";
  context.fillStyle = theme.success;
  context.fillText("allowed", 16, TIMELINE_TOP + 28);
  context.fillStyle = theme.destructive;
  context.fillText("rejected", 16, TIMELINE_TOP + 78);

  context.strokeStyle = theme.border;
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(16, TIMELINE_TOP + 52);
  context.lineTo(width - 16, TIMELINE_TOP + 52);
  context.stroke();

  // Dashed vertical lines at fixed window boundaries.
  if (hasWindowBoundaries) {
    context.setLineDash([4, 4]);
    const firstBoundary =
      Math.ceil((now - HISTORY_SPAN_SECONDS) / config.windowSeconds) *
      config.windowSeconds;
    for (
      let boundary = firstBoundary;
      boundary <= now;
      boundary += config.windowSeconds
    ) {
      context.beginPath();
      context.moveTo(timeToX(boundary), TIMELINE_TOP);
      context.lineTo(timeToX(boundary), TIMELINE_TOP + TIMELINE_HEIGHT);
      context.stroke();
    }
    context.setLineDash([]);
  }

  // Shaded area for the rolling window.
  if (hasRollingWindow) {
    const windowStartX = timeToX(now - config.windowSeconds);
    context.fillStyle = theme.primary;
    context.globalAlpha = 0.1;
    context.fillRect(
      windowStartX,
      TIMELINE_TOP,
      width - 16 - windowStartX,
      TIMELINE_HEIGHT,
    );
    context.globalAlpha = 1;
  }

  // One dot per decided request: allowed on top, rejected below.
  for (const event of runtime.events) {
    context.beginPath();
    context.arc(
      timeToX(event.at),
      event.allowed ? TIMELINE_TOP + 28 : TIMELINE_TOP + 78,
      4,
      0,
      FULL_CIRCLE,
    );
    context.fillStyle = event.allowed ? theme.success : theme.destructive;
    context.fill();
  }

  // Note for windowed limiters so the dashes/shading are self-explanatory.
  if (isWindowed(runtime.algorithmId)) {
    context.fillStyle = theme.mutedForeground;
    context.textAlign = "right";
    context.font = `11px ${theme.fontFamily}`;
    context.fillText(
      hasRollingWindow
        ? "shaded area = current rolling window"
        : "dashed lines = window boundaries",
      width - 16,
      TIMELINE_TOP + TIMELINE_HEIGHT + 12,
    );
    context.font = `12px ${theme.fontFamily}`;
  }
}

export default function RateLimiterCanvas({
  runtime,
}: {
  runtime: RateLimiterRuntime;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    let width = 0;
    let animationFrameId = 0;
    let lastFrameAt = performance.now();

    const fitToContainer = (): void => {
      const pixelRatio = devicePixelRatio || 1;
      width = canvas.clientWidth;
      canvas.style.height = `${CANVAS_HEIGHT}px`;
      canvas.width = width * pixelRatio;
      canvas.height = CANVAS_HEIGHT * pixelRatio;
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    };

    const resizeObserver = new ResizeObserver(fitToContainer);
    resizeObserver.observe(canvas);

    const renderFrame = (frameTime: number): void => {
      const deltaSeconds = Math.min(
        MAX_FRAME_SECONDS,
        (frameTime - lastFrameAt) / 1000,
      );
      lastFrameAt = frameTime;
      stepRateLimiterSimulation(runtime, deltaSeconds);
      draw(context, runtime, width);
      animationFrameId = requestAnimationFrame(renderFrame);
    };
    animationFrameId = requestAnimationFrame(renderFrame);

    return () => {
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
    };
  }, [runtime]);

  return (
    <canvas
      ref={canvasRef}
      aria-label="Rate limiter simulation: requests flow into the limiter and are allowed through to the server or rejected"
      className="border-border bg-card my-2.5 block w-full rounded-xl border"
    />
  );
}
