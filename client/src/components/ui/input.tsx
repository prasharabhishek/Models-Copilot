import * as React from "react"

import { cn } from "@/lib/utils"

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => {
    // h-9 to match icon buttons and default buttons.
    return (
      <input
        type={type}
        className={cn(
          "webkit-dark-styles transition-color peer w-full rounded-2xl  bg-surface-primary px-3.5 pb-2.5 pt-3 text-text-primary duration-200 focus:border-transparent focus:outline-none dark:focus:border-white/50",
          className
        )}
        ref={ref}
        {...props}
      />
    )
  }
)
Input.displayName = "Input"

export { Input }
