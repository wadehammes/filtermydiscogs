"use client";

import { Suspense } from "react";
import { PlaybackProvidersShell } from "src/components/PlaybackProvidersShell.component";
import { isProtectedAppRoute } from "src/constants/protectedRoutes";
import { useAuth } from "src/context/auth.context";
import { useAuthenticatedGatePathname } from "src/hooks/useAuthenticatedGatePathname.hook";
import { useIsClient } from "src/hooks/useIsClient.hook";

interface AuthenticatedProvidersGateProps {
  children: React.ReactNode;
}

const AuthenticatedProvidersGateInner = ({
  children,
}: AuthenticatedProvidersGateProps) => {
  const pathname = useAuthenticatedGatePathname();
  const { state: authState } = useAuth();
  const isClient = useIsClient();
  const onProtectedRoute = isProtectedAppRoute(pathname);
  const shouldWrapAuthenticatedProviders =
    authState.isAuthenticated || (authState.isCheckingAuth && onProtectedRoute);

  if (shouldWrapAuthenticatedProviders && isClient) {
    return <PlaybackProvidersShell>{children}</PlaybackProvidersShell>;
  }

  return children;
};

export const AuthenticatedProvidersGate = ({
  children,
}: AuthenticatedProvidersGateProps) => (
  <Suspense fallback={children}>
    <AuthenticatedProvidersGateInner>
      {children}
    </AuthenticatedProvidersGateInner>
  </Suspense>
);
