import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AppSidebar } from "@/components/app-sidebar";

vi.mock("next/navigation", () => ({ usePathname: () => "/dashboard" }));
// The dialog needs React Query and the router; it is not under test here.
vi.mock("@/components/applications/new-application-dialog", () => ({
  NewApplicationDialog: ({ trigger }: { trigger: React.ReactNode }) => trigger,
}));

function renderSidebar(open: boolean) {
  const onClose = vi.fn();
  const { container } = render(<AppSidebar open={open} onClose={onClose} />);
  return { onClose, backdrop: container.querySelector('div[aria-hidden="true"]') };
}

describe("AppSidebar", () => {
  it("renders the backdrop only when open", () => {
    expect(renderSidebar(true).backdrop).not.toBeNull();
  });

  it("has no backdrop when closed", () => {
    expect(renderSidebar(false).backdrop).toBeNull();
  });

  it("closes from the backdrop", () => {
    const { onClose, backdrop } = renderSidebar(true);
    fireEvent.click(backdrop!);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("closes from the close button", () => {
    const { onClose } = renderSidebar(true);
    fireEvent.click(screen.getByRole("button", { name: "Fermer le menu" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("closes when a nav link is clicked", () => {
    const { onClose } = renderSidebar(true);
    fireEvent.click(screen.getByRole("link", { name: "Kanban" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("closes on Escape only when open", () => {
    const closed = renderSidebar(false);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(closed.onClose).not.toHaveBeenCalled();
    const open = renderSidebar(true);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(open.onClose).toHaveBeenCalledTimes(1);
  });
});
