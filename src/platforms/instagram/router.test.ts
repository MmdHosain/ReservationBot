import { describe, it, expect, vi, beforeEach } from "vitest";
import { handleIGEvent } from "./router.ts";
import { getOrganizationByIGPageId } from "../../db/organization.repository.ts";
import { getEventTypesByOrganization } from "../../db/event_type.repository.ts";
import { getSchedulesByOrganization, getScheduleRules, getScheduleExceptions } from "../../db/schedule.repository.ts";
import { getEventsByOrganization } from "../../db/event.repository.ts";
import { getAvailableDaysV2, getAvailableSlotsV2 } from "../../core/utils/booking_v2.ts";
import { createAppointmentV2 } from "../../features/customer/booking/services/booking.service.ts";

vi.mock("../../db/organization.repository.ts", () => ({
  getOrganizationByIGPageId: vi.fn(),
}));
vi.mock("../../db/event_type.repository.ts", () => ({
  getEventTypesByOrganization: vi.fn(),
}));
vi.mock("../../db/schedule.repository.ts", () => ({
  getSchedulesByOrganization: vi.fn(),
  getScheduleRules: vi.fn(),
  getScheduleExceptions: vi.fn(),
}));
vi.mock("../../db/event.repository.ts", () => ({
  getEventsByOrganization: vi.fn(),
}));
vi.mock("../../core/utils/booking_v2.ts", () => ({
  getAvailableDaysV2: vi.fn(),
  getAvailableSlotsV2: vi.fn(),
}));
vi.mock("../../features/customer/booking/services/booking.service.ts", () => ({
  createAppointmentV2: vi.fn(),
}));

const createMockCtx = (data: string, session: any = {}) => ({
  from: { id: "ig-user-1", name: "Test User" },
  session,
  callbackQuery: { data },
  reply: vi.fn(),
  replyWithKeyboard: vi.fn(),
});

describe("Instagram router V2 booking flow", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (getOrganizationByIGPageId as any).mockResolvedValue({ id: "org-1", name: "Test Salon" });
    (getSchedulesByOrganization as any).mockResolvedValue([{ id: "sched-1" }]);
    (getScheduleRules as any).mockResolvedValue([]);
    (getScheduleExceptions as any).mockResolvedValue([]);
  });

  it("handles BOOK_SVC_ by returning available dates", async () => {
    (getAvailableDaysV2 as any).mockReturnValue([
      { date: "2026-12-10", label: "2026-12-10" },
      { date: "2026-12-11", label: "2026-12-11" },
    ]);
    const ctx = createMockCtx("BOOK_SVC_svc-1");

    await handleIGEvent(ctx as any);

    expect(ctx.session.serviceId).toBe("svc-1");
    expect(ctx.replyWithKeyboard).toHaveBeenCalledWith(
      expect.stringContaining("select a date"),
      [
        { title: "2026-12-10", payload: "BOOK_DATE_2026-12-10" },
        { title: "2026-12-11", payload: "BOOK_DATE_2026-12-11" },
      ]
    );
  });

  it("handles BOOK_DATE_ by returning available time slots", async () => {
    (getEventTypesByOrganization as any).mockResolvedValue([{ id: "svc-1", duration_minutes: 45 }]);
    (getEventsByOrganization as any).mockResolvedValue([]);
    (getAvailableSlotsV2 as any).mockReturnValue(["10:00", "11:00"]);
    const ctx = createMockCtx("BOOK_DATE_2026-12-10", { serviceId: "svc-1" });

    await handleIGEvent(ctx as any);

    expect(ctx.session.date).toBe("2026-12-10");
    expect(ctx.replyWithKeyboard).toHaveBeenCalledWith(
      expect.stringContaining("2026-12-10"),
      [
        { title: "10:00", payload: "BOOK_TIME_10:00" },
        { title: "11:00", payload: "BOOK_TIME_11:00" },
      ]
    );
  });

  it("handles BOOK_TIME_ by creating appointment and confirming", async () => {
    (createAppointmentV2 as any).mockResolvedValue({ id: "ev-1" });
    const ctx = createMockCtx("BOOK_TIME_10:00", { serviceId: "svc-1", date: "2026-12-10" });

    await handleIGEvent(ctx as any);

    expect(createAppointmentV2).toHaveBeenCalledWith("org-1", "svc-1", 0, "Test User", "2026-12-10", "10:00");
    expect(ctx.reply).toHaveBeenCalledWith(expect.stringContaining("confirmed for 2026-12-10 at 10:00"));
  });
});
