import { AdminHymnTable } from "@/features/admin/hymns/admin-hymn-table";
import { ImportExportCard } from "@/features/admin/hymns/import-export-card";

export default function AdminPage() {
  return (
    <div className="space-y-6">
      <ImportExportCard />
      <AdminHymnTable />
    </div>
  );
}
