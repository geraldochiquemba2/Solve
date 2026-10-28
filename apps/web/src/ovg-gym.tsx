import { useOVGGymHealth, useOVGGymStatus, useSyncOVGGym, useListOVGGymCustomers } from "@/hooks/use-api";
import { PageHeader } from "@/components/layout/page-header";
import { Section } from "@/components/layout/section";
import { Metric } from "@/components/metric";
import { RefreshCw } from "lucide-react";

export default function OVGGymPage() {
  const health = useOVGGymHealth();
  const status = useOVGGymStatus();
  const sync = useSyncOVGGym();
  const customers = useListOVGGymCustomers();
  const h = health.data?.data;
  const s = status.data?.data;
  const list = customers.data?.data || [];
  return (
    <>
      <PageHeader
        eyebrow="Ecossistema · Ginásio"
        title="OVG Gym"
        subtitle="Dados puxados diretamente do OVG (separados do CRM)."
        action={
          <button className="btn-primary" onClick={() => sync.mutate()} disabled={sync.isPending}>
            <RefreshCw size={14} className={sync.isPending ? "animate-spin" : ""} />
            {sync.isPending ? "A sincronizar…" : "Sincronizar tudo"}
          </button>
        }
      />
      <div className="grid-4" style={{ marginBottom: ".8rem" }}>
        <Metric label="Estado" value={health.isLoading ? "-" : h?.connected ? "Ligado" : "Desligado"} note={h?.message || "-"} />
        <Metric label="Clientes" value={status.isLoading ? "-" : String(s?.customers ?? list.length)} note="BD separada" />
        <Metric label="Última sync" value={status.isLoading || !s?.lastSync ? "-" : new Date(s.lastSync.startedAt).toLocaleString("pt-PT")} note={s?.lastSync?.status || "-"} />
        <Metric label="Criados/Atualizados" value={s?.lastSync ? `${s.lastSync.createdCount ?? 0}/${s.lastSync.updatedCount ?? 0}` : "-"} note="Última sync" />
      </div>
      <Section title="Clientes OVG" note={`${list.length} registos`}>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Nº</th>
                <th>Nome</th>
                <th>Estado</th>
                <th>Contacto</th>
                <th>NIF</th>
                <th>Última entrada</th>
                <th>Clube</th>
                <th>Sincronizado</th>
              </tr>
            </thead>
            <tbody>
              {list.map((c: any) => (
                <tr key={c.id}>
                  <td>{c.ovgCustomerNumber}</td>
                  <td style={{ fontWeight: 600 }}>{c.name}</td>
                  <td>{c.status || "-"}</td>
                  <td>
                    <div style={{ fontSize: ".72rem" }}>{c.mobileNumber || "-"}</div>
                    <div style={{ fontSize: ".65rem", color: "hsl(var(--muted-foreground))" }}>{c.email || "-"}</div>
                  </td>
                  <td>{c.nif || "-"}</td>
                  <td>{c.lastEntry ? new Date(c.lastEntry).toLocaleString("pt-PT") : "-"}</td>
                  <td>{c.clubCod || "-"}</td>
                  <td style={{ fontSize: ".68rem" }}>{c.syncedAt ? new Date(c.syncedAt).toLocaleString("pt-PT") : "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
    </>
  );
}
