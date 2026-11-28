import { NextResponse, type NextRequest } from "next/server";

import { createClient } from "@/lib/supabase/server";

/**
 * Google redirects here (via Supabase) after sign-in. Exchanges the one-time
 * code for a session cookie. Sign-ups for uninvited emails are rejected by the
 * database, which Supabase reports as an error on this URL.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");

  if (searchParams.get("error")) {
    const description = searchParams.get("error_description") ?? "";
    const reason = /database error|not_invited/i.test(description)
      ? "not_invited"
      : "sign_in_failed";
    return NextResponse.redirect(`${origin}/sign-in?error=${reason}`);
  }

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}/`);
  }

  return NextResponse.redirect(`${origin}/sign-in?error=sign_in_failed`);
}
