/**
 * Supabase project settings, safe to import from server and browser code.
 * Only the public URL and the publishable/anon key — both are meant to be public;
 * Row Level Security and the database functions decide what they can read.
 */
export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
export const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);
