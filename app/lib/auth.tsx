"use server";

import db from "./db";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";

export interface User {
  email: string;
  phone: string;
  name: string;
  id: number;
}

const key = new TextEncoder().encode(process.env.AUTH_KEY);

async function encode(payload: any) {
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("2h") // Good practice: Add an expiration time
    .sign(key);
}

async function decode(token: string) {
  try {
    const { payload } = await jwtVerify(token, key, { algorithms: ["HS256"] });
    return payload as unknown as User;
  } catch (e) {
    return null;
  }
}

export async function login(formData: FormData) {
  const email = formData.get("email")?.toString().toLowerCase().trim();
  const password = formData.get("password")?.toString();

  if (!email || !password) {
    return { success: false, message: "Missing email or password" };
  }

  try {
    const [rows]: [any[], any] = await db
      .promise()
      .execute(
        "SELECT User_Name, User_ID, Phone, Validated FROM `Users` WHERE Email = ? AND PW = sha2(?,512)",
        [email, password]
      );

    if (rows.length > 0) {
      if (!rows[0].Validated) {
        return { success: false, message: "Please validate your email" };
      }

      const user = {
        email: email,
        phone: rows[0].Phone,
        name: rows[0].User_Name,
        id: rows[0].User_ID,
      };

      const session = await encode(user);
      
      (await cookies()).set("session", session, { 
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/"
      });

      return { success: true, message: "Login successful" };
    } else {
      return { success: false, message: "Invalid email or password" };
    }
  } catch (error) {
    return { success: false, message: "An unexpected database error occurred" };
  }
}

export async function logout() {
  (await cookies()).delete("session");
}

export async function getSession() {
  const session = (await cookies()).get("session")?.value;
  if (session) {
    return await decode(session);
  } else {
    return null;
  }
}

export async function signup(formData: FormData) {
  const firstName = formData.get("firstName")?.toString().trim();
  const lastName = formData.get("lastName")?.toString().trim();
  const email = formData.get("email")?.toString().toLowerCase().trim();
  const phone = formData.get("phone")?.toString().trim();
  const password = formData.get("password")?.toString();

  if (!firstName || !lastName || !email || !password) {
    return { success: false, message: "Missing required fields" };
  }

  try {
    // Check if email already exists before inserting
    const emailExists = await checkRepeatEmail(email);
    if (emailExists) {
      return { success: false, message: "Email is already registered" };
    }

    await db
      .promise()
      .execute(
        "INSERT INTO `Users` (User_Name, Email, PW, Phone, Send_Validation_Email) VALUES (?, ?, sha2(?,512), ?, 'y')",
        [`${firstName} ${lastName}`, email, password, phone || ""]
      );

    return { success: true, message: "Registration successful! Please check your email to validate your account." };
  } catch (error) {
    return { success: false, message: "Registration failed. Please try again later." };
  }
}

export async function checkRepeatEmail(email: string | undefined) {
  if (!email) return false;
  const [rows]: [any[], any] = await db
    .promise()
    .execute("SELECT User_ID FROM `Users` WHERE Email = ?", [email]); // Optimized: Only select ID, not *
  return rows.length > 0;
}
