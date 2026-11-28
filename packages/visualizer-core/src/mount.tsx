import { StrictMode, type ComponentType } from "react";
import { createRoot } from "react-dom/client";
import "./theme.css";

export function mountVisualizer(App: ComponentType): void {
  const rootElement = document.getElementById("root");
  if (!rootElement) throw new Error("Missing #root element");

  createRoot(rootElement).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
