import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { NextRequest } from "next/server";

const secretKey = process.env.JWT_SECRET || "fallback-secret-do-not-use-in-production";
const key = new TextEncoder().encode(secretKey);

export async function encrypt(payload: any) {
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("24h") // 1 day session
    .sign(key);
}

export async function decrypt(input: string): Promise<any> {
  try {
    const { payload } = await jwtVerify(input, key, {
      algorithms: ["HS256"],
    });
    return payload;
  } catch (error) {
    return null;
  }
}

export async function setSessionCookie(userId: string) {
  const expires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 1 day
  const session = await encrypt({ userId, expires });

  cookies().set("session", session, {
    expires,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  });
}

export function clearSessionCookie() {
  cookies().set("session", "", {
    expires: new Date(0),
    httpOnly: true,
    path: "/",
  });
}

// For Server Components and Route Handlers
export async function getSessionUser() {
  const sessionCookie = cookies().get("session")?.value;
  if (!sessionCookie) return null;
  
  const payload = await decrypt(sessionCookie);
  if (!payload || !payload.userId) return null;
  
  return { id: payload.userId as string };
}

// For Middleware (Request-based cookie extraction)
export async function getSessionFromRequest(req: NextRequest) {
  const sessionCookie = req.cookies.get("session")?.value;
  if (!sessionCookie) return null;
  
  const payload = await decrypt(sessionCookie);
  if (!payload || !payload.userId) return null;
  
  return { id: payload.userId as string };
}
