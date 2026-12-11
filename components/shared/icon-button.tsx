"use client";

import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

type IconButtonProps = React.ComponentProps<typeof Button> & {
  /** What the button does: shown as the tooltip and used as its accessible name. */
  label: string;
  /** Tooltip text when it should say more than the label (e.g. why it's disabled). */
  tooltip?: React.ReactNode;
  side?: "top" | "bottom" | "left" | "right";
};

/** Icon-only button with a tooltip. A disabled one still shows it (wrapped, since disabled
 * buttons get no hover events), so the reason it's off can be read. */
export function IconButton({ label, tooltip, side = "top", children, ...props }: IconButtonProps) {
  const button = (
    <Button aria-label={label} {...props}>
      {children}
    </Button>
  );
  return (
    <Tooltip>
      {props.disabled ? (
        <TooltipTrigger render={<span className="inline-flex" tabIndex={0} />}>{button}</TooltipTrigger>
      ) : (
        <TooltipTrigger render={<Button aria-label={label} {...props} />}>{children}</TooltipTrigger>
      )}
      <TooltipContent side={side}>{tooltip ?? label}</TooltipContent>
    </Tooltip>
  );
}
