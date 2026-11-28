import { useEffect, useRef } from "react";
import type { MouseEvent } from "react";
import { readCanvasTheme } from "@systems-visualized/visualizer-core";
import {
  CLIENT_COUNT,
  SERVER_COLORS,
  stepSimulation,
  toggleServerDown,
} from "../simulation/loadBalancerEngine";
import type { LoadBalancerState } from "../simulation/loadBalancerEngine";

const MAX_FRAME_SECONDS = 0.05;
const FULL_CIRCLE = Math.PI * 2;

function roundedRectangle(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  context.beginPath();
  context.roundRect(x, y, width, height, radius);
}

function draw(
  context: CanvasRenderingContext2D,
  state: LoadBalancerState,
  width: number,
  height: number,
  algorithmTag: string,
): void {
  const theme = readCanvasTheme();

  const clientPosition = (clientId: number): [number, number] => [
    34,
    24 + clientId * ((height - 48) / (CLIENT_COUNT - 1)),
  ];
  const balancerX = width * 0.42;
  const balancerY = height / 2;
  const serverPosition = (serverIndex: number): [number, number] => [
    width - 70 - Math.min(60, width * 0.05),
    30 + serverIndex * ((height - 60) / Math.max(1, state.serverCount - 1)),
  ];

  context.clearRect(0, 0, width, height);
  context.textBaseline = "middle";
  context.font = `12px ${theme.fontFamily}`;
  state.serverHitBoxes = [];

  // Links from the balancer to each server.
  state.servers.forEach((server, serverIndex) => {
    const [serverX, serverY] = serverPosition(serverIndex);
    context.strokeStyle = server.isDown ? theme.destructive : theme.border;
    context.setLineDash(server.isDown ? [5, 4] : []);
    context.lineWidth = 1.5;
    context.beginPath();
    context.moveTo(balancerX + 42, balancerY);
    context.lineTo(serverX - 60, serverY);
    context.stroke();
  });
  context.setLineDash([]);

  // Faint links from each client to the balancer.
  context.strokeStyle = theme.border;
  context.lineWidth = 1;
  context.globalAlpha = 0.25;
  for (let clientId = 0; clientId < CLIENT_COUNT; clientId++) {
    const [clientX, clientY] = clientPosition(clientId);
    context.beginPath();
    context.moveTo(clientX + 6, clientY);
    context.lineTo(balancerX - 42, balancerY);
    context.stroke();
  }
  context.globalAlpha = 1;

  // Client dots, tinted by the server they were last routed to.
  for (let clientId = 0; clientId < CLIENT_COUNT; clientId++) {
    const [clientX, clientY] = clientPosition(clientId);
    const assignedServer = state.clientAssignments[clientId] ?? -1;
    const assignedColor = SERVER_COLORS[assignedServer];
    const isAssigned =
      assignedColor !== undefined && assignedServer < state.serverCount;
    context.beginPath();
    context.arc(clientX, clientY, 6, 0, FULL_CIRCLE);
    context.fillStyle = isAssigned ? assignedColor : theme.card;
    context.fill();
    context.strokeStyle = isAssigned ? assignedColor : theme.mutedForeground;
    context.lineWidth = 1.5;
    context.stroke();
  }
  context.fillStyle = theme.mutedForeground;
  context.textAlign = "left";
  context.fillText("clients", 18, height - 8);

  // The balancer box.
  roundedRectangle(context, balancerX - 42, balancerY - 32, 84, 64, 10);
  context.fillStyle = theme.primary;
  context.fill();
  context.fillStyle = theme.primaryForeground;
  context.textAlign = "center";
  context.font = `600 13px ${theme.fontFamily}`;
  context.fillText("Balancer", balancerX, balancerY - 8);
  context.font = `11px ${theme.fontFamily}`;
  context.fillText(algorithmTag, balancerX, balancerY + 10);
  context.font = `12px ${theme.fontFamily}`;

  // Server boxes with concurrency slots and queue badges.
  state.servers.forEach((server, serverIndex) => {
    const [serverX, serverY] = serverPosition(serverIndex);
    const boxWidth = 120;
    const boxHeight = 46;
    const boxX = serverX - boxWidth / 2;
    const boxY = serverY - boxHeight / 2;
    const serverColor = SERVER_COLORS[serverIndex] ?? theme.mutedForeground;
    state.serverHitBoxes[serverIndex] = [boxX, boxY, boxWidth, boxHeight];

    roundedRectangle(context, boxX, boxY, boxWidth, boxHeight, 8);
    context.fillStyle = theme.card;
    context.fill();
    context.lineWidth = 2;
    context.strokeStyle = server.isDown ? theme.destructive : serverColor;
    context.setLineDash(server.isDown ? [5, 4] : []);
    context.stroke();
    context.setLineDash([]);

    context.fillStyle = serverColor;
    context.fillRect(boxX + 8, boxY + 8, 10, 10);
    context.fillStyle = theme.foreground;
    context.textAlign = "left";
    context.fillText(
      `S${serverIndex + 1}  w${server.weight}  ×${server.speedFactor}`,
      boxX + 24,
      boxY + 13,
    );

    const slotWidth = (boxWidth - 16) / state.concurrencyPerServer;
    for (let slot = 0; slot < state.concurrencyPerServer; slot++) {
      context.fillStyle = slot < server.busyCount ? serverColor : theme.muted;
      context.fillRect(
        boxX + 8 + slot * slotWidth,
        boxY + 26,
        slotWidth - 2,
        10,
      );
    }

    context.textAlign = "right";
    if (server.queue.length > 0) {
      context.fillStyle = theme.foreground;
      context.fillText(
        `+${server.queue.length}`,
        boxX + boxWidth - 6,
        boxY + 13,
      );
    }
    if (server.isDown) {
      context.fillStyle = theme.destructive;
      context.fillText(
        server.downDetected ? "down" : "failing",
        boxX + boxWidth - 6,
        boxY + 13,
      );
    }
  });

  // In-flight request dots and failure ripples.
  for (const request of state.requests) {
    let dotX = 0;
    let dotY = 0;
    let dotColor = theme.mutedForeground;
    if (request.phase === "travelingToBalancer") {
      const [clientX, clientY] = clientPosition(request.clientId);
      dotX = clientX + (balancerX - 42 - clientX) * request.progress;
      dotY = clientY + (balancerY - clientY) * request.progress;
      dotColor =
        SERVER_COLORS[state.clientAssignments[request.clientId] ?? -1] ??
        theme.mutedForeground;
    } else if (request.phase === "travelingToServer") {
      const [serverX, serverY] = serverPosition(request.serverIndex);
      dotX =
        balancerX + 42 + (serverX - 60 - balancerX - 42) * request.progress;
      dotY = balancerY + (serverY - balancerY) * request.progress;
      dotColor = SERVER_COLORS[request.serverIndex] ?? theme.mutedForeground;
    } else if (request.phase === "failed") {
      const [rippleX, rippleY] =
        request.serverIndex >= 0
          ? serverPosition(request.serverIndex)
          : ([balancerX + 60, balancerY] as const);
      context.beginPath();
      context.arc(
        rippleX - 60,
        rippleY,
        6 + request.progress * 14,
        0,
        FULL_CIRCLE,
      );
      context.globalAlpha = 1 - request.progress;
      context.strokeStyle = theme.destructive;
      context.lineWidth = 2;
      context.stroke();
      context.globalAlpha = 1;
      continue;
    } else {
      continue;
    }
    context.beginPath();
    context.arc(dotX, dotY, 4.5, 0, FULL_CIRCLE);
    context.fillStyle = dotColor;
    context.fill();
  }
}

