import type { FastifyInstance } from "fastify";
import { prisma } from "../lib/prisma.js";

// Public status checker for students who registered via the site.
// FINDABILITY FIRST: phone alone is enough (siblings sharing a phone
// return every matching registration as a list, UI lets the student pick).
// Read-only over existing data; schedule/teacher fields may be empty until
// the admin fills them in — the API reports them as null and the UI shows
// "هنوز اعلام نشده" instead of failing.

const WINDOW_MS = 60_000;
const MAX_REQ = 30;
const hits = new Map<string, number[]>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  arr.push(now);
  hits.set(ip, arr);
  if (hits.size > 5000) {
    for (const [k, v] of hits) if (!v.some((t) => now - t < WINDOW_MS)) hits.delete(k);
  }
  return arr.length > MAX_REQ;
}

function digitsOnly(val: unknown): string {
  if (typeof val !== "string") return "";
  return val
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[^\d]/g, "")
    .slice(0, 20);
}

type Match = {
  source: "registration";
  fullName: string;
  status: "new" | "enrolled" | "paid";
  semesterTitle: string;
  classCode: string;
  level: string;
  schedule: string | null; // human-readable days + time, or null if not set yet
  teacher: string | null;
  tuitionToman: number;
  paidToman: number;
  remainingToman: number;
  paymentStatus: "paid" | "partial" | "pending";
  nextAction: string;
};

function nextAction(m: { paymentStatus: string; remainingToman: number; schedule: string | null; teacher: string | null; status: string }): string {
  if (m.paymentStatus !== "paid") {
    return `برای نهایی‌شدن ثبت‌نام و حفظ جایگاه شما، مبلغ ${m.remainingToman.toLocaleString("fa-IR")} تومان باقیمانده را تسویه کنید.`;
  }
  if (m.schedule) {
    const teacher = m.teacher ? ` با مربی ${m.teacher}` : "";
    return `ثبت‌نام شما کامل است. کلاس شما ${m.schedule}${teacher} است.`;
  }
  return "ثبت‌نام شما کامل است. جزئیات کلاس (روز، ساعت و مربی) به‌زودی اعلام می‌شود.";
}

export async function registerPortalRoutes(app: FastifyInstance) {
  app.get("/public/student-status", async (req, reply) => {
    const ip = (req.headers["x-real-ip"] as string) || req.ip || "unknown";
    if (rateLimited(ip)) {
      return reply.code(429).send({ error: "rate_limited", message: "تعداد درخواست‌ها زیاد است. یک دقیقه دیگر دوباره تلاش کنید." });
    }
    const q = req.query as Record<string, unknown>;
    const nationalId = digitsOnly(q.nationalId);
    const phone = digitsOnly(q.phone);

    if (!phone && !nationalId) {
      return reply.code(400).send({ error: "invalid_input", message: "حداقل یکی از موارد کد ملی یا شماره موبایل الزامی است." });
    }

    const regs = await prisma.registration.findMany({
      where: {
        OR: [
          ...(nationalId ? [{ nationalId }] : []),
          ...(phone ? [{ phone }] : []),
        ],
      },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true, nationalId: true, phone: true, fullName: true,
        semesterId: true, termInterest: true, levelInterest: true,
        status: true, paidToman: true, paidAt: true, selectedTeacherId: true,
      },
    });

    // join semesters + teachers once
    const semesterIds = [...new Set(regs.map((r) => r.semesterId).filter(Boolean))] as string[];
    const semesters = semesterIds.length
      ? await prisma.semester.findMany({
          where: { id: { in: semesterIds } },
          select: { id: true, titleFa: true, classCode: true, priceToman: true, startTime: true, days: true, scheduleFa: true, teacherIds: true },
        })
      : [];
    const semMap = new Map(semesters.map((s) => [s.id, s]));

    const teacherIds = [...new Set([
      ...regs.map((r) => r.selectedTeacherId).filter(Boolean),
      ...semesters.flatMap((s) => s.teacherIds || []).filter(Boolean),
    ])];
    const teachers = teacherIds.length
      ? await prisma.teacher.findMany({ where: { id: { in: teacherIds } }, select: { id: true, nameFa: true } })
      : [];
    const teacherMap = new Map(teachers.map((t) => [t.id, t.nameFa]));

    const matches: Match[] = [];
    const seen = new Set<string>();
    for (const r of regs) {
      const byId = nationalId ? r.nationalId === nationalId : false;
      const byPhone = phone ? digitsOnly(r.phone).slice(-10) === phone.slice(-10) : false;
      if (!byId && !byPhone) continue;
      if (seen.has(r.id)) continue;
      seen.add(r.id);

      const sem = r.semesterId ? semMap.get(r.semesterId) : undefined;
      const tuition = sem?.priceToman ?? 0;
      const paid = r.paidToman ?? 0;
      const remaining = Math.max(0, tuition - paid);
      const paymentStatus: "paid" | "partial" | "pending" =
        paid > 0 || r.paidAt ? (remaining > 0 && tuition > 0 ? "partial" : "paid") : "pending";

      // schedule human-readable
      const days = (sem?.days || []).filter(Boolean);
      const time = (sem?.startTime || "").trim();
      const schedText = (sem?.scheduleFa || "").trim();
      let schedule: string | null = null;
      if (days.length || time || schedText) {
        const parts = [];
        if (days.length) parts.push(days.join(" و "));
        if (time) parts.push(`ساعت ${time}`);
        if (schedText) parts.push(schedText);
        schedule = parts.join("، ");
      }

      // teacher: selectedTeacherId first, else first of semester.teacherIds
      let teacher: string | null = null;
      if (r.selectedTeacherId && teacherMap.get(r.selectedTeacherId)) teacher = teacherMap.get(r.selectedTeacherId)!;
      else {
        const tid = (sem?.teacherIds || []).find((x) => teacherMap.get(x));
        if (tid) teacher = teacherMap.get(tid)!;
      }

      const enrollmentStatus: "new" | "enrolled" | "paid" =
        r.status === "enrolled" ? "enrolled" : paymentStatus === "paid" ? "paid" : "new";

      const rm: Omit<Match, "nextAction"> = {
        source: "registration",
        fullName: r.fullName,
        status: enrollmentStatus,
        semesterTitle: sem?.titleFa || r.termInterest || "—",
        classCode: sem?.classCode || "",
        level: r.levelInterest || "",
        schedule,
        teacher,
        tuitionToman: tuition,
        paidToman: paid,
        remainingToman: remaining,
        paymentStatus,
      };
      matches.push({ ...rm, nextAction: nextAction({ paymentStatus, remainingToman: remaining, schedule, teacher, status: enrollmentStatus }) });
    }

    if (matches.length === 0) return reply.code(404).send({ error: "not_found", message: "رکوردی با این مشخصات یافت نشد." });
    if (matches.length === 1) return { matches, ...matches[0] };
    return { matches, count: matches.length };
  });
}
