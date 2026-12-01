import { describe, expect, it } from "vitest";
import { MAX_PASSWORD_LENGTH, passwordError } from "./validation";

describe("passwordError", () => {
    it("accepts a password with a letter, a number, and a symbol", () => {
        expect(passwordError("study-hard-24")).toBeNull();
    });

    it("rejects a password that is too short", () => {
        expect(passwordError("a1!b2@")).toBe("Password must be at least 8 characters");
    });

    it("rejects a password that is too long", () => {
        const tooLong = "a1!".padEnd(MAX_PASSWORD_LENGTH + 1, "x");
        expect(passwordError(tooLong)).toBe(`Password must be at most ${MAX_PASSWORD_LENGTH} characters`);
    });

    it("accepts a password at exactly the max length", () => {
        expect(passwordError("a1!".padEnd(MAX_PASSWORD_LENGTH, "x"))).toBeNull();
    });

    it("rejects a password with no letter", () => {
        expect(passwordError("12345678!")).toBe("Password must include a letter");
    });

    it("rejects a password with no number", () => {
        expect(passwordError("password!")).toBe("Password must include a number");
    });

    it("rejects a password with no symbol", () => {
        expect(passwordError("password1")).toBe("Password must include a symbol");
    });

    it("counts a space as a symbol", () => {
        expect(passwordError("my pass 42")).toBeNull();
    });
});
