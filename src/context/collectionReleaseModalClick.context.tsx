"use client";

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
} from "react";

type ReleaseClickHandler = (instanceId: string) => void;

interface CollectionReleaseModalClickContextValue {
  registerHandler: (handler: ReleaseClickHandler | null) => void;
  invokeHandler: ReleaseClickHandler;
}

const CollectionReleaseModalClickContext = createContext<
  CollectionReleaseModalClickContextValue | undefined
>(undefined);

interface CollectionReleaseModalClickProviderProps {
  children: ReactNode;
}

export const CollectionReleaseModalClickProvider = ({
  children,
}: CollectionReleaseModalClickProviderProps) => {
  const handlerRef = useRef<ReleaseClickHandler | null>(null);

  const registerHandler = useCallback((handler: ReleaseClickHandler | null) => {
    handlerRef.current = handler;
  }, []);

  const invokeHandler = useCallback((instanceId: string) => {
    handlerRef.current?.(instanceId);
  }, []);

  const value = useMemo(
    (): CollectionReleaseModalClickContextValue => ({
      registerHandler,
      invokeHandler,
    }),
    [invokeHandler, registerHandler],
  );

  return (
    <CollectionReleaseModalClickContext.Provider value={value}>
      {children}
    </CollectionReleaseModalClickContext.Provider>
  );
};

export const useRegisterCollectionReleaseModalClick = (
  handler: ReleaseClickHandler | undefined,
) => {
  const context = useContext(CollectionReleaseModalClickContext);

  if (!context) {
    throw new Error(
      "useRegisterCollectionReleaseModalClick must be used within CollectionReleaseModalClickProvider",
    );
  }

  useEffect(() => {
    context.registerHandler(handler ?? null);

    return () => {
      context.registerHandler(null);
    };
  }, [context, handler]);
};

export const useCollectionReleaseOpenHandler = (): ReleaseClickHandler => {
  const context = useContext(CollectionReleaseModalClickContext);

  if (!context) {
    throw new Error(
      "useCollectionReleaseOpenHandler must be used within CollectionReleaseModalClickProvider",
    );
  }

  return context.invokeHandler;
};
