import { connection, NextResponse, type NextRequest } from "next/server";
import { getUser, isAdmin } from "@/server/auth";
import { formatEmailsCsv, formatEmailsTxt, getAdminUserEmails } from "@/server/service";

/** Admin-only export of registered user emails as CSV (default) or plain text (?format=txt). */
export async function GET(request: NextRequest) {
  await connection();
  const user = await getUser({ strict: true });
  if (!isAdmin(user)) {
    return new NextResponse(null, { status: 404, headers: { "Cache-Control": "no-store" } });
  }

  const format = request.nextUrl.searchParams.get("format") === "txt" ? "txt" : "csv";
  const users = await getAdminUserEmails();
  const body = format === "txt" ? formatEmailsTxt(users) : formatEmailsCsv(users);
  const date = new Date().toISOString().slice(0, 10);

  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": format === "txt" ? "text/plain; charset=utf-8" : "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="user-emails-${date}.${format}"`,
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow",
      "X-Export-Count": String(users.length),
    },
  });
}
