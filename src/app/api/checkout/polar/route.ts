import { NextResponse } from "next/server";
import { publicOrigin } from "@/server/auth";

export function GET(request: Request): Response {
  return NextResponse.redirect(`${publicOrigin(request)}/`);
}
