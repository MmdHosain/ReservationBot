# Reservation Bot — MVP Completion Plan

**Overall MVP Progress:** ~75% (Core architecture, DB entities/repositories, Bale/Telegram/Instagram adapters, and 18 unit tests exist; TypeScript compilation & 3 MVP feature gaps remain).  
**Remaining Work Completed in This Session:** 0% (Only `.swarm/` was created; no `src/` files modified yet).

---

## 1. Fix TypeScript Compilation Errors (`npx tsc --noEmit`) — ~0%
`npm test` (Vitest: 4 files, 18 tests) currently passes, but `npx tsc --noEmit` fails (`exit_code=2`, ~60s runtime) due to V1 → V2 migration mismatches:

- [ ] [`src/db/entities/v1/index.ts`](file:///c:/Dev/reservation_bot/src/db/entities/v1/index.ts): Replace `@PrimaryGeneratedColumn("int")` with `@PrimaryGeneratedColumn()` (8 occurrences).
- [ ] [`src/core/types.ts`](file:///c:/Dev/reservation_bot/src/core/types.ts), [`src/core/stage.ts`](file:///c:/Dev/reservation_bot/src/core/stage.ts), [`src/core/middlewares/context.middleware.ts`](file:///c:/Dev/reservation_bot/src/core/middlewares/context.middleware.ts), [`src/core/middlewares/subscription.guard.ts`](file:///c:/Dev/reservation_bot/src/core/middlewares/subscription.guard.ts), [`src/core/handlers.ts`](file:///c:/Dev/reservation_bot/src/core/handlers.ts):
  - Align `MyContext` with Telegraf `SceneContext` constraint.
  - Cast/validate `BusinessCategory` in `context.middleware.ts`.
  - Align `User` vs `Organization` fields (`onboarded_at`, `subscription_expires_at`, `salon_name`) and `Transaction` `user_id` type (`number` vs `string`).
- [ ] [`src/core/utils/booking_v2.test.ts`](file:///c:/Dev/reservation_bot/src/core/utils/booking_v2.test.ts): Add `reminded_24h` and `reminded_2h` to `Event` mock objects (lines 72, 98).
- [ ] [`src/features/admin/controllers/admin.controller.ts`](file:///c:/Dev/reservation_bot/src/features/admin/controllers/admin.controller.ts): Add null guard for `number | null` (lines 70, 81).
- [ ] [`src/features/customer/booking/controllers/booking.controller.ts`](file:///c:/Dev/reservation_bot/src/features/customer/booking/controllers/booking.controller.ts): Align `ScheduleRule` entity vs `src/db/types.ts` `ScheduleRule` (`schedule_id`) and `boolean | undefined`.
- [ ] [`src/features/customer/reservations/controllers/reservations.controller.ts`](file:///c:/Dev/reservation_bot/src/features/customer/reservations/controllers/reservations.controller.ts) & [`views/reservations.view.ts`](file:///c:/Dev/reservation_bot/src/features/customer/reservations/views/reservations.view.ts): Fix `number` vs `string` and `"shamsi" | "miladi"` type.
- [ ] [`src/features/customer/salons/controllers/salons.controller.ts`](file:///c:/Dev/reservation_bot/src/features/customer/salons/controllers/salons.controller.ts): Fix `number` vs `string` (lines 40, 82).
- [ ] [`src/features/manager/dashboard/controllers/dashboard.controller.ts`](file:///c:/Dev/reservation_bot/src/features/manager/dashboard/controllers/dashboard.controller.ts), [`services/dashboard.service.ts`](file:///c:/Dev/reservation_bot/src/features/manager/dashboard/services/dashboard.service.ts), [`views/dashboard.view.ts`](file:///c:/Dev/reservation_bot/src/features/manager/dashboard/views/dashboard.view.ts): Add `businessCategory` to `DashboardContext`, align `User` properties and `number` vs `string`.
- [ ] [`src/features/manager/inbox/inbox.scene.ts`](file:///c:/Dev/reservation_bot/src/features/manager/inbox/inbox.scene.ts) & [`repositories/inbox.repository.ts`](file:///c:/Dev/reservation_bot/src/features/manager/inbox/repositories/inbox.repository.ts): Add null checks on `salon` and fix `number | null` vs `string | number`.
- [ ] [`src/features/manager/onboarding/controllers/onboarding.controller.ts`](file:///c:/Dev/reservation_bot/src/features/manager/onboarding/controllers/onboarding.controller.ts) & [`services/onboarding.service.ts`](file:///c:/Dev/reservation_bot/src/features/manager/onboarding/services/onboarding.service.ts): Align `User` properties and `number` vs `string`.
- [ ] [`src/features/start/controllers/start.controller.ts`](file:///c:/Dev/reservation_bot/src/features/start/controllers/start.controller.ts) & [`services/start.service.ts`](file:///c:/Dev/reservation_bot/src/features/start/services/start.service.ts): Align `User` properties, `number | null`, and `number` vs `string`.

---

## 2. Complete Remaining MVP Features — ~0%
- [ ] **Break Hours Settings** ([`src/features/manager/settings/services/settings.service.ts`](file:///c:/Dev/reservation_bot/src/features/manager/settings/services/settings.service.ts)): Implement `setBreakHours(telegramId, start, end)` and `removeBreak(telegramId)` (currently empty `// Stub for Phase 1 Migration` functions).
- [ ] **Instagram V2 Booking Flow** ([`src/platforms/instagram/router.ts`](file:///c:/Dev/reservation_bot/src/platforms/instagram/router.ts)): Complete `BOOK_SVC_` → available dates → available time slots → booking/event confirmation using existing repositories and `booking_v2` utilities.
- [ ] **Cron & Telegram Wiring** ([`src/core/cron.ts`](file:///c:/Dev/reservation_bot/src/core/cron.ts), [`src/platforms/telegram/index.ts`](file:///c:/Dev/reservation_bot/src/platforms/telegram/index.ts)): Wire `startCronJobs` cleanly for Telegram as well as Bale without duplicate intervals when multiple platforms are enabled.

---

## 3. Verification & Unit Tests — ~0%
- [ ] Add Vitest unit tests for `settings.service.ts` (break hours) and `platforms/instagram/router.ts` (booking flow), mocking TypeORM/DB repositories cleanly.
- [ ] Verify `npx tsc --noEmit` exits `0` (use `timeout_seconds=120`).
- [ ] Verify `npm test` passes all existing (18) + new tests with exit `0`.

---

## Execution Workflow (2-Agent `agency-swarm`)
1. **Team:** `--team "engineering-backend-architect,testing-reality-checker"` (`--max-qa-rounds 2`).
2. **Models:**
   - Use **FreeLLMAPI** (`http://127.0.0.1:31415/v1`) for `engineering-backend-architect` (fast multi-step edits) and **Browser AI** (`http://127.0.0.1:31416/v1`, `aistudio-browser` with a non-exhausted model in AI Studio) for `testing-reality-checker` via `--browser-agents testing-reality-checker` — or run both on whichever endpoint is active.
3. **Batching (to keep `browser-tool` & `tsc` fast and loop-free):**
   - **Batch 1:** Fix TypeScript errors in `src/db/entities/v1/index.ts`, `src/core/*`, `src/features/admin/*`, `src/features/customer/*` (read max 3–4 files per step, edit immediately, run `npx tsc --noEmit` with `timeout_seconds=120` only at the end).
   - **Batch 2:** Fix remaining TypeScript errors in `src/features/manager/*` & `src/features/start/*`, then verify `npx tsc --noEmit` exits `0`.
   - **Batch 3:** Implement `setBreakHours`/`removeBreak` (`settings.service.ts`), Instagram V2 booking flow (`platforms/instagram/router.ts`), `cron.ts`/`telegram` wiring, and add Vitest unit tests; verify `npx tsc --noEmit` and `npm test` both exit `0`.

---

## Notes for Next Chat (Tools Status)
- `browser-tool` (`http://127.0.0.1:31416/v1`, `aistudio-browser`) was fixed and tested (`11/11` tests passing), but `Gemini 4 Hydrogen` hit its daily quota in AI Studio — switch model in AI Studio or start **FreeLLMAPI** (`http://127.0.0.1:31415/v1`) before running `agency-swarm`.
- Run `agency-swarm` in small, focused batches (3–4 files per step, no `tsc_errors.txt` redirection) to avoid AI Studio `textarea.fill` timeouts or repetition loops.
