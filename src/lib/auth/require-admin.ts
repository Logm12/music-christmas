import "server-only";
import { createServerAuthClient, createServiceRoleClient } from "@/lib/supabase/server";
import type { AdminMemberRow } from "@/lib/supabase/database.types";
import { AppError } from "@/server/errors";

export interface VerifiedAdmin {
  userId: string;
  email: string | null;
  displayName: string | null;
}

/**
 * Verifies authenticated Supabase user AND active membership in `admin_members`
 * on every single admin operation or server page render.
 */
export async function requireAdmin(): Promise<VerifiedAdmin> {
  const authClient = await createServerAuthClient();
  const {
    data: { user },
    error: authError,
  } = await authClient.auth.getUser();

  if (authError || !user) {
    throw new AppError(401, "UNAUTHORIZED", "Phiên đăng nhập BTC không hợp lệ hoặc đã hết hạn.");
  }

  const serviceClient = createServiceRoleClient();
  const { data: member, error: memberError } = await serviceClient
    .from("admin_members")
    .select("user_id, display_name, active")
    .eq("user_id", user.id)
    .maybeSingle<Pick<AdminMemberRow, "user_id" | "display_name" | "active">>();

  if (memberError || !member || !member.active) {
    throw new AppError(403, "FORBIDDEN", "Tài khoản không có quyền quản trị BTC.");
  }

  return {
    userId: user.id,
    email: user.email ?? null,
    displayName: member.display_name ?? null,
  };
}
