import { redirect } from "next/navigation";
import { AdminNav } from "@/components/admin/AdminNav";
import { TracksManager } from "@/features/admin/TracksManager";
import { requireAdmin } from "@/lib/auth/require-admin";
import { listAdminTracks } from "@/server/admin/tracks.service";

export const dynamic = "force-dynamic";

export default async function AdminTracksPage() {
  let admin;
  try {
    admin = await requireAdmin();
  } catch {
    redirect("/admin/login");
  }

  const tracksPage = await listAdminTracks({ page: 1, pageSize: 100 });

  return (
    <>
      <AdminNav adminEmail={admin.email} />
      <main>
        <TracksManager initialTracks={tracksPage.items} />
      </main>
    </>
  );
}
