export const CONNECTION_ERROR = "Couldn’t reach DoneDone. Check your connection and try again.";

/**
 * Calls a Server Action from the browser and turns a dropped connection into
 * an ordinary failed result, instead of an error page. Next.js navigation
 * signals (redirects, not found) still pass through.
 */
export async function safely<T>(
  call: () => Promise<T>,
): Promise<T | { ok: false; message: string }> {
  try {
    return await call();
  } catch (error) {
    const digest = (error as { digest?: unknown } | null)?.digest;
    if (typeof digest === "string" && digest.startsWith("NEXT_")) throw error;
    return { ok: false, message: CONNECTION_ERROR };
  }
}
