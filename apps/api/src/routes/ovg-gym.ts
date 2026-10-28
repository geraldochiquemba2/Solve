import { Router } from "express";
import { db } from "@workspace/db";
import { ovgCustomersTable, ovgSyncLogTable } from "@workspace/db/schema";
import { authenticate, authorize } from "../middlewares/auth";
import { ovgClient } from "../lib/ovg-client";
import { syncOVGAll, getOVGStatus } from "../lib/ovg-sync-new";
import { desc } from "drizzle-orm";

const router = Router();

router.get("/ovg-gym/health", authenticate, authorize("administrador", "gestor"), async (_req, res, next) => {
  try {
    const health = await ovgClient.checkHealth();
    res.json({ data: health });
  } catch (err) {
    next(err);
  }
});

router.get("/ovg-gym/status", authenticate, authorize("administrador", "gestor"), async (_req, res, next) => {
  try {
    const status = await getOVGStatus();
    res.json({ data: status });
  } catch (err) {
    next(err);
  }
});

router.post("/ovg-gym/sync", authenticate, authorize("administrador", "gestor"), async (_req, res, next) => {
  try {
    const result = await syncOVGAll();
    res.json({ ok: true, data: result });
  } catch (err) {
    next(err);
  }
});

router.get("/ovg-gym/customers", authenticate, authorize("administrador", "gestor"), async (req, res, next) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 500, 2000);
    const rows = await db.select().from(ovgCustomersTable).orderBy(desc(ovgCustomersTable.syncedAt)).limit(limit);
    res.json({ data: rows, total: rows.length });
  } catch (err) {
    next(err);
  }
});

router.get("/ovg-gym/sync-log", authenticate, authorize("administrador", "gestor"), async (_req, res, next) => {
  try {
    const rows = await db.select().from(ovgSyncLogTable).orderBy(desc(ovgSyncLogTable.startedAt)).limit(50);
    res.json({ data: rows });
  } catch (err) {
    next(err);
  }
});

export default router;
