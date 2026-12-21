import { NextResponse } from "next/server";
import { ZodError } from "zod";

export class AppError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status = 400, code?: string) {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.code = code;
  }
}

interface MysqlLikeError {
  code?: string;
  errno?: number;
  sqlMessage?: string;
}

export function handleApiError(err: unknown) {
  if (err instanceof AppError) {
    return NextResponse.json(
      { error: err.message, code: err.code },
      { status: err.status }
    );
  }

  if (err instanceof ZodError) {
    const first = err.issues[0];
    const message = first
      ? `${first.path.join(".") ? first.path.join(".") + ": " : ""}${first.message}`
      : "Invalid request data.";
    return NextResponse.json(
      { error: message, issues: err.issues },
      { status: 400 }
    );
  }

  const dbErr = err as MysqlLikeError;
  if (dbErr?.code === "ER_DUP_ENTRY") {
    return NextResponse.json(
      { error: "A record with this unique value already exists." },
      { status: 409 }
    );
  }
  if (dbErr?.code === "ER_ROW_IS_REFERENCED_2" || dbErr?.code === "ER_ROW_IS_REFERENCED") {
    return NextResponse.json(
      { error: "Cannot delete this record because other records depend on it." },
      { status: 409 }
    );
  }
  if (dbErr?.code === "ER_NO_REFERENCED_ROW_2" || dbErr?.code === "ER_NO_REFERENCED_ROW") {
    return NextResponse.json(
      { error: "Referenced record does not exist." },
      { status: 400 }
    );
  }
  if (dbErr?.code === "ECONNREFUSED" || dbErr?.code === "ER_ACCESS_DENIED_ERROR") {
    return NextResponse.json(
      {
        error:
          "Database connection failed. Please verify your MySQL server and .env.local credentials.",
        code: dbErr.code,
      },
      { status: 503 }
    );
  }

  console.error("[API Error]", err);
  return NextResponse.json(
    { error: "An unexpected server error occurred." },
    { status: 500 }
  );
}
