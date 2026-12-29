import { NextResponse } from "next/server";
import { ZodError } from "zod";

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(message: string, statusCode = 400, code = "BAD_REQUEST", details?: unknown) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export function toErrorResponse(err: unknown): NextResponse {
  if (err instanceof AppError) {
    return NextResponse.json(
      {
        error: err.message,
        message: err.message,
        code: err.code,
        ...(err.details !== undefined ? { details: err.details } : {}),
      },
      { status: err.statusCode }
    );
  }

  if (err instanceof ZodError) {
    return NextResponse.json(
      {
        error: "Validation failed",
        message: "Validation failed",
        code: "VALIDATION_ERROR",
        issues: err.issues,
      },
      { status: 422 }
    );
  }

  if (err instanceof Error && err.message.toLowerCase().includes("already exists")) {
    return NextResponse.json(
      { error: err.message, message: err.message, code: "CONFLICT" },
      { status: 409 }
    );
  }

  console.error("[EMS Error]", err);
  return NextResponse.json(
    {
      error: "Internal server error",
      message: "Internal server error",
      code: "INTERNAL_ERROR",
    },
    { status: 500 }
  );
}
