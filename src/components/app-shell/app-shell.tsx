import Link from "next/link";
import { Suspense, type ReactNode } from "react";

import { OfflineBanner } from "@/components/offline-banner";
import { QuickAdd } from "@/features/shopping/components/quick-add";

import { Logo, LogoMark } from "./logo";
import { SidebarNav, SidebarNavLinks } from "./sidebar-nav";
import { TabBar, TabBarLinks } from "./tab-bar";
import { UserMenu, UserMenuSkeleton } from "./user-menu";

/**
 * Authenticated application frame. Phone: sticky top bar + bottom tab bar.
 * Tablet: icon rail. Desktop: full sidebar. Only the account menu reads the
 * session, inside its own Suspense boundary, so the frame renders instantly.
 */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh">
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-card px-4 py-2 shadow-sm focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>

      <aside className="sticky top-0 hidden h-dvh shrink-0 flex-col border-r bg-background px-3 py-4 md:flex md:w-20 lg:w-64">
        <Link
          href="/"
          aria-label="DoneDone home"
          className="mb-6 flex h-11 items-center rounded-lg px-2 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none md:justify-center lg:justify-start"
        >
          <LogoMark className="lg:hidden" />
          <Logo className="hidden lg:inline-flex" />
        </Link>
        <Suspense fallback={<SidebarNavLinks pathname={null} />}>
          <SidebarNav />
        </Suspense>
        <div className="mt-4">
          <Suspense>
            <QuickAdd variant="sidebar" />
          </Suspense>
        </div>
        <div className="mt-auto">
          <Suspense fallback={<UserMenuSkeleton showName />}>
            <UserMenu showName />
          </Suspense>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <OfflineBanner />
        <header className="sticky top-0 z-20 flex items-center justify-between border-b bg-card/90 px-4 pt-(--safe-top) backdrop-blur-md md:hidden">
          <Link
            href="/"
            aria-label="DoneDone home"
            className="flex h-14 items-center rounded-lg focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <Logo />
          </Link>
          <Suspense fallback={<UserMenuSkeleton />}>
            <UserMenu />
          </Suspense>
        </header>

        <main
          id="main"
          tabIndex={-1}
          className="mx-auto w-full max-w-5xl flex-1 px-4 pt-6 pb-[calc(var(--tab-bar-height)+var(--safe-bottom)+5.5rem)] outline-none sm:px-6 md:pb-10 lg:px-8 lg:pt-10"
        >
          {children}
        </main>
      </div>

      <Suspense>
        <QuickAdd variant="fab" />
      </Suspense>
      <Suspense fallback={<TabBarLinks pathname={null} />}>
        <TabBar />
      </Suspense>
    </div>
  );
}
