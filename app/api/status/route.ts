import { NextResponse } from "next/server";
import { hasKey, MODEL } from "@/lib/openrouter";

export async function GET() {
  return NextResponse.json({ live: hasKey(), model: MODEL });
}
