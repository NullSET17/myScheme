import { NextResponse } from "next/server";

export async function GET() {
  const aiKeyPresent = Boolean(process.env.GEMINI_API_KEY?.trim());
  const supabasePresent = Boolean(
    process.env.SUPABASE_URL?.trim() &&
      process.env.SUPABASE_ANON_KEY?.trim()
  );

  return NextResponse.json(
    {
      status: "ok",
      timestamp: new Date().toISOString(),
      readiness: {
        aiKeyPresent,
        supabasePresent,
      },
    },
    { status: 200 }
  );
}
