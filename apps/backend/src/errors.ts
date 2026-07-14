export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function getErrorResponse(error: unknown): { status: number; error: string } {
  if (error instanceof ApiError) {
    return { status: error.status, error: error.message };
  }

  console.error(error);
  return { status: 500, error: "Unexpected server error." };
}
