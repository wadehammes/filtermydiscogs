import type { ReactNode } from "react";
import drawerPanelBodyStyles from "src/styles/modules/drawer-panel-body.module.css";

interface DrawerPanelBodyProps {
  children: ReactNode;
  testId?: string;
}

export const DrawerPanelBody = ({
  children,
  testId = "fmdDrawerPanelBody",
}: DrawerPanelBodyProps) => (
  <div className={drawerPanelBodyStyles.root} data-testid={testId}>
    {children}
  </div>
);
