import { redirect } from "next/navigation";
import { AdminNav } from "@/components/admin/AdminNav";
import { SettingsManager } from "@/features/admin/SettingsManager";
import { requireAdmin } from "@/lib/auth/require-admin";
import { getAdminEventSettings } from "@/server/admin/event.service";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  let admin;
  try {
    admin = await requireAdmin();
  } catch {
    redirect("/admin/login");
  }

  const settings = await getAdminEventSettings();

  return (
    <>
      <AdminNav adminEmail={admin.email} />
      <main>
        <SettingsManager initialSettings={settings} />
      </main>
    </>
  );
}
