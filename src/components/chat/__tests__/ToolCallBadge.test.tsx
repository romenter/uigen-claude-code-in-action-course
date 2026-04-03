import { test, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { ToolCallBadge } from "../ToolCallBadge";
import type { ToolInvocation } from "ai";

afterEach(() => {
  cleanup();
});

function invocation(
  toolName: string,
  args: Record<string, any>,
  state: "call" | "result" = "call",
  result?: unknown
): ToolInvocation {
  return { toolCallId: "test", toolName, args, state, result } as ToolInvocation;
}

test("str_replace_editor create shows Creating label", () => {
  render(<ToolCallBadge toolInvocation={invocation("str_replace_editor", { command: "create", path: "/App.jsx" })} />);
  expect(screen.getByText("Creating /App.jsx")).toBeDefined();
});

test("str_replace_editor str_replace shows Editing label", () => {
  render(<ToolCallBadge toolInvocation={invocation("str_replace_editor", { command: "str_replace", path: "/components/Button.jsx" })} />);
  expect(screen.getByText("Editing /components/Button.jsx")).toBeDefined();
});

test("str_replace_editor insert shows Editing label", () => {
  render(<ToolCallBadge toolInvocation={invocation("str_replace_editor", { command: "insert", path: "/components/Card.jsx" })} />);
  expect(screen.getByText("Editing /components/Card.jsx")).toBeDefined();
});

test("str_replace_editor view shows Viewing label", () => {
  render(<ToolCallBadge toolInvocation={invocation("str_replace_editor", { command: "view", path: "/App.jsx" })} />);
  expect(screen.getByText("Viewing /App.jsx")).toBeDefined();
});

test("str_replace_editor undo_edit shows Undoing edit label", () => {
  render(<ToolCallBadge toolInvocation={invocation("str_replace_editor", { command: "undo_edit", path: "/App.jsx" })} />);
  expect(screen.getByText("Undoing edit in /App.jsx")).toBeDefined();
});

test("file_manager rename shows Renaming label", () => {
  render(<ToolCallBadge toolInvocation={invocation("file_manager", { command: "rename", path: "/old.jsx", new_path: "/new.jsx" })} />);
  expect(screen.getByText("Renaming /old.jsx → /new.jsx")).toBeDefined();
});

test("file_manager delete shows Deleting label", () => {
  render(<ToolCallBadge toolInvocation={invocation("file_manager", { command: "delete", path: "/App.jsx" })} />);
  expect(screen.getByText("Deleting /App.jsx")).toBeDefined();
});

test("unknown tool falls back to raw toolName", () => {
  render(<ToolCallBadge toolInvocation={invocation("some_other_tool", {})} />);
  expect(screen.getByText("some_other_tool")).toBeDefined();
});

test("pending state shows spinner", () => {
  const { container } = render(
    <ToolCallBadge toolInvocation={invocation("str_replace_editor", { command: "create", path: "/App.jsx" }, "call")} />
  );
  expect(container.querySelector(".animate-spin")).toBeDefined();
  expect(container.querySelector(".bg-emerald-500")).toBeNull();
});

test("result state shows green dot", () => {
  const { container } = render(
    <ToolCallBadge toolInvocation={invocation("str_replace_editor", { command: "create", path: "/App.jsx" }, "result", "ok")} />
  );
  expect(container.querySelector(".bg-emerald-500")).toBeDefined();
  expect(container.querySelector(".animate-spin")).toBeNull();
});
