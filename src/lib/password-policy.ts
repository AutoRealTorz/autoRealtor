export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 72;

export function passwordPolicyError(password: string): string | null {
  if (password.length < PASSWORD_MIN_LENGTH || password.length > PASSWORD_MAX_LENGTH) {
    return "Use a password between 8 and 72 characters.";
  }
  if (password.trim().length < PASSWORD_MIN_LENGTH) {
    return "Use a password between 8 and 72 characters.";
  }
  return null;
}
