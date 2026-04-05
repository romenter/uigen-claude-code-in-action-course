import { describe, test, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useAuth } from "@/hooks/use-auth";

const mockPush = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
}));

vi.mock("@/actions", () => ({
  signIn: vi.fn(),
  signUp: vi.fn(),
}));

vi.mock("@/lib/anon-work-tracker", () => ({
  getAnonWorkData: vi.fn(),
  clearAnonWork: vi.fn(),
}));

vi.mock("@/actions/get-projects", () => ({
  getProjects: vi.fn(),
}));

vi.mock("@/actions/create-project", () => ({
  createProject: vi.fn(),
}));

import { signIn as signInAction, signUp as signUpAction } from "@/actions";
import { getAnonWorkData, clearAnonWork } from "@/lib/anon-work-tracker";
import { getProjects } from "@/actions/get-projects";
import { createProject } from "@/actions/create-project";

const anonWorkWithMessages = {
  messages: [{ id: "1", role: "user", content: "Hello" }],
  fileSystemData: { "/App.jsx": { type: "file", content: "export default () => <div/>" } },
};

const anonWorkEmpty = {
  messages: [],
  fileSystemData: {},
};

const existingProjects = [
  { id: "proj-1", name: "My Project", createdAt: new Date(), updatedAt: new Date() },
  { id: "proj-2", name: "Old Project", createdAt: new Date(), updatedAt: new Date() },
];

const createdProject = { id: "new-proj-123", name: "New Design" };

beforeEach(() => {
  vi.clearAllMocks();
});

