import { describe, it, expect, vi, beforeEach } from "vitest";
import { setBreakHours, removeBreak } from "./settings.service.ts";
import { getOrganizationByAdminTelegramId } from "../../../../db/user.repository.ts";
import { AppDataSource } from "../../../../db/orm.config.ts";

vi.mock("../../../../db/user.repository.ts", () => ({
  updateDeposit: vi.fn(),
  getOrganizationByAdminTelegramId: vi.fn(),
}));

vi.mock("../../../../db/orm.config.ts", () => ({
  AppDataSource: {
    query: vi.fn(),
  },
}));

describe("settings.service - break hours", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("setBreakHours updates schedule_rules when organization exists", async () => {
    (getOrganizationByAdminTelegramId as any).mockResolvedValue({ id: "org-1" });
    (AppDataSource.query as any).mockResolvedValue([]);

    await setBreakHours(12345, "13:00", "14:00");

    expect(getOrganizationByAdminTelegramId).toHaveBeenCalledWith(12345);
    expect(AppDataSource.query).toHaveBeenCalledWith(
      expect.stringContaining("SET break_start = $1, break_end = $2"),
      ["13:00:00", "14:00:00", "org-1"]
    );
  });

  it("setBreakHours does nothing when organization is not found", async () => {
    (getOrganizationByAdminTelegramId as any).mockResolvedValue(null);

    await setBreakHours(12345, "13:00", "14:00");

    expect(AppDataSource.query).not.toHaveBeenCalled();
  });

  it("removeBreak clears break_start and break_end when organization exists", async () => {
    (getOrganizationByAdminTelegramId as any).mockResolvedValue({ id: "org-1" });
    (AppDataSource.query as any).mockResolvedValue([]);

    await removeBreak(12345);

    expect(AppDataSource.query).toHaveBeenCalledWith(
      expect.stringContaining("SET break_start = NULL, break_end = NULL"),
      ["org-1"]
    );
  });
});
