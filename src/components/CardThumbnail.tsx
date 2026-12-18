import { Layers } from "lucide-react";

/**
 * Picture at the top of a visualizer card. Renders the app's thumbnail.svg
 * (styled with the tn-* classes in index.css), or a plain icon without one.
 */
export default function CardThumbnail({ svg }: { svg: string | undefined }) {
  return (
    <div aria-hidden="true" className="border-border bg-muted/40 border-b">
      {svg ? (
        <div
          className="[&>svg]:h-auto [&>svg]:w-full"
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      ) : (
        <div className="text-muted-foreground/60 flex aspect-[320/140] items-center justify-center">
          <Layers className="size-10" />
        </div>
      )}
    </div>
  );
}
