import { redirect } from "next/navigation";
import { AdminNav } from "@/components/admin/AdminNav";
import { RequestsManager } from "@/features/admin/RequestsManager";
import { requireAdmin } from "@/lib/auth/require-admin";
import { listAdminRequests } from "@/server/admin/requests.service";
import { listAdminTracks } from "@/server/admin/tracks.service";

export const dynamic = "force-dynamic";

export default async function AdminRequestsPage() {
  let admin;
  try {
    admin = await requireAdmin();
  } catch {
    redirect("/admin/login");
  }

  const [requestsPage, tracksPage] = await Promise.all([
    listAdminRequests({ status: "pending", page: 1, pageSize: 50 }),
    listAdminTracks({ page: 1, pageSize: 100 }),
  ]);

  return (
    <>
      <AdminNav adminEmail={admin.email} />
      <main>
        <RequestsManager
          initialRequests={requestsPage.items}
          initialTracks={tracksPage.items}
        />
      </main>
    </>
  );
}
