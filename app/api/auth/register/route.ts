import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { dbConnect } from "@/lib/mongodb";
import User from "@/lib/models/User";
import { setSessionCookie } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const { email, password } = await req.json();

    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
    }

    await dbConnect();

    // Check if user already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return NextResponse.json({ error: "Email already in use" }, { status: 409 });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Create user
    const user = await User.create({
      email: email.toLowerCase(),
      passwordHash,
      creditsLimit: 10,
    });

    // Sign in user automatically
    await setSessionCookie(user._id.toString());

    return NextResponse.json({ 
      success: true, 
      user: { id: user._id, email: user.email } 
    }, { status: 201 });

  } catch (error: any) {
    return NextResponse.json({ error: "Failed to create account" }, { status: 500 });
  }
}
