import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ApplicationsPage from "./applications/page";
import DashboardPage from "./dashboard/page";
import KanbanPage from "./kanban/page";
import AppLayout from "./layout";

const replace = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  useSearchParams: () => new URLSearchParams(),
}));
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
  replace.mockClear();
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

  it.each([
    ["dashboard", <DashboardPage key="d" />, ["dashboard"], { upcomingInterviews: [], stats: { total: 0, byStatus: {} } }],
    ["kanban", <KanbanPage key="k" />, ["applications"], []],
    ["applications", <ApplicationsPage key="a" />, ["applications"], []],
  ])(
    "keeps the %s data when a refetch fails",
    async (_name, page, queryKey, data) => {
      vi.stubGlobal("fetch", async () => Response.json({}, { status: 500 }));
      const client = new QueryClient({
        defaultOptions: { queries: { retry: false } },
      });
      client.setQueryData(queryKey, data);
      render(
        <QueryClientProvider client={client}>{page}</QueryClientProvider>,
      );

      await vi.waitFor(() =>
        expect(client.getQueryState(queryKey)?.status).toBe("error"),
      );
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    },
  );

  it("offers a retry instead of /login when /auth/me returns a 500", async () => {
    renderWithStatus(500, <AppLayout>content</AppLayout>);

    await screen.findByRole("button", { name: "Réessayer" });
    expect(replace).not.toHaveBeenCalled();
  });

  it("redirects to /login when /auth/me returns a 401", async () => {
    renderWithStatus(401, <AppLayout>content</AppLayout>);

    await vi.waitFor(() => expect(replace).toHaveBeenCalledWith("/login"));
  });
});
