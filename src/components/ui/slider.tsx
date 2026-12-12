import * as React from "react";
import * as SliderPrimitive from "@radix-ui/react-slider";

import { cn } from "@/lib/utils";

const Slider = React.forwardRef<
  React.ElementRef<typeof SliderPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof SliderPrimitive.Root>
>(({ className, ...props }, ref) => (
  <SliderPrimitive.Root
    ref={ref}
    className={cn("relative flex w-full touch-none select-none items-center", className)}
    {...props}
  >
    <SliderPrimitive.Track className="relative h-2 w-full grow overflow-hidden rounded-full bg-[var(--track-grid)] shadow-[inset_0_1px_2px_rgb(0_0_0/0.25)]">
      <SliderPrimitive.Range className="absolute h-full rounded-full bg-gradient-to-r from-[color-mix(in_srgb,var(--yellow)_45%,transparent)] to-[var(--yellow)] shadow-[0_0_12px_color-mix(in_srgb,var(--yellow)_60%,transparent)]" />
    </SliderPrimitive.Track>
    <SliderPrimitive.Thumb className="block h-[18px] w-[18px] cursor-grab rounded-full border-2 border-[var(--yellow)] bg-[var(--card)] shadow-[0_0_0_4px_color-mix(in_srgb,var(--yellow)_18%,transparent),0_2px_6px_rgb(0_0_0/0.35)] transition-[box-shadow,transform] hover:scale-110 focus-visible:outline-hidden focus-visible:shadow-[0_0_0_6px_color-mix(in_srgb,var(--yellow)_30%,transparent)] active:cursor-grabbing disabled:pointer-events-none disabled:opacity-50" />
  </SliderPrimitive.Root>
));
Slider.displayName = SliderPrimitive.Root.displayName;

export { Slider };
