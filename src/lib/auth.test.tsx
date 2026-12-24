import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useAuth } from "@/lib/auth";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

function logoutWithStatus(status: number) {
  vi.stubGlobal("fetch", async () => Response.json({}, { status }));
  const client = new QueryClient();
  client.setQueryData(["auth", "me"], { id: "1" });
  const { result } = renderHook(() => useAuth(), {
    wrapper: ({ children }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  });
  return { client, logout: result.current.logout };
}

afterEach(() => {
  vi.unstubAllGlobals();
  push.mockClear();
});

describe("logout", () => {
  it("completes when the session has already expired", async () => {
    const { client, logout } = logoutWithStatus(401);

    await logout();

    expect(client.getQueryData(["auth", "me"])).toBeUndefined();
    expect(push).toHaveBeenCalledWith("/login");
  });

  it("keeps the user signed in when the server fails", async () => {
    const { client, logout } = logoutWithStatus(500);

    await expect(logout()).rejects.toThrow();

    expect(client.getQueryData(["auth", "me"])).toEqual({ id: "1" });
    expect(push).not.toHaveBeenCalled();
  });
});
