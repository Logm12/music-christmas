import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth/require-admin";

export const dynamic = "force-dynamic";

export default async function AdminIndexPage() {
  try {
    await requireAdmin();
    redirect("/admin/yeu-cau");
  } catch {
    redirect("/admin/login");
  }
}
