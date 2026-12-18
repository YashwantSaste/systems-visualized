import heroSvg from "../assets/hero-architecture.svg?raw";

/**
 * Decorative architecture sketch for the overview banner: requests pass a
 * rate limiter and a load balancer, then reach pods (containers) in a cluster.
 * The SVG uses the shared theme variables, so it follows light and dark mode.
 */
export default function HeroIllustration({
  className,
}: {
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={className}
      dangerouslySetInnerHTML={{ __html: heroSvg }}
    />
  );
}