interface LoadBalancerCanvasProps {
  state: LoadBalancerState;
  algorithmTag: string;
  onServerToggle: () => void;
}

export default function LoadBalancerCanvas({
  state,
  algorithmTag,
  onServerToggle,
}: LoadBalancerCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    let width = 0;
    let height = 0;
    let lastServerCount = -1;
    let animationFrameId = 0;
    let lastFrameAt = performance.now();

    const fitToContainer = (): void => {
      const pixelRatio = devicePixelRatio || 1;
      width = canvas.clientWidth;
      height = Math.max(340, state.serverCount * 60 + 30);
      canvas.style.height = `${height}px`;
      canvas.width = width * pixelRatio;
      canvas.height = height * pixelRatio;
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
      if (state.serverCount !== lastServerCount) {
        lastServerCount = state.serverCount;
        fitToContainer();
      }
      if (!state.isPaused) stepSimulation(state, deltaSeconds);
      draw(context, state, width, height, algorithmTag);
      animationFrameId = requestAnimationFrame(renderFrame);
    };
    animationFrameId = requestAnimationFrame(renderFrame);

    return () => {
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
    };
  }, [state, algorithmTag]);

  const handleClick = (event: MouseEvent<HTMLCanvasElement>): void => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const bounds = canvas.getBoundingClientRect();
    const clickX = event.clientX - bounds.left;
    const clickY = event.clientY - bounds.top;
    state.serverHitBoxes.forEach(([boxX, boxY, boxWidth, boxHeight], index) => {
      if (
        clickX >= boxX &&
        clickX <= boxX + boxWidth &&
        clickY >= boxY &&
        clickY <= boxY + boxHeight
      ) {
        toggleServerDown(state, index);
        onServerToggle();
      }
    });
  };

  return (
    <canvas
      ref={canvasRef}
      onClick={handleClick}
      tabIndex={0}
      aria-label="Load balancer simulation. Click a server to toggle failure."
      className="border-border bg-card my-2.5 block w-full cursor-pointer rounded-xl border"
    />
  );
}
