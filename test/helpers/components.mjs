/**
 * Component files in the shape shadcn/ui gives a project (cva variants, data-slot, Tailwind
 * classes), and the same files after a component pass for the Ledger direction on the
 * shadcn-v4 fixture of apply.test.mjs.
 */

export const BUTTON = `import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-all disabled:pointer-events-none disabled:opacity-50 outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground shadow-xs hover:bg-primary/90",
        outline: "border bg-background shadow-xs hover:bg-accent hover:text-accent-foreground",
        ghost: "hover:bg-accent hover:text-accent-foreground",
      },
      size: {
        default: "h-9 px-4 py-2 has-[>svg]:px-3",
        sm: "h-8 rounded-md gap-1.5 px-3",
        lg: "h-10 rounded-md px-6",
        icon: "size-9",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  }
)

function Button({ className, variant, size, ...props }: React.ComponentProps<"button"> & VariantProps<typeof buttonVariants>) {
  return <button data-slot="button" className={cn(buttonVariants({ variant, size, className }))} {...props} />
}

export { Button, buttonVariants }
`;

export const CARD = `import * as React from "react"
import { cn } from "@/lib/utils"

function Card({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card" className={cn("flex flex-col gap-6 rounded-xl border bg-card py-6 text-card-foreground shadow-sm", className)} {...props} />
}

function CardContent({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-content" className={cn("px-6", className)} {...props} />
}

export { Card, CardContent }
`;

export const TABLE = `import * as React from "react"
import { cn } from "@/lib/utils"

function TableRow({ className, ...props }: React.ComponentProps<"tr">) {
  return <tr data-slot="table-row" className={cn("border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted", className)} {...props} />
}

function TableHead({ className, ...props }: React.ComponentProps<"th">) {
  return <th data-slot="table-head" className={cn("h-10 px-2 text-left align-middle font-medium whitespace-nowrap text-foreground", className)} {...props} />
}

function TableCell({ className, ...props }: React.ComponentProps<"td">) {
  return <td data-slot="table-cell" className={cn("p-2 align-middle whitespace-nowrap", className)} {...props} />
}

export { TableRow, TableHead, TableCell }
`;

export const SIDEBAR = `const SIDEBAR_WIDTH = "16rem"

function SidebarMenuButton({ className, isActive, ...props }) {
  return <button data-slot="sidebar-menu-button" data-active={isActive} className={cn("flex h-8 items-center gap-2 rounded-md px-2 text-sm transition-[width,height,padding] duration-200 ease-linear hover:bg-sidebar-accent focus-visible:ring-2 ring-sidebar-ring data-[active=true]:bg-sidebar-accent data-[active=true]:font-medium shadow-[0_0_0_1px_var(--sidebar-border)]", className)} {...props} />
}
`;

/** A select in the shape shadcn writes it: the trigger sized by a data-size variant, an icon inside, a menu with an overlay shadow. */
export const SELECT = `import { ChevronDownIcon } from "lucide-react"

function Select(props) {
  return <SelectPrimitive.Root data-slot="select" {...props} />
}

function SelectTrigger({ className, size = "default", children, ...props }) {
  return (
    <SelectPrimitive.Trigger
      data-slot="select-trigger"
      data-size={size}
      className={cn(
        "flex w-fit items-center justify-between gap-1.5 rounded-lg border border-input py-2 pr-2 pl-2.5 text-sm transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 data-[size=default]:h-8 data-[size=sm]:h-7 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    >
      {children}
      <SelectPrimitive.Icon render={<ChevronDownIcon className="pointer-events-none size-4 text-muted-foreground" />} />
    </SelectPrimitive.Trigger>
  )
}

function SelectContent({ className, children, ...props }) {
  return (
    <SelectPrimitive.Popup
      data-slot="select-content"
      className={cn("relative max-h-(--available-height) min-w-36 rounded-xl bg-popover shadow-md ring-1 ring-foreground/10 transition-all duration-100", className)}
      {...props}
    >
      {children}
    </SelectPrimitive.Popup>
  )
}

function SelectItem({ className, children, ...props }) {
  return (
    <SelectPrimitive.Item className={cn("relative flex w-full items-center gap-1.5 rounded-md py-1 pr-8 pl-1.5 text-sm", className)} {...props}>
      <span className="pointer-events-none absolute right-2 flex size-4 items-center justify-center" />
      {children}
    </SelectPrimitive.Item>
  )
}

export { Select, SelectContent, SelectItem, SelectTrigger }
`;

