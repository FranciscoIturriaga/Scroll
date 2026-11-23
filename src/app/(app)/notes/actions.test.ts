import { beforeEach, describe, expect, it, vi } from "vitest";

// Mock Next.js cache revalidation
vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

// Mock authentication
vi.mock("@/app/lib/auth", () => ({
  getAuthenticatedUserId: vi.fn(),
}));

// Mock Prisma database operations
vi.mock("@/app/lib/prisma", () => ({
  prisma: {
    note: {
      count: vi.fn(),
      create: vi.fn(),
      findMany: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  },
}));

import { getAuthenticatedUserId } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";
import {
  createNote,
  getNotes,
  updateNote,
  deleteNote,
} from "./actions";

const mockAuth = vi.mocked(getAuthenticatedUserId);
const mockNote = vi.mocked(prisma.note);

describe("Note CRUD operations", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAuth.mockResolvedValue("user-1");
    mockNote.count.mockResolvedValue(0);
    mockNote.findMany.mockResolvedValue([]);
  });

  it("creates a note for the logged-in user", async () => {
    await createNote({ title: "Test Note", body: "Hello" });

    expect(mockNote.create).toHaveBeenCalledWith({
      data: {
        title: "Test Note",
        body: "Hello",
        userId: "user-1",
        visibility: "PRIVATE",
      },
    });
  });

  it("only retrieves the logged-in user's notes", async () => {
    await getNotes();

    expect(mockNote.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { userId: "user-1" },
          orderBy: { updatedAt: "desc" },
        })
    );
  });

  it("restricts updates to notes owned by the user", async () => {
    await updateNote("note-1", {
      title: "Updated",
      body: "Updated content",
    });

    expect(mockNote.update).toHaveBeenCalledWith({
      where: { id: "note-1", userId: "user-1" },
      data: {
        title: "Updated",
        body: "Updated content",
      },
    });
  });

  it("restricts deletions to notes owned by the user", async () => {
    await deleteNote("note-1");

    expect(mockNote.delete).toHaveBeenCalledWith({
      where: { id: "note-1", userId: "user-1" },
    });
  });

  it("rejects unauthenticated users", async () => {
    mockAuth.mockResolvedValue(null);

    await expect(getNotes()).rejects.toThrow("Unauthorized");

    expect(mockNote.findMany).not.toHaveBeenCalled();
  });

  it("rejects empty note titles", async () => {
    await expect(
        createNote({ title: "   ", body: "Hello" })
    ).rejects.toThrow("Note title is required");

    expect(mockNote.create).not.toHaveBeenCalled();
  });

  it("rejects unauthenticated note creation", async () => {
    mockAuth.mockResolvedValue(null);

    await expect(
        createNote({ title: "Test", body: "Hello" })
    ).rejects.toThrow("Unauthorized");

    expect(mockNote.create).not.toHaveBeenCalled();
  });

  it("rejects unauthenticated note updates", async () => {
    mockAuth.mockResolvedValue(null);

    await expect(
        updateNote("note-1", {
          title: "Updated",
          body: "Updated content",
        })
    ).rejects.toThrow("Unauthorized");

    expect(mockNote.update).not.toHaveBeenCalled();
  });

  it("rejects unauthenticated note deletion", async () => {
    mockAuth.mockResolvedValue(null);

    await expect(
        deleteNote("note-1")
    ).rejects.toThrow("Unauthorized");

    expect(mockNote.delete).not.toHaveBeenCalled();
  });

  it("rejects empty titles when updating notes", async () => {
    await expect(
        updateNote("note-1", {
          title: "   ",
          body: "Updated content",
        })
    ).rejects.toThrow("Note title is required");

    expect(mockNote.update).not.toHaveBeenCalled();
  });
});
