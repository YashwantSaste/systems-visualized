import { cn } from "cn";
import { Slider } from "@/components/ui/slider";

interface LabeledSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  format?: (value: number) => string | number;
  disabled?: boolean;
}

export default function LabeledSlider({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  format = (value) => value,
  disabled = false,
}: LabeledSliderProps) {
  return (
    <div className={cn("grid gap-2 py-1 text-sm", disabled && "opacity-40")}>
      <div className="flex items-center justify-between gap-2">
        <span>{label}</span>
        <output className="text-muted-foreground tabular-nums">
          {format(value)}
        </output>
      </div>
      <Slider
        aria-label={label}
        value={[value]}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        onValueChange={(values) => onChange(values[0] ?? value)}
      />
    </div>
  );
}
