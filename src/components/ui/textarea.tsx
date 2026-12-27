import * as React from "react";
import { cn } from "@/lib/utils";

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        className={cn(
          "flex min-h-[104px] w-full resize-none rounded-none border border-white/15 bg-white/[0.04] px-3.5 py-2.5 font-sans text-sm leading-relaxed text-[#F5F3EF] placeholder:text-[#9BA3B0]/60 transition-colors duration-200 focus-visible:outline-none focus-visible:border-[#D4AF6A]/60 focus-visible:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-50",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Textarea.displayName = "Textarea";

export { Textarea };
