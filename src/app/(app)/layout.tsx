"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { AppSidebar } from "@/components/app-sidebar";
import { AppHeader } from "@/components/app-header";
import { LoadError } from "@/components/load-error";
import { Button } from "@/components/ui/button";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, isLoading, isUnavailable, retry } = useAuth();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!isLoading && !user && !isUnavailable) {
      router.replace("/login");
    }
  }, [user, isLoading, isUnavailable, router]);

  if (isUnavailable) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 p-6">
        <LoadError
          title="Impossible de contacter le serveur"
          message="Vérifiez votre connexion, puis réessayez."
        />
        <Button onClick={retry}>Réessayer</Button>
      </div>
    );
  }

  if (isLoading || !user) return null;

  return (
    <div className="flex h-screen bg-background">
      <AppSidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
        <AppHeader open={menuOpen} onMenuClick={() => setMenuOpen(true)} />
        <main className="flex-1 overflow-auto p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
