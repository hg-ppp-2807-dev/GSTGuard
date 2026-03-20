import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { dbConnect } from "@/lib/mongodb";
import User from "@/lib/models/User";
import { ProfileUpdateSchema } from "@/lib/validations";
import { validateGSTIN } from "@/lib/gst-rules";

// ── GET /api/profile ──────────────────────────────────────────────────────────
export async function GET() {
  const sessionUser = await getSessionUser();

  if (!sessionUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await dbConnect();
  const profile = await User.findById(sessionUser.id).select("-passwordHash");

  if (!profile) {
    return NextResponse.json({ error: "Profile not found" }, { status: 404 });
  }

  // Format to match expected frontend structure originally returned by Supabase
  const mappedProfile = {
    id: profile._id.toString(),
    email: profile.email,
    full_name: profile.fullName,
    gstin: profile.gstin,
    business_name: profile.businessName,
    credits_used: profile.creditsUsed,
    credits_limit: profile.creditsLimit,
    plan: profile.plan,
    created_at: profile.createdAt,
  };

  return NextResponse.json({ success: true, data: mappedProfile });
}

// ── PATCH /api/profile ────────────────────────────────────────────────────────
export async function PATCH(req: NextRequest) {
  const sessionUser = await getSessionUser();

  if (!sessionUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = ProfileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    const msg = parsed.error.issues[0]?.message ?? "Validation failed";
    return NextResponse.json({ error: msg }, { status: 422 });
  }

  const updates = parsed.data;

  // Validate GSTIN if provided
  if (updates.gstin && updates.gstin.length > 0) {
    const { valid, errors } = validateGSTIN(updates.gstin);
    if (!valid) {
      return NextResponse.json(
        { error: `Invalid GSTIN: ${errors.join("; ")}` },
        { status: 422 }
      );
    }
  }

  await dbConnect();
  
  const mappedUpdates: any = {};
  if (updates.full_name !== undefined) mappedUpdates.fullName = updates.full_name;
  if (updates.business_name !== undefined) mappedUpdates.businessName = updates.business_name;
  if (updates.gstin !== undefined) mappedUpdates.gstin = updates.gstin || "";

  const updatedUser = await User.findByIdAndUpdate(sessionUser.id, mappedUpdates, { new: true });

  if (!updatedUser) {
    return NextResponse.json({ error: "Update failed" }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
