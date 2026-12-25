import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { COOKIE_ACTIVIDAD } from "@/lib/auth/inactividad";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const supabase = await createClient();
  await supabase.auth.signOut();
  (await cookies()).delete({ name: COOKIE_ACTIVIDAD, path: "/panel" });
  return NextResponse.redirect(new URL("/panel/acceso", request.url), 303);
}
