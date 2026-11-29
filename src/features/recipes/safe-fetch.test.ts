import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { isPrivateAddress } = await import("./safe-fetch");

describe("isPrivateAddress", () => {
  it.each([
    "127.0.0.1",
    "10.1.2.3",
    "172.16.0.1",
    "192.168.1.10",
    "169.254.169.254",
    "100.64.0.1",
    "0.0.0.0",
    "::1",
    "fd00::1",
    "fe80::1",
    "::ffff:127.0.0.1",
  ])("blocks %s", (ip) => expect(isPrivateAddress(ip)).toBe(true));
  it.each(["8.8.8.8", "151.101.1.69", "2606:4700::6810:84e5"])("allows %s", (ip) =>
    expect(isPrivateAddress(ip)).toBe(false),
  );
});
