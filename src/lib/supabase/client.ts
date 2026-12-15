"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Browser Supabase client (session kept in cookies so server code can read it later).
 * Only the public URL and the publishable/anon key are used here — they are safe in the
 * browser because every table is protected by Row Level Security.
 */
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(url && key);

let client: SupabaseClient | null = null;

export function supabase(): SupabaseClient {
  if (!isSupabaseConfigured) throw new Error("Supabase is not configured (.env.local)");
  client ??= createBrowserClient(url!, key!);
  return client;
}

/** Show the Google button only after Google login is set up in the Supabase dashboard. */
export const googleLoginEnabled = process.env.NEXT_PUBLIC_AUTH_GOOGLE === "true";