export const TOGGLE = `import * as React from "react"
import * as TogglePrimitive from "@radix-ui/react-toggle"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const toggleVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-md text-sm font-medium hover:bg-muted hover:text-muted-foreground disabled:pointer-events-none disabled:opacity-50 data-[state=on]:bg-muted data-[state=on]:text-foreground [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] outline-none transition-[color,box-shadow] whitespace-nowrap",
  {
    variants: {
      variant: {
        default: "bg-transparent",
        outline: "border border-input bg-transparent shadow-xs hover:bg-accent",
      },
      size: {
        default: "h-9 px-2 min-w-9",
        sm: "h-8 px-1.5 min-w-8",
        lg: "h-10 px-2.5 min-w-10",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  }
)

function Toggle({ className, variant, size, ...props }: React.ComponentProps<typeof TogglePrimitive.Root> & VariantProps<typeof toggleVariants>) {
  return <TogglePrimitive.Root data-slot="toggle" className={cn(toggleVariants({ variant, size, className }))} {...props} />
}

export { Toggle, toggleVariants }
`;

/** The toggle after the component pass: the direction's height, padding, focus, motion and a pressed state on accent-soft. */
export const TOGGLE_PORTED = TOGGLE
  .replace('data-[state=on]:bg-muted data-[state=on]:text-foreground', 'aria-pressed:bg-accent aria-pressed:text-accent-foreground')
  .replace('focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] outline-none transition-[color,box-shadow]', 'focus-visible:ring-2 focus-visible:ring-ring outline-none transition-colors duration-(--duration-fast) ease-out')
  .replace('border border-input bg-transparent shadow-xs hover:bg-accent', 'border border-input bg-transparent hover:bg-secondary')
  .replace('h-9 px-2 min-w-9', 'h-(--control-h) px-(--control-px) min-w-(--control-h)');

/** The select after the component pass: the trigger takes the direction's height, padding, focus and motion; the menu keeps its own. */
export const SELECT_PORTED = SELECT
  .replace('py-2 pr-2 pl-2.5 text-sm transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 data-[size=default]:h-8', 'py-2 pr-2 pl-(--control-px) text-sm transition-colors duration-(--duration-fast) ease-out outline-none focus-visible:ring-2 focus-visible:ring-ring data-[size=default]:h-(--control-h)');

/** The button after the component pass: the direction's height, padding, focus, hover and motion. */
export const BUTTON_PORTED = BUTTON
  .replace('rounded-md text-sm font-medium transition-all', 'rounded-md text-base font-medium transition-colors duration-(--duration-fast) ease-out')
  .replace('focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]', 'focus-visible:ring-2 focus-visible:ring-ring')
  .replace('bg-primary text-primary-foreground shadow-xs hover:bg-primary/90', 'bg-primary text-primary-foreground hover:bg-accent-hover')
  .replace('border bg-background shadow-xs hover:bg-accent', 'border border-border-strong bg-surface hover:bg-surface-2')
  .replace('h-9 px-4 py-2 has-[>svg]:px-3', 'h-(--control-h) px-(--control-px) has-[>svg]:px-2');

/** The card after the component pass: the direction's radius, padding and shadow-1. */
export const CARD_PORTED = CARD
  .replace('gap-6 rounded-xl border bg-card py-6 text-card-foreground shadow-sm', 'gap-4 rounded-lg bg-surface py-(--pad-card) text-foreground shadow-1')
  .replace('"px-6"', '"px-(--pad-card)"');

/** The board's hero moment, ported as a component of the project, on the token utilities. */
export const STAGE_STRIP = `import { cn } from "@/lib/utils"

export function StageStrip({ stages, className }: { stages: { name: string; count: number; rate: string }[]; className?: string }) {
  return (
    <ol data-slot="stage-strip" className={cn("grid grid-cols-[repeat(auto-fit,minmax(112px,1fr))] overflow-clip rounded-lg bg-surface shadow-1", className)}>
      {stages.map((s) => (
        <li key={s.name} className="flex flex-col px-3 pt-3 pb-4">
          <span className="text-sm text-text-muted">{s.name}</span>
          <span className="font-mono text-2xl tabular-nums">{s.count}</span>
          <span className="text-xs text-text-muted">{s.rate}</span>
        </li>
      ))}
    </ol>
  )
}
`;
