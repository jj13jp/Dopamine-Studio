import { cva } from "class-variance-authority"
import { twMerge } from "tailwind-merge"
import type { ComponentProps } from "react"
const variants = cva(
  "inline-flex items-center justify-center gap-2 rounded-lg px-4 h-10 font-medium text-sm transition-colors disabled:opacity-40",
  {
    variants: {
      variant: {
        default: "bg-violet-600 hover:bg-violet-500 text-white",
        outline: "border border-white/15 bg-white/5 hover:bg-white/10",
      },
    },
    defaultVariants: { variant: "default" },
  },
)
export function Button({
  className,
  variant,
  ...props
}: ComponentProps<"button"> & { variant?: "default" | "outline" }) {
  return (
    <button data-slot="button" className={twMerge(variants({ variant }), className)} {...props} />
  )
}
