import { NextResponse } from "next/server";
import { AppError } from "./errors";

export function handleError(error: unknown) {
    if (error instanceof AppError) {
        return NextResponse.json(
            { error: error.message, code: error.code },
            { status: error.status },
        );
    }
    console.error("Unhandled API error:", error);
    if (process.env.NODE_ENV !== "production") {
        return NextResponse.json(
            {
                error: (error as Error).message,
                stack: (error as Error).stack,
            },
            { status: 500 },
        );
    }
    return NextResponse.json(
        { error: "Terjadi kesalahan server" },
        { status: 500 },
    );
}