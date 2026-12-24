import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import DashboardPage from "./dashboard/page";
import KanbanPage from "./kanban/page";
import AppLayout from "./layout";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/components/app-sidebar", () => ({ AppSidebar: () => null }));
vi.mock("@/components/app-header", () => ({ AppHeader: () => null }));

function renderWithStatus(status: number, ui: React.ReactNode) {
  vi.stubGlobal("fetch", async () =>
    Response.json({ message: "Panne du serveur" }, { status }),
  );
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

afterEach(() => {
  vi.unstubAllGlobals();
  push.mockClear();
});

describe("load errors", () => {
  it.each([
    ["dashboard", <DashboardPage key="d" />, "le tableau de bord"],
    ["kanban", <KanbanPage key="k" />, "les candidatures"],
  ])("shows an error on the %s page", async (_name, page, what) => {
    renderWithStatus(500, page);

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(`Impossible de charger ${what}`);
    expect(alert).toHaveTextContent("Panne du serveur");
  });

  it("offers a retry instead of /login when /auth/me returns a 500", async () => {
    renderWithStatus(500, <AppLayout>content</AppLayout>);

    await screen.findByRole("button", { name: "Réessayer" });
    expect(push).not.toHaveBeenCalled();
  });

  it("redirects to /login when /auth/me returns a 401", async () => {
    renderWithStatus(401, <AppLayout>content</AppLayout>);

    await vi.waitFor(() => expect(push).toHaveBeenCalledWith("/login"));
  });
});
