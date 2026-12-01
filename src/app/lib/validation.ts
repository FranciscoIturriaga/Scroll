// Validation rules shared by registration and account settings, so both enforce the same limits.

// Alphanumeric with underscore only, 3-24 characters.
// Change later if needed
export const USERNAME_REGEX = /^[a-zA-Z0-9_]{3,24}$/;

export const USERNAME_ERROR = 'Username must be 3–24 characters: letters, numbers, or underscores';

// Password length limits. The max keeps hashing cost bounded.
export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 128;

export const PASSWORD_HINT = `${MIN_PASSWORD_LENGTH}+ characters with a letter, a number, and a symbol`;

// Returns the first rule the password breaks, or null if it passes.
export function passwordError(password: string): string | null {
    if (password.length < MIN_PASSWORD_LENGTH) {
        return `Password must be at least ${MIN_PASSWORD_LENGTH} characters`;
    }
    if (password.length > MAX_PASSWORD_LENGTH) {
        return `Password must be at most ${MAX_PASSWORD_LENGTH} characters`;
    }
    if (!/[a-zA-Z]/.test(password)) {
        return 'Password must include a letter';
    }
    if (!/[0-9]/.test(password)) {
        return 'Password must include a number';
    }
    if (!/[^a-zA-Z0-9]/.test(password)) {
        return 'Password must include a symbol';
    }
    return null;
}
