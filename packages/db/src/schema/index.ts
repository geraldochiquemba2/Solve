      import { pgTable, uuid, text, varchar, integer, decimal, boolean, timestamp, date, jsonb, pgEnum, unique, index } from "drizzle-orm/pg-core";
import { relations, sql } from "drizzle-orm";

export const userRoleEnum = pgEnum("user_role", ["administrador", "gestor", "comercial", "financeiro", "operacional"]);
export const leadStatusEnum = pgEnum("lead_status", ["novo_lead", "contacto", "qualificado", "proposta", "negociacao", "convertido", "perdido"]);
export const customerStateEnum = pgEnum("customer_state", ["activo", "inactivo", "em_atraso", "suspenso"]);
export const paymentStatusEnum = pgEnum("payment_status", ["pendente", "confirmado", "rejeitado", "reembolsado", "em_atraso", "expirado"]);
export const integrationStatusEnum = pgEnum("integration_status", ["operacional", "atencao", "erro", "inativo"]);
export const planPeriodicityEnum = pgEnum("plan_periodicity", ["mensal", "trimestral", "semestral", "anual"]);
export const webhookStatusEnum = pgEnum("webhook_status", ["pendente", "entregue", "falha", "reprocessado"]);
export const automationStatusEnum = pgEnum("automation_status", ["activo", "inactivo"]);
export const promoTypeEnum = pgEnum("promo_type", ["percent", "fixed"]);

