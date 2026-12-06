// src/features/manager/settings/services/settings.service.ts
import { updateDeposit, getOrganizationByAdminTelegramId } from "../../../../db/user.repository.ts";
import { AppDataSource } from "../../../../db/orm.config.ts";

export const setWorkHours = async (telegramId: number, start: string, end: string) => {
  const org = await getOrganizationByAdminTelegramId(telegramId);
  if (!org) return;
  await AppDataSource.query(`
    UPDATE schedule_rules sr
    SET start_time = $1, end_time = $2
    FROM schedules s
    WHERE sr.schedule_id = s.id AND s.organization_id = $3
  `, [start + ':00', end + ':00', org.id]);
};

export const setBreakHours = async (telegramId: number, start: string, end: string) => {
  const org = await getOrganizationByAdminTelegramId(telegramId);
  if (!org) return;
  await AppDataSource.query(`
    UPDATE schedule_rules sr
    SET break_start = $1, break_end = $2
    FROM schedules s
    WHERE sr.schedule_id = s.id AND s.organization_id = $3
  `, [start + ':00', end + ':00', org.id]);
};

export const removeBreak = async (telegramId: number) => {
  const org = await getOrganizationByAdminTelegramId(telegramId);
  if (!org) return;
  await AppDataSource.query(`
    UPDATE schedule_rules sr
    SET break_start = NULL, break_end = NULL
    FROM schedules s
    WHERE sr.schedule_id = s.id AND s.organization_id = $1
  `, [org.id]);
};

export const setDeposit = async (telegramId: number, amount: number) => {
  await updateDeposit(telegramId, amount);
};
