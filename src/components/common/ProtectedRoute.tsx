"use client";

import { useAuthStore } from "@/store/authStore";
import { useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";

const subscribe = () => () => {};

export default function ProtectedRoute({
  children,
  requiredRole,
}: {
  children: React.ReactNode;
  requiredRole?: "USER" | "ADMIN";
}) {
  // Wait for the client snapshot of the persisted auth store before redirecting.
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  const { user, token } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    if (!ready) return;
    if (!token) {
      router.replace("/login");
    } else if (requiredRole && user?.role !== requiredRole) {
      router.replace("/"); // Redirect if they don't have the right role
    }
  }, [ready, token, user, requiredRole, router]);

  if (!ready || !token || (requiredRole && user?.role !== requiredRole))
    return <div className="pt-32 text-center text-slate-600" role="status">Loading account…</div>;

  return <>{children}</>;
}
