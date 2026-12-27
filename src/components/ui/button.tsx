import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-none font-sans uppercase tracking-[0.18em] text-[11px] font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D4AF6A]/70 focus-visible:ring-offset-1 focus-visible:ring-offset-[#070A10] disabled:pointer-events-none disabled:opacity-45 cursor-pointer select-none",
  {
    variants: {
      variant: {
        default:
          "bg-[#F5F3EF] text-[#0B0F17] border border-[#F5F3EF] hover:bg-[#E7E1D6] hover:border-[#E7E1D6]",
        outline:
          "bg-transparent text-[#F5F3EF] border border-white/25 hover:border-[#D4AF6A] hover:text-[#F5F3EF] hover:bg-[#D4AF6A]/[0.06]",
        ghost:
          "bg-transparent text-[#9BA3B0] border border-transparent hover:text-[#F5F3EF] hover:bg-white/[0.05]",
        gold:
          "bg-[#D4AF6A]/[0.10] text-[#D4AF6A] border border-[#D4AF6A]/45 hover:bg-[#D4AF6A]/[0.18] hover:border-[#D4AF6A] hover:text-[#F5F3EF]",
      },
      size: {
        default: "h-10 px-5 py-2",
        sm: "h-8 px-3.5 text-[10px] tracking-[0.18em]",
        lg: "h-12 px-7 text-[11px] tracking-[0.2em]",
        icon: "h-9 w-9 p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => {
    return (
      <button
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
