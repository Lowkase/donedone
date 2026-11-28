import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentMember } from "@/lib/auth";

import { UserMenuClient } from "./user-menu-client";

export async function UserMenu({ showName }: { showName?: boolean }) {
  const member = await getCurrentMember();
  return (
    <UserMenuClient
      displayName={member.displayName}
      avatarUrl={member.avatarUrl}
      householdName={member.householdName}
      showName={showName}
    />
  );
}

export function UserMenuSkeleton({ showName }: { showName?: boolean }) {
  return (
    <div className="flex items-center gap-3 p-1.5">
      <Skeleton className="size-9 rounded-full" />
      {showName ? <Skeleton className="h-4 w-24 md:hidden lg:block" /> : null}
    </div>
  );
}
