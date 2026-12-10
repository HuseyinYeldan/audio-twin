import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { publicOrigin, readAvatarUrl, safeNext } from "@/server/auth";
import { getRepo } from "@/server/repo";

/** Google OAuth lands here; exchange the code for a session cookie. */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const origin = publicOrigin(request);
  const code = searchParams.get("code");
  const next = safeNext(searchParams.get("next"));

  if (code) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const freshAvatar = readAvatarUrl(data.user?.user_metadata);
      if (data.user?.id && freshAvatar) {
        try {
          await getRepo().syncAvatarUrl(data.user.id, freshAvatar);
        } catch (syncError) {
          console.warn("Could not refresh stored Google avatar on sign-in:", syncError);
        }
      }
      return NextResponse.redirect(`${origin}${next}`);
    }
  }
  return NextResponse.redirect(`${origin}/signin?error=auth`);
}
