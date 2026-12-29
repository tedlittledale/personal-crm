import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { users, people } from "@/db/schema";
import { and, asc, eq, isNotNull } from "drizzle-orm";

// GET /api/birthdays - Every contact with a birthday, for other apps of the
// user's own (the family wall frame imports them). Authenticated with the
// user's API key, like /api/ingest. Returns only name and date: nothing else
// about the contact leaves the CRM.
export async function GET(req: NextRequest) {
  const apiKey = req.headers.get("x-api-key");
  if (!apiKey) {
    return NextResponse.json(
      { error: "Missing x-api-key header" },
      { status: 401 }
    );
  }

  const [user] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.apiKey, apiKey));

  if (!user) {
    return NextResponse.json({ error: "Invalid API key" }, { status: 401 });
  }

  const rows = await db
    .select({
      id: people.id,
      name: people.name,
      month: people.birthdayMonth,
      day: people.birthdayDay,
    })
    .from(people)
    .where(
      and(
        eq(people.userId, user.id),
        isNotNull(people.birthdayMonth),
        isNotNull(people.birthdayDay)
      )
    )
    .orderBy(asc(people.birthdayMonth), asc(people.birthdayDay), asc(people.name));

  return NextResponse.json(
    { birthdays: rows },
    { headers: { "Cache-Control": "no-store" } }
  );
}
