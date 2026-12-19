import { NextResponse } from "next/server";

export function GET() {
  return NextResponse.json({
    status: "ok",
    service: "convertkit",
    version: "1.0.0",
    block: "F",
  });
}
