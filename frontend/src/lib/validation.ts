import type { LoginPayload, RegisterPayload } from "@/types/api";

export type FieldErrors<T> = Partial<Record<keyof T, string>>;

// Mirrors class-validator rules in reneverse-be/src/auth/dto/*.dto.ts
const USERNAME_RE = /^[a-zA-Z0-9_.-]+$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateRegister(input: RegisterPayload): FieldErrors<RegisterPayload> {
  const errors: FieldErrors<RegisterPayload> = {};
  const username = input.username.trim();
  const email = input.email.trim();

  if (username.length < 3) errors.username = "Username must be at least 3 characters.";
  else if (username.length > 50) errors.username = "Username must be at most 50 characters.";
  else if (!USERNAME_RE.test(username))
    errors.username = "Only letters, numbers, underscores, dots, and hyphens.";

  if (!EMAIL_RE.test(email)) errors.email = "Enter a valid email address.";
  else if (email.length > 255) errors.email = "Email must be at most 255 characters.";

  if (input.password.length < 8) errors.password = "Password must be at least 8 characters.";
  else if (input.password.length > 72) errors.password = "Password must be at most 72 characters.";

  return errors;
}

export function validateLogin(input: LoginPayload): FieldErrors<LoginPayload> {
  const errors: FieldErrors<LoginPayload> = {};
  if (!EMAIL_RE.test(input.email.trim())) errors.email = "Enter a valid email address.";
  if (input.password.length < 1) errors.password = "Password is required.";
  else if (input.password.length > 72) errors.password = "Password must be at most 72 characters.";
  return errors;
}

export function normalizeRegister(input: RegisterPayload): RegisterPayload {
  return {
    username: input.username.trim(),
    email: input.email.trim().toLowerCase(),
    password: input.password,
  };
}

export function normalizeLogin(input: LoginPayload): LoginPayload {
  return { email: input.email.trim().toLowerCase(), password: input.password };
}

/**
 * Maps backend class-validator messages (e.g. "username must be longer than…")
 * back onto form fields by their leading property name.
 */
export function mapServerErrors<T extends object>(messages: string[], fields: (keyof T)[]): {
  fieldErrors: FieldErrors<T>;
  general: string[];
} {
  const fieldErrors: FieldErrors<T> = {};
  const general: string[] = [];
  for (const message of messages) {
    const field = fields.find((f) => message.toLowerCase().startsWith(String(f).toLowerCase()));
    if (field && !fieldErrors[field]) fieldErrors[field] = message;
    else general.push(message);
  }
  return { fieldErrors, general };
}
