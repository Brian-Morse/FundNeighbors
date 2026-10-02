import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";

// Safe, lightweight JWT verification that does NOT touch the database client
const key = new TextEncoder().encode(process.env.AUTH_KEY);

async function isSessionValid(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  try {
    await jwtVerify(token, key, { algorithms: ["HS256"] });
    return true; // The signature is valid, meaning the user is authenticated
  } catch (e) {
    return false; // Token is expired or tampered with
  }
}

export async function proxy(request: NextRequest) {
  const sessionToken = request.cookies.get("session")?.value;
  const isValid = await isSessionValid(sessionToken);

  if (!isValid) {
    const redirectResponse = NextResponse.redirect(
      new URL("/login", request.url)
    );
    redirectResponse.headers.set(
      "Cache-Control",
      "no-store, no-cache, must-revalidate, proxy-revalidate"
    );
    redirectResponse.headers.set("Pragma", "no-cache");
    redirectResponse.headers.set("Expires", "0");
    return redirectResponse;
  }

  const response = NextResponse.next();
  response.headers.set(
    "Cache-Control",
    "no-store, no-cache, must-revalidate, proxy-revalidate"
  );
  response.headers.set("Pragma", "no-cache");
  response.headers.set("Expires", "0");

  return response;
}

export const config = {
  matcher: [
    "/addevent/:path*",
    "/addlocation/:path*",
    "/addgroup/:path*",
    "/addorganization/:path*",
    "/user/:path*",
  ],
};
