import { useAuth } from "@/hooks/use-auth";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { Redirect, Route, useLocation } from "wouter";

export function ProtectedRoute({
  path,
  component: Component,
  preserveDestination = false,
}: {
  path: string;
  component: React.ComponentType<{ params?: Record<string | number, string | undefined> }>;
  preserveDestination?: boolean;
}) {
  const { user, isLoading } = useAuth();
  const [location] = useLocation();

  if (isLoading) {
    return (
      <Route path={path}>
        <div className="flex items-center justify-center min-h-screen">
          <LoadingSpinner size="lg" text="Cargando..." />
        </div>
      </Route>
    );
  }

  if (!user) {
    const loginPath = preserveDestination ? `/auth?redirect=${encodeURIComponent(location)}` : "/auth";
    return (
      <Route path={path}>
        <Redirect to={loginPath} />
      </Route>
    );
  }

  return (
    <Route path={path}>
      {(params) => <Component params={params} />}
    </Route>
  );
}

export function RoleProtectedRoute({
  path,
  component: Component,
  roles,
}: {
  path: string;
  component: React.ComponentType<{ params?: Record<string | number, string | undefined> }>;
  roles: string[];
}) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <Route path={path}>
        <div className="flex items-center justify-center min-h-screen">
          <LoadingSpinner size="lg" text="Cargando..." />
        </div>
      </Route>
    );
  }

  if (!user) {
    return (
      <Route path={path}>
        <Redirect to="/auth" />
      </Route>
    );
  }

  if (!roles.includes(user.role)) {
    return (
      <Route path={path}>
        <Redirect to="/" />
      </Route>
    );
  }

  return (
    <Route path={path}>
      {(params) => <Component params={params} />}
    </Route>
  );
}
