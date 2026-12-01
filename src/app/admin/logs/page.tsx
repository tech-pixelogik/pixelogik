import { getAuditLogs } from "@/lib/cms/auditLogger";
import LogsManager from "./LogsManager";
import { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Activity & Database Logs | Pixelogik Admin",
  description: "Audit trail of all database modifications and page updates across the CMS.",
};

export default async function AdminLogsPage() {
  const initialLogs = await getAuditLogs(200);

  return (
    <div className="max-w-6xl mx-auto space-y-8 font-dm-sans animate-in fade-in duration-500 pb-16">
      <LogsManager initialLogs={initialLogs} />
    </div>
  );
}
