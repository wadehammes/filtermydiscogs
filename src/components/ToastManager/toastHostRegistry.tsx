import type { RegisteredToastHostId } from "src/components/ToastManager/toastHostIds.constants";
import { toastHostRegistry } from "src/components/ToastManager/toastHostRegistry.constants";

export const ToastHost = ({ hostId }: { hostId: RegisteredToastHostId }) => {
  const Component = toastHostRegistry[hostId];
  return <Component />;
};
