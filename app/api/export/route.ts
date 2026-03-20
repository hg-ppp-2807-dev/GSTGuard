// app/api/export/route.ts
// Returns a CSV of the authenticated user's analysis records.
// No invoice content — metadata only.

import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { dbConnect } from "@/lib/mongodb";
import AnalysisRecord from "@/lib/models/AnalysisRecord";
import { recordsToCsvWithSummary } from "@/lib/export";
import { AnalysisRecord as AnalysisRecordType } from "@/types";

export async function GET(req: NextRequest) {
  // ── Auth ──────────────────────────────────────────────────────────────────
  const sessionUser = await getSessionUser();

  if (!sessionUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // ── Fetch records (metadata only) from MongoDB ────────────────────────────
  await dbConnect();
  
  try {
    const rawRecords = await AnalysisRecord.find({ userId: sessionUser.id })
      .sort({ processed_at: -1 })
      .limit(1000)
      .lean();

    if (!rawRecords || rawRecords.length === 0) {
      return NextResponse.json({ error: "No records to export" }, { status: 404 });
    }

    // Map Mongoose _id to id string for the CSV builder
    const records = rawRecords.map(doc => ({
      ...doc,
      id: doc._id.toString(),
      user_id: doc.userId.toString()
    })) as unknown as AnalysisRecordType[];

    // ── Generate CSV in-memory ─────────────────────────────────────────────────
    const csv = recordsToCsvWithSummary(records);

    const d = new Date();
    const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
    const filename = `gstguard_export_${stamp}.csv`;

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type":        "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control":       "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });

  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch records" }, { status: 500 });
  }
}
