export const resolveAxeDevEnabled = (): boolean => {
  if (process.env.NODE_ENV !== "development") {
    return false;
  }

  if (process.env.NEXT_PUBLIC_AXE_DEV === "0") {
    return false;
  }

  return true;
};
