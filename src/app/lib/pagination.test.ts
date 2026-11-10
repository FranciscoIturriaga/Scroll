import { describe, it, expect, vi } from "vitest";
import {
    clampPage,
    parsePageParam,
    buildPageHref,
    paginate,
    DEFAULT_PAGE_SIZE,
} from "./pagination";

describe("clampPage", () => {
    it("clamps below 1", () => expect(clampPage(0, 5)).toBe(1));
    it("clamps above totalPages", () => expect(clampPage(99, 5)).toBe(5));
    it("passes through valid pages", () => expect(clampPage(3, 5)).toBe(3));
    it("returns 1 when totalPages is 0", () => expect(clampPage(3, 0)).toBe(1));
});

describe("parsePageParam", () => {
    it("parses a valid number", () => expect(parsePageParam("3")).toBe(3));
    it("falls back for undefined", () => expect(parsePageParam(undefined)).toBe(1));
    it("falls back for empty string", () => expect(parsePageParam("")).toBe(1));
    it("falls back for non-numeric", () => expect(parsePageParam("abc")).toBe(1));
    it("falls back for 0 and negatives", () => {
        expect(parsePageParam("0")).toBe(1);
        expect(parsePageParam("-5")).toBe(1);
    });
    it("uses first value when given an array", () => expect(parsePageParam(["2", "3"])).toBe(2));
    it("respects a custom fallback", () => expect(parsePageParam(undefined, 7)).toBe(7));
});

describe("buildPageHref", () => {
    it("returns just the pathname for page 1", () => {
        expect(buildPageHref("/favorites", {}, 1)).toBe("/favorites");
    });
    it("adds ?page=N for page > 1 where N is the page number", () => {
        expect(buildPageHref("/favorites", {}, 2)).toBe("/favorites?page=2");
    });
    it("preserves other params", () => {
        const href = buildPageHref("/favorites", { sort: "name" }, 2);
        const url = new URL(href, "http://x");
        expect(url.searchParams.get("sort")).toBe("name");
        expect(url.searchParams.get("page")).toBe("2");
    });
    it("overwrites an existing page param", () => {
        const href = buildPageHref("/favorites", { page: "5", sort: "name" }, 2);
        const url = new URL(href, "http://x");
        expect(url.searchParams.get("page")).toBe("2");
        expect(url.searchParams.get("sort")).toBe("name");
    });
    it("drops page param for a target page 1", () => {
        const href = buildPageHref("/favorites", { page: "5", sort: "name" }, 1);
        const url = new URL(href, "http://x");
        expect(url.searchParams.get("page")).toBeNull();
        expect(url.searchParams.get("sort")).toBe("name");
    });
});

describe("paginate", () => {
    it("counts, clamps, and finds with correct skip/take", async () => {
        const count = vi.fn().mockResolvedValue(45);
        const find = vi.fn().mockResolvedValue(["a", "b"]);

        const result = await paginate({ page: 3, count, find });

        expect(count).toHaveBeenCalledOnce();
        expect(find).toHaveBeenCalledWith({ skip: 40, take: DEFAULT_PAGE_SIZE });
        expect(result).toEqual({
            items: ["a", "b"],
            total: 45,
            page: 3,
            totalPages: 3,
        });
    });

    it("clamps an out of range page before find", async () => {
        const count = vi.fn().mockResolvedValue(25);
        const find = vi.fn().mockResolvedValue([]);

        const result = await paginate({ page: 999, count, find });

        expect(find).toHaveBeenCalledWith({ skip: 20, take: DEFAULT_PAGE_SIZE });
        expect(result.page).toBe(2);
        expect(result.totalPages).toBe(2);
    });

    it("clamps page < 1 to 1", async () => {
        const count = vi.fn().mockResolvedValue(100);
        const find = vi.fn().mockResolvedValue([]);

        const result = await paginate({ page: 0, count, find });

        expect(find).toHaveBeenCalledWith({ skip: 0, take: DEFAULT_PAGE_SIZE });
        expect(result.page).toBe(1);
    });

    it("respects custom pageSize", async () => {
        const count = vi.fn().mockResolvedValue(10);
        const find = vi.fn().mockResolvedValue([]);

        await paginate({ page: 2, pageSize: 5, count, find });

        expect(find).toHaveBeenCalledWith({ skip: 5, take: 5 });
    });
});