export const usersTable = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: userRoleEnum("role").notNull().default("comercial"),
  avatar: varchar("avatar", { length: 255 }),
  phone: varchar("phone", { length: 50 }),
  active: boolean("active").notNull().default(true),
  lastLoginAt: timestamp("last_login_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const leadsTable = pgTable("leads", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: varchar("code", { length: 20 }).notNull().unique(),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }),
  phone: varchar("phone", { length: 50 }),
  company: varchar("company", { length: 255 }),
  source: varchar("source", { length: 100 }),
  status: leadStatusEnum("status").notNull().default("novo_lead"),
  owner_id: uuid("owner_id").references(() => usersTable.id),
  estimatedValue: integer("estimated_value"),
  notes: text("notes"),
  ovgId: varchar("ovg_id", { length: 100 }),
  externalId: varchar("external_id", { length: 100 }),
  convertedAt: timestamp("converted_at"),
  whatsapp: varchar("whatsapp", { length: 50 }),
  produtoInteresse: varchar("produto_interesse", { length: 255 }),
  proximoContato: date("proximo_contato"),
  // Data do %Q%ltimo contacto. %    a fonte %Q%nica do que o gestor l%    em "%   ltimo
  // contacto": nasce do hist%%rico (registo de contactos) mas passa a ser
  // edit%   vel no calend%   rio, sem inventar um contacto que n%   o aconteceu.
  ultimoContatoAt: date("ultimo_contato_at"),
  motivoPerda: varchar("motivo_perda", { length: 255 }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const leadContactsTable = pgTable("lead_contacts", {
  id: uuid("id").primaryKey().defaultRandom(),
  leadId: uuid("lead_id").notNull().references(() => leadsTable.id, { onDelete: "cascade" }),
  staffId: uuid("staff_id").references(() => usersTable.id, { onDelete: "set null" }),
  staffName: varchar("staff_name", { length: 255 }),
  canal: varchar("canal", { length: 20 }).notNull(),
  resultado: varchar("resultado", { length: 50 }).notNull(),
  proximoPasso: varchar("proximo_passo", { length: 50 }),
  proximoContato: date("proximo_contato"),
  observacao: text("observacao"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Uma pessoa pode demonstrar interesse em v%   rias campanhas sem ser outros clientes:
// a lead %    %Q%nica (identificada por email/whatsapp/telefone) e cada campanha/interesse
// novo que volta da mesma pessoa %    registado aqui, preservando o hist%%rico.
// `leads.source` continua a ser a campanha principal (a primeira). N%   o apagar leads:
// mover entre campanhas/estados nunca remove o rasto.
export const leadCampaignsTable = pgTable(
  "lead_campaigns",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    leadId: uuid("lead_id").notNull().references(() => leadsTable.id, { onDelete: "cascade" }),
    source: varchar("source", { length: 100 }).notNull(),
    produtoInteresse: varchar("produto_interesse", { length: 255 }),
    externalId: varchar("external_id", { length: 100 }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [unique().on(t.leadId, t.source)],
);

// Avisos internos da equipa (sino do CRM). Uma linha por destinat%   rio: assim
// cada pessoa marca a sua como lida sem afectar os restantes. `leadId` amarra o
// aviso %    lead para o clique abrir a ficha certa.
export const notificationsTable = pgTable(
  "notifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
    type: varchar("type", { length: 50 }).notNull(),
    title: varchar("title", { length: 200 }).notNull(),
    body: text("body"),
    leadId: uuid("lead_id").references(() => leadsTable.id, { onDelete: "cascade" }),
    readAt: timestamp("read_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [
    index("notifications_user_created_idx").on(t.userId, t.createdAt),
    index("notifications_unread_idx").on(t.userId).where(sql`${t.readAt} IS NULL`),
  ],
);

export const customersTable = pgTable("customers", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: varchar("code", { length: 20 }).notNull().unique(),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }),
  phone: varchar("phone", { length: 50 }),
  company: varchar("company", { length: 255 }),
  nif: varchar("nif", { length: 50 }),
  gender: varchar("gender", { length: 20 }),
  birthDate: timestamp("birth_date"),
  state: customerStateEnum("state").notNull().default("activo"),
  ovgId: varchar("ovg_id", { length: 100 }),
  cademiId: varchar("cademi_id", { length: 100 }),
  whatsappPhone: varchar("whatsapp_phone", { length: 50 }),
  leadId: uuid("lead_id").references(() => leadsTable.id),
  joinedAt: timestamp("joined_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const plansTable = pgTable("plans", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  price: integer("price").notNull(),
  periodicity: planPeriodicityEnum("periodicity").notNull().default("mensal"),
  duration: integer("duration"),
  active: boolean("active").notNull().default(true),
  ovgPlanId: varchar("ovg_plan_id", { length: 100 }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const subscriptionsTable = pgTable("subscriptions", {
  id: uuid("id").primaryKey().defaultRandom(),
  customerId: uuid("customer_id").notNull().references(() => customersTable.id),
  planId: uuid("plan_id").notNull().references(() => plansTable.id),
  startDate: timestamp("start_date").notNull(),
  endDate: timestamp("end_date"),
  active: boolean("active").notNull().default(true),
  ovgSynced: boolean("ovg_synced").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const paymentsTable = pgTable("payments", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: varchar("code", { length: 50 }).notNull().unique(),
  customerId: uuid("customer_id").notNull().references(() => customersTable.id),
  subscriptionId: uuid("subscription_id").references(() => subscriptionsTable.id),
  amount: integer("amount").notNull(),
  method: varchar("method", { length: 50 }),
  status: paymentStatusEnum("status").notNull().default("pendente"),
  referenceCode: varchar("reference_code", { length: 100 }),
  entity: varchar("entity", { length: 50 }),
  ekwanzaCode: varchar("ekwanza_code", { length: 100 }),
  ekwanzaOperationCode: varchar("ekwanza_operation_code", { length: 100 }),
  paidAt: timestamp("paid_at"),
  reconciledAt: timestamp("reconciled_at"),
  expiresAt: timestamp("expires_at"),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const accessTable = pgTable("access", {
  id: uuid("id").primaryKey().defaultRandom(),
  customerId: uuid("customer_id").notNull().references(() => customersTable.id),
  platform: varchar("platform", { length: 50 }).notNull(),
  status: varchar("status", { length: 50 }).notNull(),
  ovgAccessId: varchar("ovg_access_id", { length: 100 }),
  cademiAccessId: varchar("cademi_access_id", { length: 100 }),
  activatedAt: timestamp("activated_at"),
  expiresAt: timestamp("expires_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const checkinsTable = pgTable("checkins", {
  id: uuid("id").primaryKey().defaultRandom(),
  customerId: uuid("customer_id").notNull().references(() => customersTable.id),
  location: varchar("location", { length: 255 }),
  ovgCheckinId: varchar("ovg_checkin_id", { length: 100 }),
  checkedInAt: timestamp("checked_in_at").notNull().defaultNow(),
});

export const coursesTable = pgTable("courses", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: varchar("name", { length: 255 }).notNull(),
  cademiCourseId: varchar("cademi_course_id", { length: 100 }),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const customerCoursesTable = pgTable("customer_courses", {
  id: uuid("id").primaryKey().defaultRandom(),
  customerId: uuid("customer_id").notNull().references(() => customersTable.id),
  courseId: uuid("course_id").notNull().references(() => coursesTable.id),
  enrolledAt: timestamp("enrolled_at").notNull().defaultNow(),
  completedAt: timestamp("completed_at"),
});

export const integrationsTable = pgTable("integrations", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: varchar("name", { length: 100 }).notNull().unique(),
  status: integrationStatusEnum("status").notNull().default("inativo"),
  config: jsonb("config"),
  lastSyncAt: timestamp("last_sync_at"),
  errorCount: integer("error_count").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const webhooksTable = pgTable("webhooks", {
  id: uuid("id").primaryKey().defaultRandom(),
  url: varchar("url", { length: 500 }).notNull(),
  event: varchar("event", { length: 100 }).notNull(),
  active: boolean("active").notNull().default(true),
  secret: varchar("secret", { length: 255 }),
  lastTriggeredAt: timestamp("last_triggered_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const webhookDeliveriesTable = pgTable("webhook_deliveries", {
  id: uuid("id").primaryKey().defaultRandom(),
  webhookId: uuid("webhook_id").notNull().references(() => webhooksTable.id),
  event: varchar("event", { length: 100 }).notNull(),
  payload: jsonb("payload"),
  status: webhookStatusEnum("status").notNull().default("pendente"),
  responseCode: integer("response_code"),
  attempts: integer("attempts").notNull().default(0),
  nextRetryAt: timestamp("next_retry_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const automationsTable = pgTable("automations", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: varchar("name", { length: 255 }).notNull(),
  trigger: varchar("trigger", { length: 100 }).notNull(),
  action: text("action").notNull(),
  active: boolean("active").notNull().default(true),
  runCount: integer("run_count").notNull().default(0),
  lastRunAt: timestamp("last_run_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const auditLogsTable = pgTable("audit_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  actor: varchar("actor", { length: 255 }).notNull(),
  actorId: uuid("actor_id"),
  action: varchar("action", { length: 255 }).notNull(),
  entity: varchar("entity", { length: 100 }),
  entityId: uuid("entity_id"),
  details: jsonb("details"),
  ipAddress: varchar("ip_address", { length: 50 }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const settingsTable = pgTable("settings", {
  id: uuid("id").primaryKey().defaultRandom(),
  key: varchar("key", { length: 255 }).notNull().unique(),
  value: jsonb("value"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const apiKeysTable = pgTable("api_keys", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: varchar("name", { length: 255 }).notNull(),
  key: varchar("key", { length: 255 }).notNull().unique(),
  userId: uuid("user_id").references(() => usersTable.id),
  active: boolean("active").notNull().default(true),
  lastUsedAt: timestamp("last_used_at"),
  expiresAt: timestamp("expires_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

//                             Solve Access: logs de acesso sincronizados da catraca                                                                                                                                                                            
export const solveAccessLogsTable = pgTable("solve_access_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  remoteId: integer("remote_id").notNull().unique(),
  customerId: integer("customer_id").notNull(),
  customerName: varchar("customer_name", { length: 255 }),
  accessDate: varchar("access_date", { length: 10 }).notNull(),
  accessTime: varchar("access_time", { length: 20 }).notNull(),
  accessType: varchar("access_type", { length: 20 }).notNull(),
  result: varchar("result", { length: 20 }).notNull(),
  reason: text("reason"),
  syncedAt: timestamp("synced_at").notNull().defaultNow(),
});

//                             Portal do Cliente: OTPs de login via WhatsApp                                                                                                                                                                                                                                           
export const portalOtpsTable = pgTable("portal_otps", {
  id: uuid("id").primaryKey().defaultRandom(),
  phone: varchar("phone", { length: 50 }).notNull(),
  codeHash: text("code_hash").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  attempts: integer("attempts").notNull().default(0),
  consumed: boolean("consumed").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

//                             Relations                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 
export const paymentsRelations = relations(paymentsTable, ({ one }) => ({
  customer: one(customersTable, {
    fields: [paymentsTable.customerId],
    references: [customersTable.id],
  }),
}));

export const customersRelations = relations(customersTable, ({ many }) => ({
  payments: many(paymentsTable),
}));

export const leadsRelations = relations(leadsTable, ({ many }) => ({
  contacts: many(leadContactsTable),
  campaigns: many(leadCampaignsTable),
}));

export const leadCampaignsRelations = relations(leadCampaignsTable, ({ one }) => ({
  lead: one(leadsTable, {
    fields: [leadCampaignsTable.leadId],
    references: [leadsTable.id],
  }),
}));


export const promoCodesTable = pgTable("promo_codes", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: varchar("code", { length: 50 }).notNull().unique(),
  type: promoTypeEnum("type").notNull().default("percent"),
  value: integer("value").notNull(),
  minAmount: integer("min_amount"),
  maxDiscount: integer("max_discount"),
  appliesTo: varchar("applies_to", { length: 20 }).notNull().default("all"),
  planIds: jsonb("plan_ids").$type<string[]>(),
  usageLimit: integer("usage_limit"),
  usedCount: integer("used_count").notNull().default(0),
  perUser: boolean("per_user").notNull().default(true),
  active: boolean("active").notNull().default(true),
  startsAt: timestamp("starts_at"),
  expiresAt: timestamp("expires_at"),
  createdBy: uuid("created_by").references(() => usersTable.id),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// `userKey` %    a identidade est%   vel do utilizador que usou o c%%digo
// (email normalizado > telefone normalizado). %    por aqui que se garante o uso
// %Q%nico por utilizador           `email`/`phone` ficam como evid%   ncia leg%   vel.
export const promoUsagesTable = pgTable("promo_usages", {
  id: uuid("id").primaryKey().defaultRandom(),
  promoId: uuid("promo_id").notNull().references(() => promoCodesTable.id, { onDelete: "cascade" }),
  userId: uuid("user_id").references(() => usersTable.id),
  customerId: uuid("customer_id").references(() => customersTable.id),
  userKey: varchar("user_key", { length: 255 }),
  email: varchar("email", { length: 255 }),
  phone: varchar("phone", { length: 50 }),
  paymentCode: varchar("payment_code", { length: 50 }),
  amountBefore: integer("amount_before"),
  amountAfter: integer("amount_after"),
  discountApplied: integer("discount_applied"),
  usedAt: timestamp("used_at").notNull().defaultNow(),
}, (t) => [
  index("idx_promo_usages_promo_id").on(t.promoId),
  index("idx_promo_usages_email_phone").on(t.email, t.phone),
  index("idx_promo_usages_user_key").on(t.promoId, t.userKey),
]);

// %%% OVG (One Virtual Gym) - M   dulo separado do gin   sio %%%%%%%%%%%%%%%%%%%%%%
export const ovgCustomersTable = pgTable("ovg_customers", {
  id: uuid("id").primaryKey().defaultRandom(),
  ovgCustomerNumber: varchar("ovg_customer_number", { length: 100 }).notNull().unique(),
  uniqueId: varchar("unique_id", { length: 100 }),
  name: varchar("name", { length: 255 }).notNull(),
  status: varchar("status", { length: 50 }),
  sex: varchar("sex", { length: 10 }),
  birthDate: timestamp("birth_date"),
  entryDate: timestamp("entry_date"),
  lastEntry: timestamp("last_entry"),
  job: varchar("job", { length: 255 }),
  nif: varchar("nif", { length: 50 }),
  mobileNumber: varchar("mobile_number", { length: 50 }),
  email: varchar("email", { length: 255 }),
  city: varchar("city", { length: 100 }),
  country: varchar("country", { length: 100 }),
  rfidCod: varchar("rfid_cod", { length: 100 }),
  clubCod: varchar("club_cod", { length: 50 }),
  crmCustomerId: uuid("crm_customer_id").references(() => customersTable.id, { onDelete: "set null" }),
  raw: jsonb("raw"),
  syncedAt: timestamp("synced_at").notNull().defaultNow(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (t) => [
  index("ovg_customers_name_idx").on(t.name),
  index("ovg_customers_phone_idx").on(t.mobileNumber),
  index("ovg_customers_nif_idx").on(t.nif),
  index("ovg_customers_status_idx").on(t.status),
]);

export const ovgLeadsTable = pgTable("ovg_leads", {
  id: uuid("id").primaryKey().defaultRandom(),
  ovgLeadNumber: varchar("ovg_lead_number", { length: 100 }).notNull().unique(),
  uniqueId: varchar("unique_id", { length: 100 }),
  name: varchar("name", { length: 255 }).notNull(),
  sex: varchar("sex", { length: 10 }),
  birthDate: timestamp("birth_date"),
  entryDate: timestamp("entry_date"),
  job: varchar("job", { length: 255 }),
  nif: varchar("nif", { length: 50 }),
  mobileNumber: varchar("mobile_number", { length: 50 }),
  email: varchar("email", { length: 255 }),
  city: varchar("city", { length: 100 }),
  country: varchar("country", { length: 100 }),
  clubCod: varchar("club_cod", { length: 50 }),
  captionLeadUrl: text("caption_lead_url"),
  raw: jsonb("raw"),
  syncedAt: timestamp("synced_at").notNull().defaultNow(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (t) => [
  index("ovg_leads_name_idx").on(t.name),
  index("ovg_leads_phone_idx").on(t.mobileNumber),
  index("ovg_leads_email_idx").on(t.email),
]);

export const ovgSyncLogTable = pgTable("ovg_sync_log", {
  id: uuid("id").primaryKey().defaultRandom(),
  event: varchar("event", { length: 50 }).notNull(),
  receivedCount: integer("received_count").notNull().default(0),
  createdCount: integer("created_count").notNull().default(0),
  updatedCount: integer("updated_count").notNull().default(0),
  errorCount: integer("error_count").notNull().default(0),
  status: varchar("status", { length: 20 }).notNull().default("ok"),
  message: text("message"),
  startedAt: timestamp("started_at").notNull().defaultNow(),
  finishedAt: timestamp("finished_at"),
});
