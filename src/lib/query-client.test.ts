import { MutationObserver } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api";
import { createQueryClient } from "@/lib/query-client";

function setup({ signedIn = true } = {}) {
  const onSessionExpired = vi.fn();
  const client = createQueryClient(onSessionExpired);
  if (signedIn) client.setQueryData(["auth", "me"], { id: "1" });
  client.setQueryData(["applications"], [{ id: "a" }]);
  return { client, onSessionExpired };
}

const fail = (error: Error) => () => Promise.reject(error);

function fetchFailing(
  client: ReturnType<typeof createQueryClient>,
  queryKey: string[],
  error: Error,
) {
  return client
    .fetchQuery({ queryKey, queryFn: fail(error), retry: false, staleTime: 0 })
    .catch(() => {});
}

describe("createQueryClient", () => {
  it.each([["auth", "me"], ["dashboard"]])(
    "clears the cache and signs out on a 401 from %s",
    async (...queryKey) => {
      const { client, onSessionExpired } = setup();

      await fetchFailing(client, queryKey, new ApiError("Unauthorized", 401));

      expect(onSessionExpired).toHaveBeenCalledOnce();
      expect(client.getQueryData(["auth", "me"])).toBeUndefined();
      expect(client.getQueryData(["applications"])).toBeUndefined();
    },
  );

  it.each([
    ["a 500", new ApiError("Server error", 500)],
    ["a network error", new TypeError("Failed to fetch")],
  ])("keeps the user on %s from /auth/me", async (_label, error) => {
    const { client, onSessionExpired } = setup();

    await fetchFailing(client, ["auth", "me"], error);

    expect(onSessionExpired).not.toHaveBeenCalled();
    expect(client.getQueryData(["auth", "me"])).toEqual({ id: "1" });
  });

  it("ignores a 401 when nobody is signed in", async () => {
    const { client, onSessionExpired } = setup({ signedIn: false });

    await fetchFailing(client, ["auth", "me"], new ApiError("No", 401));

    expect(onSessionExpired).not.toHaveBeenCalled();
  });

  it.each([
    [undefined, 1],
    [{ skipSessionCheck: true }, 0],
  ])("handles a mutation 401 with meta %o", async (meta, calls) => {
    const { client, onSessionExpired } = setup();
    const mutation = new MutationObserver(client, {
      mutationFn: fail(new ApiError("Wrong password", 401)),
      meta,
    });

    await mutation.mutate().catch(() => {});

    expect(onSessionExpired).toHaveBeenCalledTimes(calls);
  });
});
