import { Tooltip as TooltipPrimitive } from "@base-ui/react/tooltip";
import {
  TooltipPopup,
  TooltipPositioner,
  TooltipProvider,
} from "src/ui/Tooltip/Tooltip.component";

export const Tooltip = {
  Provider: TooltipProvider,
  Root: TooltipPrimitive.Root,
  Trigger: TooltipPrimitive.Trigger,
  Portal: TooltipPrimitive.Portal,
  Positioner: TooltipPositioner,
  Popup: TooltipPopup,
};
