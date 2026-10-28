import { db } from "@workspace/db";
import { ovgCustomersTable, ovgSyncLogTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { ovgClient } from "./ovg-client";
import { logger } from "./logger";

let isSyncing = false;

export async function syncOVGAll() {
  if (isSyncing) {
    throw new Error("Sincronização OVG já em curso");
  }
  isSyncing = true;
  const started = new Date();
  let receivedCustomers = 0;
  let createdCustomers = 0;
  let updatedCustomers = 0;
  let errorCount = 0;
  const errors: string[] = [];

  try {
    logger.info("OVG: Iniciando pull completo...");
    
    const membersRes = await ovgClient.getMembers();

    if (membersRes.success && Array.isArray(membersRes.data)) {
      receivedCustomers = membersRes.data.length;
      for (const m of membersRes.data) {
        try {
          const ovgNum = String(m.customer_number);
          const existing = await db.query.ovgCustomersTable.findFirst({
            where: eq(ovgCustomersTable.ovgCustomerNumber, ovgNum),
          });
          const entryDate = m.entry_date && m.entry_date !== "0000-00-00" ? new Date(m.entry_date) : null;
          const lastEntry = m.last_entry && m.last_entry !== "0000-00-00 00:00:00" ? new Date(m.last_entry) : null;
          const birthDate = m.birth_date && m.birth_date !== "0000-00-00" ? new Date(m.birth_date) : null;
          
          // try to get detailed data
          let detailed: any = null;
          try {
            const token = (ovgClient as any).token?.token;
            if (token) {
              const r = await fetch(`https://samorafitstudio.onvirtualgym.com/CustomerDataDetailed/${ovgNum}`, {
                headers: { Authorization: `Bearer ${token}` },
              });
              const j = await r.json();
              detailed = j;
            }
          } catch {}
          
          const merged = { ...m, ...(detailed?.personal_data?.[0] || {}) };
          
          if (existing) {
            await db.update(ovgCustomersTable).set({
              name: merged.name || m.name,
              status: merged.status || m.status,
              sex: merged.sex || m.sex,
              birthDate: merged.birth_date && merged.birth_date !== "0000-00-00" ? new Date(merged.birth_date) : birthDate,
              entryDate: merged.entry_date && merged.entry_date !== "0000-00-00" ? new Date(merged.entry_date) : entryDate,
              lastEntry,
              job: merged.job || m.job || null,
              nif: merged.nif || m.nif || null,
              mobileNumber: merged.mobile_number || m.mobile_number || null,
              email: merged.email || m.email || null,
              city: merged.city || m.city || null,
              country: merged.country || m.country || null,
              rfidCod: merged.rfid_cod || m.rfid_cod || null,
              clubCod: merged.club_cod || m.club_cod || m.club || null,
              raw: { base: m, detailed, merged },
              syncedAt: new Date(),
              updatedAt: new Date(),
            }).where(eq(ovgCustomersTable.id, existing.id));
            updatedCustomers++;
          } else {
            await db.insert(ovgCustomersTable).values({
              ovgCustomerNumber: ovgNum,
              name: merged.name || m.name,
              status: merged.status || m.status,
              sex: merged.sex || m.sex,
              birthDate: merged.birth_date && merged.birth_date !== "0000-00-00" ? new Date(merged.birth_date) : birthDate,
              entryDate: merged.entry_date && merged.entry_date !== "0000-00-00" ? new Date(merged.entry_date) : entryDate,
              lastEntry,
              job: merged.job || m.job || null,
              nif: merged.nif || m.nif || null,
              mobileNumber: merged.mobile_number || m.mobile_number || null,
              email: merged.email || m.email || null,
              city: merged.city || m.city || null,
              country: merged.country || m.country || null,
              rfidCod: merged.rfid_cod || m.rfid_cod || null,
              clubCod: merged.club_cod || m.club_cod || m.club || null,
              raw: { base: m, detailed, merged },
            });
            createdCustomers++;
          }
        } catch (err: any) {
          errorCount++;
          errors.push(`Cliente ${m.name}: ${err.message}`);
        }
      }
    } else if (!membersRes.success) {
      errorCount++;
      errors.push(`Membros: ${membersRes.error}`);
    }

    const status = errorCount > 0 ? "partial" : "ok";
    await db.insert(ovgSyncLogTable).values({
      event: "pull_all",
      receivedCount: receivedCustomers,
      createdCount: createdCustomers,
      updatedCount: updatedCustomers,
      errorCount,
      status,
      message: errors.length ? errors.slice(0, 10).join("; ") : null,
      startedAt: started,
      finishedAt: new Date(),
    });

    logger.info({ receivedCustomers, createdCustomers, updatedCustomers }, "OVG: Pull completo finalizado");
    return { receivedCustomers, createdCustomers, updatedCustomers, errorCount, errors };
  } catch (err: any) {
    logger.error({ err }, "OVG: Erro no pull completo");
    await db.insert(ovgSyncLogTable).values({
      event: "pull_all",
      receivedCount: receivedCustomers,
      createdCount: createdCustomers,
      updatedCount: updatedCustomers,
      errorCount: errorCount + 1,
      status: "error",
      message: err.message,
      startedAt: started,
      finishedAt: new Date(),
    });
    throw err;
  } finally {
    isSyncing = false;
  }
}

export async function getOVGStatus() {
  const [customers, lastLog] = await Promise.all([
    db.$count(ovgCustomersTable),
    db.query.ovgSyncLogTable.findFirst({
      orderBy: (t: any, { desc }: any) => [desc(t.startedAt)],
    }),
  ]);
  return { customers, lastSync: lastLog || null };
}
