export class UserFacingError extends Error {
  constructor(
    message: string,
    public readonly userMessage: string,
  ) {
    super(message);
    this.name = "UserFacingError";
  }
}

export const isUserFacingError = (error: unknown): error is UserFacingError =>
  error instanceof UserFacingError;

