"use client";

import { useSyncExternalStore } from "react";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import type { AdminState } from "@/types/admin";
import type { AdminBackend } from "./backend";
import { demoBackend } from "./demo-backend";
import { supabaseBackend } from "./supabase-backend";

/**
 * The admin panel's data source: the real database when Supabase keys are set
 * in .env.local, otherwise the in-browser demo data.
 */
export const backend: AdminBackend = isSupabaseConfigured ? supabaseBackend : demoBackend;
export const isDemo = backend.mode === "demo";
export { demoBackend, supabaseBackend };
export { ActionError, type ArticleDraft, type RegistrationInput } from "./backend";

/** Admin data, or null during server render / while loading. */
export function useAdminState(): AdminState | null {
  return useSyncExternalStore(backend.subscribe, backend.getSnapshot, () => null);
}
