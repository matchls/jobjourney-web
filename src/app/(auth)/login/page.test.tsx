import { QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { createQueryClient } from "@/lib/query-client";
import LoginPage from "./page";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

afterEach(() => {
  vi.unstubAllGlobals();
});

it("keeps the API message on a wrong password, even with a cached user", async () => {
  vi.stubGlobal("fetch", async () =>
    Response.json({ message: "Identifiants invalides" }, { status: 401 }),
  );
  const onSessionExpired = vi.fn();
  const client = createQueryClient(onSessionExpired);
  client.setQueryData(["auth", "me"], { id: "1" });
  render(
    <QueryClientProvider client={client}>
      <LoginPage />
    </QueryClientProvider>,
  );

  fireEvent.change(screen.getByLabelText("Email"), {
    target: { value: "a@b.test" },
  });
  fireEvent.change(screen.getByLabelText("Mot de passe"), {
    target: { value: "wrong" },
  });
  fireEvent.submit(screen.getByLabelText("Email").closest("form")!);

  await screen.findByText("Identifiants invalides");
  expect(onSessionExpired).not.toHaveBeenCalled();
});
