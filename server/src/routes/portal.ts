import type { FastifyInstance } from "fastify";
import { prisma } from "../lib/prisma.js";

// Public student status lookup — FINDABILITY FIRST.
// Students often don't know exactly what they registered with, so every
// signal is a fallback: phone alone, student code alone, nationalId alone.
// A phone shared by siblings returns ALL matching students as a list and
// the UI lets the student pick their own name.

const WINDOW_MS = 60_000;
const MAX_REQ = 30; // generous: roster lookups are cheap and students retry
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

// Match a phone flexibly: compare the last 10 digits so numbers stored
// without the leading 0 (or with +98) still match the entered mobile.
function phoneMatches(phone: string, phones: string[]): boolean {
  if (!phone) return false;
  const tail = phone.slice(-10);
  return phones.some((p) => digitsOnly(p).slice(-10) === tail);
}

function rosterStatus(t: { tuitionToman: number; remainingToman: number }): "paid" | "partial" | "pending" {
  return t.remainingToman <= 0 ? "paid" : t.remainingToman < t.tuitionToman ? "partial" : "pending";
}

type Match = {
  source: "roster" | "registration";
  fullName: string;
  semesterTitle: string;
  classCode: string;
  term?: string;
  tuitionToman?: number;
  remainingToman?: number;
  paymentStatus: "paid" | "partial" | "pending";
  nextAction: string;
};

// The portal exists so students know WHAT TO DO next. Derive an explicit
// instruction from the payment state (Farsi, student-facing).
function nextAction(m: { paymentStatus: string; remainingToman?: number; source: string }): string {
  if (m.paymentStatus === "paid") {
    return "ثبت‌نام شما کامل است. برای ثبت‌نام ترم بعد به دفتر آموزشگاه مراجعه کنید یا از سایت ثبت‌نام کنید.";
  }
  if (m.paymentStatus === "partial" && typeof m.remainingToman === "number" && m.remainingToman > 0) {
    return `برای تکمیل ثبت‌نام ترم جاری و حفظ جایگاه شما در کلاس، مبلغ ${m.remainingToman.toLocaleString("fa-IR")} تومان باقیمانده را تسویه کنید.`;
  }
  if (m.source === "registration") {
    return "ثبت‌نام شما نهایی نشده است. هزینهٔ ثبت‌نام را پرداخت کنید یا با آموزشگاه تماس بگیرید.";
  }
  return "برای ثبت‌نام ترم بعد، شهریه را پرداخت کنید یا با دفتر آموزشگاه هماهنگ کنید.";
}

export async function registerPortalRoutes(app: FastifyInstance) {
  app.get("/public/student-status", async (req, reply) => {
    const ip = (req.headers["x-real-ip"] as string) || req.ip || "unknown";
    if (rateLimited(ip)) {
      return reply.code(429).send({ error: "rate_limited", message: "تعداد درخواست‌ها زیاد است. یک دقیقه دیگر دوباره تلاش کنید." });
    }
    const q = req.query as Record<string, unknown>;
    const nationalId = digitsOnly(q.nationalId);
    const studentCode = digitsOnly(q.studentCode);
    const phone = digitsOnly(q.phone);

    if (!phone && !nationalId && !studentCode) {
      return reply.code(400).send({ error: "invalid_input", message: "حداقل یکی از موارد کد ملی، کد دانش‌آموزی یا شماره موبایل الزامی است." });
    }

    const matches: Match[] = [];
    const seen = new Set<string>();

    // ---- 1. Term roster (Tice import, term 05-4) ----
    const roster = await prisma.termStudent.findMany({
      where: { term: "05-4" },
      select: { ticeId: true, fullName: true, term: true, classCode: true, tuitionToman: true, remainingToman: true, phones: true },
    });
    for (const t of roster) {
      const byCode = studentCode ? t.ticeId === studentCode : false;
      const byPhone = phoneMatches(phone, t.phones);
      if (!byCode && !byPhone) continue;
      const key = `roster:${t.ticeId}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const rm = {
        source: "roster" as const,
        fullName: t.fullName,
        semesterTitle: `ترم ${t.term}`,
        classCode: t.classCode,
        term: t.term,
        tuitionToman: t.tuitionToman,
        remainingToman: t.remainingToman,
        paymentStatus: rosterStatus(t),
      };
      matches.push({ ...rm, nextAction: nextAction(rm) });
    }

    // ---- 2. Web registrations (nationalId and/or phone) ----
    if (nationalId || phone) {
      const regs = await prisma.registration.findMany({
        where: {
          OR: [
            ...(nationalId ? [{ nationalId }] : []),
            ...(phone ? [{ phone }] : []),
          ],
        },
        orderBy: { createdAt: "desc" },
        take: 20,
        select: { id: true, nationalId: true, phone: true, fullName: true, semesterId: true, termInterest: true, paidToman: true, paidAt: true },
      });
      for (const r of regs) {
        const byId = nationalId ? r.nationalId === nationalId : false;
        const byPhone = phone ? digitsOnly(r.phone).slice(-10) === phone.slice(-10) : false;
        if (!byId && !byPhone) continue;
        const key = `reg:${r.id}`;
        if (seen.has(key)) continue;
        seen.add(key);
        let semesterTitle = r.termInterest || "";
        let classCode = "";
        if (r.semesterId) {
          const s = await prisma.semester.findUnique({
            where: { id: r.semesterId },
            select: { titleFa: true, classCode: true },
          });
          if (s) { semesterTitle = s.titleFa; classCode = s.classCode; }
        }
        const rm = {
          source: "registration" as const,
          fullName: r.fullName,
          semesterTitle,
          classCode,
          paymentStatus: (r.paidToman > 0 || r.paidAt ? "paid" : "pending") as "paid" | "pending",
        };
        matches.push({ ...rm, nextAction: nextAction(rm) });
      }
    }

    if (matches.length === 0) return reply.code(404).send({ error: "not_found" });
    // Backwards-compatible shape when there is exactly one match.
    if (matches.length === 1) return { matches, ...matches[0] };
    return { matches, count: matches.length };
  });
}
