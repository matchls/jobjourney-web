import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useCreateApplication } from "@/hooks/use-create-application";
import { useCreateInterviewStep } from "@/hooks/use-create-interview-step";
import { useCreatePreparationTask } from "@/hooks/use-create-preparation-task";
import { useDeleteApplication } from "@/hooks/use-delete-application";
import { useDeleteInterviewStep } from "@/hooks/use-delete-interview-step";
import { useDeletePreparationTask } from "@/hooks/use-delete-preparation-task";
import { useCreateSkill, useDeleteSkill, useUpdateSkill } from "@/hooks/use-skills";
import { useUpdateApplication } from "@/hooks/use-update-application";
import { useUpdateInterviewStep } from "@/hooks/use-update-interview-step";
import { useUpdatePreparationTask } from "@/hooks/use-update-preparation-task";

const ids = { applicationId: "a1", stepId: "s1", taskId: "t1" };
const both = ["dashboard", "progression"];
const progression = ["progression"];

type Hook = () => { mutateAsync: (input: never) => Promise<unknown> };

const cases: [string, Hook, unknown, string[]][] = [
  ["create application", useCreateApplication, { company: "Acme", position: "Dev" }, both],
  ["update application", useUpdateApplication, { id: "a1", status: "OFFER" }, both],
  ["delete application", useDeleteApplication, "a1", both],
  ["create step", useCreateInterviewStep, { ...ids, title: "HR", type: "HR", order: 0 }, both],
  ["complete step", useUpdateInterviewStep, { ...ids, status: "COMPLETED" }, both],
  ["delete step", useDeleteInterviewStep, ids, both],
  ["create task with skill", useCreatePreparationTask, { ...ids, title: "T", order: 0, skillId: "k1" }, progression],
  ["create task without skill", useCreatePreparationTask, { ...ids, title: "T", order: 0 }, []],
  ["unlink task skill", useUpdatePreparationTask, { ...ids, skillId: null }, progression],
  ["complete task", useUpdatePreparationTask, { ...ids, isCompleted: true }, []],
  ["delete task", useDeletePreparationTask, ids, progression],
  ["create skill", useCreateSkill, "React", progression],
  ["rename skill", useUpdateSkill, { skillId: "k1", name: "React" }, progression],
  ["delete skill", useDeleteSkill, "k1", progression],
];

afterEach(() => vi.unstubAllGlobals());

describe("mutation cache invalidations", () => {
  it.each(cases)("%s", async (_, useHook, input, expected) => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}")));
    const client = new QueryClient();
    for (const key of both) client.setQueryData([key], {});

    const { result } = renderHook(useHook, {
      wrapper: ({ children }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
    });
    await result.current.mutateAsync(input as never);

    const invalidated = both.filter(
      (key) => client.getQueryState([key])?.isInvalidated,
    );
    expect(invalidated).toEqual(expected);
  });
});
