import Link from "next/link";

import { DotGrid } from "@/components/auth/dot-grid";

// Black with a fine dot grid that ripples under the mouse; the form card sits in the middle.
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative isolate flex min-h-dvh flex-col">
      <DotGrid />
      <header className="px-6 py-5 sm:px-8">
        <Link href="/" className="font-heading text-xl font-bold tracking-[-0.04em]">
          memour
        </Link>
      </header>
      <main className="flex flex-1 items-start justify-center px-6 pt-8 pb-16 sm:items-center sm:pt-0">
        <div className="w-full max-w-[340px]">{children}</div>
      </main>
    </div>
  );
}
