import "server-only";

import { cookies } from "next/headers";
import { connection } from "next/server";

import { todayIn } from "@/features/meals/week";

const FALLBACK = "America/Toronto";

/** Today's date for the person asking, using the time zone their device reported. */
export async function today() {
  await connection(); // depends on the current time: never prerendered
  const tz = decodeURIComponent((await cookies()).get("tz")?.value ?? FALLBACK);
  return todayIn(/^[A-Za-z_]+(?:\/[A-Za-z0-9_+-]+)*$/.test(tz) ? tz : FALLBACK);
}
