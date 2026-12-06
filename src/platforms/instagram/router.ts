// src/platforms/instagram/router.ts
import { IGContext } from "./context.ts";
import { getOrganizationByIGPageId } from "../../db/organization.repository.ts";
import { getEventTypesByOrganization } from "../../db/event_type.repository.ts";
import { getSchedulesByOrganization, getScheduleRules, getScheduleExceptions } from "../../db/schedule.repository.ts";
import { getEventsByOrganization } from "../../db/event.repository.ts";
import dayjs from "dayjs";
import { getAvailableDaysV2, getAvailableSlotsV2 } from "../../core/utils/booking_v2.ts";
import { createAppointmentV2 } from "../../features/customer/booking/services/booking.service.ts";

/**
 * The main entry point for Instagram Webhook events.
 * Similar to Telegraf's bot.use() or Composer.
 */
export const handleIGEvent = async (ctx: IGContext) => {
  console.log(`[Instagram Router] Processing event for ${ctx.from.id}. Step: ${ctx.session.step || 'None'}`);

  // Fetch the Organization linked to this IG Page
  const org = await getOrganizationByIGPageId("default_page");
  if (!org) {
    await ctx.reply("⚠️ System is currently unconfigured. No Organization found.");
    return;
  }

  // Handle Quick Replies / Postbacks (Equivalent to ctx.action)
  if (ctx.callbackQuery) {
    const payload = ctx.callbackQuery.data;
    
    if (payload === "BOOK_APPOINTMENT") {
      const eventTypes = await getEventTypesByOrganization(org.id);
      
      if (eventTypes.length === 0) {
        await ctx.reply("Sorry, there are no services available at the moment.");
        return;
      }
      
      // Enforce Meta's 13 button limit
      const buttons = eventTypes.slice(0, 13).map(et => ({
        title: et.name,
        payload: `BOOK_SVC_${et.id}`
      }));

      await ctx.replyWithKeyboard("Please select a service you'd like to book:", buttons);
      return;
    }

    if (payload.startsWith("BOOK_SVC_")) {
      const svcId = payload.replace("BOOK_SVC_", "");
      ctx.session = { ...ctx.session, step: "select_date", serviceId: svcId } as any;

      const schedules = await getSchedulesByOrganization(org.id);
      const rules = schedules.length > 0 ? await getScheduleRules(schedules[0].id) : [];
      const startStr = dayjs().format("YYYY-MM-DD");
      const endStr = dayjs().add(30, "day").format("YYYY-MM-DD");
      const exceptions = await getScheduleExceptions(org.id, startStr, endStr);
      const days = getAvailableDaysV2(rules as any, exceptions as any, 0, false);

      if (days.length === 0) {
        await ctx.reply("Sorry, no available dates found for this service.");
        return;
      }

      const buttons = days.slice(0, 13).map((d) => ({
        title: d.label,
        payload: `BOOK_DATE_${d.date}`
      }));
      await ctx.replyWithKeyboard("📅 Please select a date:", buttons);
      return;
    }

    if (payload.startsWith("BOOK_DATE_")) {
      const date = payload.replace("BOOK_DATE_", "");
      ctx.session = { ...ctx.session, step: "select_time", date } as any;

      const schedules = await getSchedulesByOrganization(org.id);
      const rules = schedules.length > 0 ? await getScheduleRules(schedules[0].id) : [];
      const exceptions = await getScheduleExceptions(org.id, date, date);
      const eventTypes = await getEventTypesByOrganization(org.id);
      const svc = eventTypes.find((et) => et.id === (ctx.session as any).serviceId);
      const duration = svc?.duration_minutes || 30;
      const existingEvents = await getEventsByOrganization(org.id, date, date);

      const slots = getAvailableSlotsV2(date, rules as any, exceptions as any, duration, existingEvents as any, false);
      if (slots.length === 0) {
        await ctx.reply("Sorry, no available time slots on this date. Please choose another date.");
        return;
      }

      const buttons = slots.slice(0, 13).map((t) => ({
        title: t,
        payload: `BOOK_TIME_${t}`
      }));
      await ctx.replyWithKeyboard(`⏰ Available times for ${date}:`, buttons);
      return;
    }

    if (payload.startsWith("BOOK_TIME_")) {
      const time = payload.replace("BOOK_TIME_", "");
      const svcId = (ctx.session as any).serviceId;
      const date = (ctx.session as any).date;
      if (!svcId || !date) {
        await ctx.reply("⚠️ Session expired. Please type 'hi' to start over.");
        return;
      }

      await createAppointmentV2(org.id, svcId, Number(ctx.from.id) || 0, (ctx.from as any).name || "Instagram User", date, time);
      ctx.session = { step: "confirmed" };
      await ctx.reply(`✅ Your booking is confirmed for ${date} at ${time}!`);
      return;
    }

    if (payload === "HELP_PAYLOAD") {
      await ctx.reply("ℹ️ This is the V2 Event-Driven Booking Bot. Type 'hi' to start over.");
      return;
    }

    await ctx.reply(`You triggered an unknown action: ${payload}`);
    return;
  }

  // Handle Standard Text Messages (Equivalent to ctx.on('text'))
  if (ctx.message?.text) {
    const text = ctx.message.text;
    
    if (text === "/start" || text.toLowerCase() === "hi" || text.toLowerCase() === "سلام") {
      ctx.session = { step: "onboarding" };
      await ctx.replyWithKeyboard(`👋 Welcome to ${org.name}! What would you like to do?`, [
        { title: "🚀 Book Appointment", payload: "BOOK_APPOINTMENT" },
        { title: "ℹ️ Help", payload: "HELP_PAYLOAD" }
      ]);
      return;
    }

    await ctx.reply(`You said: ${text}\nType 'hi' to start.`);
  }
};
