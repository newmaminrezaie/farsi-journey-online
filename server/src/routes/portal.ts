import type { FastifyInstance } from "fastify";
import { prisma } from "../lib/prisma.js";

// Public student status lookup: nationalId + phone must both match.
// Returns only fullName, semester title, classCode and payment status.

const WINDOW_MS = 60_000;
const MAX_REQ = 10;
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

export async function registerPortalRoutes(app: FastifyInstance) {
  app.get("/public/student-status", async (req, reply) => {
    const ip = (req.headers["x-real-ip"] as string) || req.ip || "unknown";
    if (rateLimited(ip)) {
      return reply.code(429).send({ error: "rate_limited", message: "تعداد درخواست‌ها زیاد است. یک دقیقه دیگر دوباره تلاش کنید." });
    }
    const q = req.query as Record<string, unknown>;
    const nationalId = digitsOnly(q.nationalId);
    const phone = digitsOnly(q.phone);
    if (!nationalId || !phone) {
      return reply.code(400).send({ error: "invalid_input", message: "کد ملی و شماره موبایل هر دو الزامی هستند." });
    }
    const reg = await prisma.registration.findFirst({
      where: { nationalId, phone },
      orderBy: { createdAt: "desc" },
      select: { fullName: true, semesterId: true, termInterest: true, paidToman: true, paidAt: true },
    });
    if (!reg) return reply.code(404).send({ error: "not_found" });

    let semesterTitle = reg.termInterest || "";
    let classCode = "";
    if (reg.semesterId) {
      const s = await prisma.semester.findUnique({
        where: { id: reg.semesterId },
        select: { titleFa: true, classCode: true },
      });
      if (s) { semesterTitle = s.titleFa; classCode = s.classCode; }
    }
    return {
      fullName: reg.fullName,
      semesterTitle,
      classCode,
      paymentStatus: reg.paidToman > 0 || reg.paidAt ? "paid" : "pending",
    };
  });
}
