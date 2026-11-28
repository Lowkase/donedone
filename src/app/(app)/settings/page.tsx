import { LogOut } from "lucide-react";
import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";

import { PageHeader } from "@/components/page-header";
import { PageSkeleton } from "@/components/page-skeleton";
import { Button } from "@/components/ui/button";
import { signOut } from "@/features/auth/actions";
import { DisplayNameForm } from "@/features/household/components/display-name-form";
import { HouseholdNameForm } from "@/features/household/components/household-name-form";
import { InviteForm } from "@/features/household/components/invite-form";
import { MemberList } from "@/features/household/components/member-list";
import { PendingInvites } from "@/features/household/components/pending-invites";
import { getHouseholdMembers, getPendingInvites } from "@/features/household/queries";
import { getCurrentMember } from "@/lib/auth";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" />
      <Suspense fallback={<PageSkeleton />}>
        <Settings />
      </Suspense>
    </>
  );
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-xl border bg-card p-4 shadow-xs sm:p-6">
      <h2 className="text-lg leading-7">{title}</h2>
      {description ? (
        <p className="mt-0.5 text-sm text-foreground-secondary">{description}</p>
      ) : null}
      <div className="mt-4">{children}</div>
    </section>
  );
}

async function Settings() {
  const member = await getCurrentMember();
  const isAdmin = member.role === "admin";
  const [members, invites] = await Promise.all([getHouseholdMembers(), getPendingInvites()]);

  return (
    <div className="space-y-4 lg:space-y-6">
      <Section title="You">
        <DisplayNameForm displayName={member.displayName} />
      </Section>

      <Section
        title="Household"
        description={isAdmin ? undefined : "Only admins can rename the household or invite people."}
      >
        {isAdmin ? (
          <HouseholdNameForm name={member.householdName} />
        ) : (
          <p className="font-medium">{member.householdName}</p>
        )}
      </Section>

      <Section title="Members">
        <MemberList members={members} canManage={isAdmin} />
      </Section>

      {isAdmin ? (
        <Section
          title="Invite someone"
          description="Only invited Google accounts can sign in. Nothing is emailed: tell them to open DoneDone and sign in with Google."
        >
          <InviteForm />
          <h3 className="mt-6 mb-2 text-sm font-semibold">Pending invites</h3>
          <PendingInvites invites={invites} />
        </Section>
      ) : null}

      <form action={signOut} className="pt-2">
        <Button type="submit" variant="outline" className="w-full sm:w-auto">
          <LogOut aria-hidden="true" data-icon="inline-start" />
          Sign out
        </Button>
      </form>
    </div>
  );
}
