import { getUnseenUpdates } from "../queries";
import { WhatsNew } from "./whats-new";

/** Reads the session, so it renders inside its own Suspense boundary. */
export async function WhatsNewGate() {
  const updates = await getUnseenUpdates();
  return updates.length ? <WhatsNew updates={updates} /> : null;
}
