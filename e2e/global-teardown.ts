import { localAdminClient, removeTestData, testAccountIds } from "./support/cleanup";

export default async function globalTeardown() {
  const admin = localAdminClient();
  await removeTestData(admin, await testAccountIds(admin));
}
