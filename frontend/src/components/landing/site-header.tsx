import Link from "next/link";
import { Suspense } from "react";

import { LogoutButton } from "@/components/auth/logout-button";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/server-api";

async function Account() {
  const user = await getCurrentUser();
  if (user) {
    return (
      <>
        <span className="text-soft text-sm font-medium">{user.username}</span>
        <LogoutButton />
      </>
    );
  }
  return (
    <>
      <Button nativeButton={false} render={<Link href="/login" />} variant="outline">
        Log in
      </Button>
      <Button nativeButton={false} render={<Link href="/register" />}>
        Register
      </Button>
    </>
  );
}

/** The landing page's top bar, over the grid. */
export function SiteHeader() {
  return (
    <header className="fixed inset-x-0 top-0 z-10 flex items-center justify-between bg-linear-to-b from-black/70 to-transparent px-6 pt-4 pb-8 sm:px-8">
      <h1>
        <Link href="/" className="text-soft font-heading text-xl font-bold tracking-[-0.04em]">
          memour
        </Link>
      </h1>
      <nav aria-label="Account" className="flex items-center gap-3">
        <Suspense>
          <Account />
        </Suspense>
      </nav>
    </header>
  );
}
