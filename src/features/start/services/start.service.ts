// src/features/start/services/start.service.ts
import {
  getOrCreateUser,
  addCustomerSalon,
  getUserById,
} from "../../../db/user.repository.ts";

export const getSalonOwner = async (userId: number) => {
  return await getUserById(String(userId));
};

export const processStartPayload = async (
  telegramId: number,
  payload: string
) => {
  await getOrCreateUser(telegramId);
  const ownerId = parseInt(payload, 10);
  if (!isNaN(ownerId)) {
    await addCustomerSalon(telegramId, String(ownerId));
  }
};

export const ensureUserExists = async (telegramId: number) => {
  await getOrCreateUser(telegramId);
};
