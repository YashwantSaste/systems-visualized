/** Theme colors resolved from the shadcn CSS variables, for canvas drawing. */
export interface CanvasTheme {
  foreground: string;
  mutedForeground: string;
  border: string;
  destructive: string;
  success: string;
  primary: string;
  primaryForeground: string;
  card: string;
  muted: string;
  fontFamily: string;
}

export function readCanvasTheme(): CanvasTheme {
  const rootStyle = getComputedStyle(document.documentElement);
  const cssVar = (name: string): string =>
    rootStyle.getPropertyValue(name).trim();
  return {
    foreground: cssVar("--foreground"),
    mutedForeground: cssVar("--muted-foreground"),
    border: cssVar("--border"),
    destructive: cssVar("--destructive"),
    success: cssVar("--success"),
    primary: cssVar("--primary"),
    primaryForeground: cssVar("--primary-foreground"),
    card: cssVar("--card"),
    muted: cssVar("--muted"),
    fontFamily: getComputedStyle(document.body).fontFamily,
  };
}
