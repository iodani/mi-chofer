"use client";

import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";

interface AuthButtonProps {
  isLoggedIn: boolean;
  label?: string;
  redirectNext?: string;
  className?: string;
  variant?: "default" | "outline" | "ghost";
  size?: "default" | "sm" | "lg";
}

export function AuthButton({
  isLoggedIn,
  label = "Ingresar con Google",
  redirectNext = "/book",
  className,
  variant = "default",
  size = "default",
}: AuthButtonProps) {
  const supabase = createClient();
  const router = useRouter();

  const handleLogin = async () => {
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(
          redirectNext
        )}`,
      },
    });
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.refresh();
  };

  if (isLoggedIn) {
    return (
      <Button
        variant="outline"
        size="sm"
        onClick={handleLogout}
        className={className}
      >
        Salir
      </Button>
    );
  }

  return (
    <Button
      variant={variant}
      size={size}
      onClick={handleLogin}
      className={className}
    >
      {label}
    </Button>
  );
}
