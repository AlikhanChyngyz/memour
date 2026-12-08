"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { post } from "@/lib/api";
import { cn } from "@/lib/utils";

export function LogoutButton({ className }: { className?: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  return (
    <Button
      variant="outline"
      disabled={pending}
      className={cn(className)}
      onClick={async () => {
        setPending(true);
        await post("/auth/logout", {});
        router.refresh();
        setPending(false);
      }}
    >
      {pending ? "Logging out…" : "Log out"}
    </Button>
  );
}