describe("useAuth", () => {
  describe("initial state", () => {
    test("isLoading starts as false", () => {
      const { result } = renderHook(() => useAuth());
      expect(result.current.isLoading).toBe(false);
    });

    test("exposes signIn, signUp, and isLoading", () => {
      const { result } = renderHook(() => useAuth());
      expect(typeof result.current.signIn).toBe("function");
      expect(typeof result.current.signUp).toBe("function");
      expect(typeof result.current.isLoading).toBe("boolean");
    });
  });

  describe("signIn", () => {
    test("sets isLoading to true during execution and false after", async () => {
      let resolveSignIn!: (v: any) => void;
      (signInAction as any).mockReturnValue(
        new Promise((res) => { resolveSignIn = res; })
      );
      (getAnonWorkData as any).mockReturnValue(null);
      (getProjects as any).mockResolvedValue([]);
      (createProject as any).mockResolvedValue(createdProject);

      const { result } = renderHook(() => useAuth());

      act(() => { result.current.signIn("a@b.com", "pass1234"); });
      expect(result.current.isLoading).toBe(true);

      await act(async () => { resolveSignIn({ success: true }); });
      expect(result.current.isLoading).toBe(false);
    });

    test("returns the result from signInAction", async () => {
      const failResult = { success: false, error: "Invalid credentials" };
      (signInAction as any).mockResolvedValue(failResult);

      const { result } = renderHook(() => useAuth());
      let returned: any;
      await act(async () => {
        returned = await result.current.signIn("a@b.com", "wrong");
      });

      expect(returned).toEqual(failResult);
    });

    test("does not call handlePostSignIn when signIn fails", async () => {
      (signInAction as any).mockResolvedValue({ success: false, error: "Invalid credentials" });

      const { result } = renderHook(() => useAuth());
      await act(async () => { await result.current.signIn("a@b.com", "wrong"); });

      expect(getAnonWorkData).not.toHaveBeenCalled();
      expect(mockPush).not.toHaveBeenCalled();
    });

    test("resets isLoading to false even if signInAction throws", async () => {
      (signInAction as any).mockRejectedValue(new Error("Network error"));

      const { result } = renderHook(() => useAuth());
      await act(async () => {
        await result.current.signIn("a@b.com", "pass1234").catch(() => {});
      });

      expect(result.current.isLoading).toBe(false);
    });

    describe("handlePostSignIn — anon work with messages", () => {
      test("creates project from anon work, clears it, and navigates to new project", async () => {
        (signInAction as any).mockResolvedValue({ success: true });
        (getAnonWorkData as any).mockReturnValue(anonWorkWithMessages);
        (createProject as any).mockResolvedValue({ id: "anon-proj-1" });

        const { result } = renderHook(() => useAuth());
        await act(async () => { await result.current.signIn("a@b.com", "pass1234"); });

        expect(createProject).toHaveBeenCalledWith({
          name: expect.stringContaining("Design from"),
          messages: anonWorkWithMessages.messages,
          data: anonWorkWithMessages.fileSystemData,
        });
        expect(clearAnonWork).toHaveBeenCalled();
        expect(mockPush).toHaveBeenCalledWith("/anon-proj-1");
        expect(getProjects).not.toHaveBeenCalled();
      });
    });

    describe("handlePostSignIn — anon work with empty messages", () => {
      test("falls through to getProjects when anonWork.messages is empty", async () => {
        (signInAction as any).mockResolvedValue({ success: true });
        (getAnonWorkData as any).mockReturnValue(anonWorkEmpty);
        (getProjects as any).mockResolvedValue(existingProjects);

        const { result } = renderHook(() => useAuth());
        await act(async () => { await result.current.signIn("a@b.com", "pass1234"); });

        expect(createProject).not.toHaveBeenCalled();
        expect(mockPush).toHaveBeenCalledWith(`/${existingProjects[0].id}`);
      });
    });

    describe("handlePostSignIn — no anon work, existing projects", () => {
      test("navigates to the most recent project", async () => {
        (signInAction as any).mockResolvedValue({ success: true });
        (getAnonWorkData as any).mockReturnValue(null);
        (getProjects as any).mockResolvedValue(existingProjects);

        const { result } = renderHook(() => useAuth());
        await act(async () => { await result.current.signIn("a@b.com", "pass1234"); });

        expect(getProjects).toHaveBeenCalled();
        expect(mockPush).toHaveBeenCalledWith(`/${existingProjects[0].id}`);
        expect(createProject).not.toHaveBeenCalled();
      });
    });

    describe("handlePostSignIn — no anon work, no projects", () => {
      test("creates a new blank project and navigates to it", async () => {
        (signInAction as any).mockResolvedValue({ success: true });
        (getAnonWorkData as any).mockReturnValue(null);
        (getProjects as any).mockResolvedValue([]);
        (createProject as any).mockResolvedValue(createdProject);

        const { result } = renderHook(() => useAuth());
        await act(async () => { await result.current.signIn("a@b.com", "pass1234"); });

        expect(createProject).toHaveBeenCalledWith({
          name: expect.stringMatching(/^New Design #\d+$/),
          messages: [],
          data: {},
        });
        expect(mockPush).toHaveBeenCalledWith(`/${createdProject.id}`);
      });
    });
  });

  describe("signUp", () => {
    test("sets isLoading to true during execution and false after", async () => {
      let resolveSignUp!: (v: any) => void;
      (signUpAction as any).mockReturnValue(
        new Promise((res) => { resolveSignUp = res; })
      );
      (getAnonWorkData as any).mockReturnValue(null);
      (getProjects as any).mockResolvedValue([]);
      (createProject as any).mockResolvedValue(createdProject);

      const { result } = renderHook(() => useAuth());

      act(() => { result.current.signUp("a@b.com", "pass1234"); });
      expect(result.current.isLoading).toBe(true);

      await act(async () => { resolveSignUp({ success: true }); });
      expect(result.current.isLoading).toBe(false);
    });

    test("returns the result from signUpAction", async () => {
      const failResult = { success: false, error: "Email already registered" };
      (signUpAction as any).mockResolvedValue(failResult);

      const { result } = renderHook(() => useAuth());
      let returned: any;
      await act(async () => {
        returned = await result.current.signUp("existing@b.com", "pass1234");
      });

      expect(returned).toEqual(failResult);
    });

    test("does not call handlePostSignIn when signUp fails", async () => {
      (signUpAction as any).mockResolvedValue({ success: false, error: "Email already registered" });

      const { result } = renderHook(() => useAuth());
      await act(async () => { await result.current.signUp("existing@b.com", "pass1234"); });

      expect(getAnonWorkData).not.toHaveBeenCalled();
      expect(mockPush).not.toHaveBeenCalled();
    });

    test("resets isLoading to false even if signUpAction throws", async () => {
      (signUpAction as any).mockRejectedValue(new Error("Network error"));

      const { result } = renderHook(() => useAuth());
      await act(async () => {
        await result.current.signUp("a@b.com", "pass1234").catch(() => {});
      });

      expect(result.current.isLoading).toBe(false);
    });

    test("migrates anon work on successful signup", async () => {
      (signUpAction as any).mockResolvedValue({ success: true });
      (getAnonWorkData as any).mockReturnValue(anonWorkWithMessages);
      (createProject as any).mockResolvedValue({ id: "anon-proj-2" });

      const { result } = renderHook(() => useAuth());
      await act(async () => { await result.current.signUp("new@b.com", "pass1234"); });

      expect(createProject).toHaveBeenCalledWith({
        name: expect.stringContaining("Design from"),
        messages: anonWorkWithMessages.messages,
        data: anonWorkWithMessages.fileSystemData,
      });
      expect(clearAnonWork).toHaveBeenCalled();
      expect(mockPush).toHaveBeenCalledWith("/anon-proj-2");
    });

    test("navigates to existing project when no anon work exists", async () => {
      (signUpAction as any).mockResolvedValue({ success: true });
      (getAnonWorkData as any).mockReturnValue(null);
      (getProjects as any).mockResolvedValue(existingProjects);

      const { result } = renderHook(() => useAuth());
      await act(async () => { await result.current.signUp("new@b.com", "pass1234"); });

      expect(mockPush).toHaveBeenCalledWith(`/${existingProjects[0].id}`);
    });

    test("creates blank project when no anon work and no existing projects", async () => {
      (signUpAction as any).mockResolvedValue({ success: true });
      (getAnonWorkData as any).mockReturnValue(null);
      (getProjects as any).mockResolvedValue([]);
      (createProject as any).mockResolvedValue(createdProject);

      const { result } = renderHook(() => useAuth());
      await act(async () => { await result.current.signUp("new@b.com", "pass1234"); });

      expect(createProject).toHaveBeenCalledWith({
        name: expect.stringMatching(/^New Design #\d+$/),
        messages: [],
        data: {},
      });
      expect(mockPush).toHaveBeenCalledWith(`/${createdProject.id}`);
    });
  });
});
