// Validation rules shared by registration and account settings, so both enforce the same limits.

// Alphanumeric with underscore only, 3-24 characters.
// Change later if needed
export const USERNAME_REGEX = /^[a-zA-Z0-9_]{3,24}$/;

export const USERNAME_ERROR = 'Username must be 3–24 characters: letters, numbers, or underscores';

// Minimum password length.
// TODO: Add more restrictions for more secure passwords
export const MIN_PASSWORD_LENGTH = 8;
