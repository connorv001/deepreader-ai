import NextAuth from "next-auth";
import { authOptions } from "@/lib/auth";

const authHandler = NextAuth(authOptions);

// Proper App Router handler with context for NextAuth
// The context contains params with the nextauth array for dynamic routes
export async function GET(
  req: Request,
  context: { params: { nextauth: string[] } }
) {
  return authHandler(req, context);
}

export async function POST(
  req: Request,
  context: { params: { nextauth: string[] } }
) {
  return authHandler(req, context);
}
