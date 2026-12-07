import { useState } from "react";
import { Search, CheckCircle2, Clock, AlertCircle, CircleDollarSign, Users, ArrowLeftCircle } from "lucide-react";
import { normalizeDigits } from "@/lib/sanitize";

type Match = {
  source: "roster" | "registration";
  fullName: string;
  semesterTitle: string;
  classCode: string;
  term?: string;
  tuitionToman?: number;
  remainingToman?: number;
  paymentStatus: "paid" | "partial" | "pending";
  nextAction?: string;
};

type Status = { matches: Match[]; count?: number };

const toFa = (n: number) => n.toLocaleString("fa-IR");

export default function Portal() {
  const [nationalId, setNationalId] = useState("");
  const [studentCode, setStudentCode] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Status | null>(null);
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nid = normalizeDigits(nationalId);
    const sc = normalizeDigits(studentCode);
    const ph = normalizeDigits(phone);
    setResult(null); setError("");
    if (!nid && !sc && !ph) { setError("حداقل یکی از موارد کد ملی، کد دانش‌آموزی یا شماره موبایل را وارد کنید."); return; }
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (nid) params.set("nationalId", nid);
      if (sc) params.set("studentCode", sc);
      if (ph) params.set("phone", ph);
      const res = await fetch(`/api/public/student-status?${params.toString()}`);
      if (res.status === 404) setError("رکوردی با این مشخصات یافت نشد. یکی از موارد دیگر را امتحان کنید.");
      else if (res.status === 429) setError("تعداد درخواست‌ها زیاد است. یک دقیقه دیگر دوباره تلاش کنید.");
      else if (!res.ok) setError("خطا در استعلام. لطفاً دوباره تلاش کنید.");
      else {
        const data = await res.json();
        setResult({ matches: data.matches ?? [data] });
      }
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally { setLoading(false); }
  };

  const input = "w-full rounded-lg border border-primary/20 bg-background px-4 py-3 text-left focus:outline-none focus:ring-2 focus:ring-gold";

  return (
    <section className="container py-12 max-w-xl">
      <h1 className="text-3xl font-black text-primary mb-2">ورود زبان آموز</h1>
      <p className="text-muted-foreground mb-2">برای مشاهدهٔ وضعیت ثبت‌نام، شماره موبایل را وارد کنید؛ اگر کد ملی یا کد دانش‌آموزی را هم دارید دقیق‌تر پیدا می‌شود.</p>
      <p className="text-sm text-muted-foreground mb-8">هر کدام از این سه مورد به‌تنهایی کافی است.</p>

      <form onSubmit={submit} className="rounded-2xl bg-card border border-primary/10 shadow-soft p-6 grid gap-4">
        <label className="grid gap-1.5 text-sm font-bold text-primary">
          شماره موبایل <span className="text-xs font-normal text-muted-foreground">(به‌تنهایی کافی است)</span>
          <input dir="ltr" inputMode="tel" maxLength={20} placeholder="09xxxxxxxxx" value={phone} onChange={e => setPhone(e.target.value)} className={input} />
        </label>
        <label className="grid gap-1.5 text-sm font-bold text-primary">
          کد دانش‌آموزی <span className="text-xs font-normal text-muted-foreground">(ترم جدید — دفتر ثبت‌نام)</span>
          <input dir="ltr" inputMode="numeric" maxLength={20} value={studentCode} onChange={e => setStudentCode(e.target.value)} className={input} />
        </label>
        <label className="grid gap-1.5 text-sm font-bold text-primary">
          کد ملی <span className="text-xs font-normal text-muted-foreground">(ثبت‌نام اینترنتی)</span>
          <input dir="ltr" inputMode="numeric" maxLength={20} value={nationalId} onChange={e => setNationalId(e.target.value)} className={input} />
        </label>
        <button type="submit" disabled={loading} className="btn-primary justify-center disabled:opacity-60">
          <Search className="h-4 w-4" /> {loading ? "در حال بررسی…" : "بررسی وضعیت"}
        </button>
      </form>

      {error && (
        <div className="mt-6 flex gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-destructive font-bold">
          <AlertCircle className="h-5 w-5 shrink-0" /> {error}
        </div>
      )}

      {result && result.matches.length > 1 && (
        <div className="mt-6 flex gap-2 rounded-xl border border-gold/30 bg-gold/10 p-4 text-sm text-primary">
          <Users className="h-5 w-5 shrink-0 text-gold" />
          این شماره با {toFa(result.matches.length)} زبان‌آموز مرتبط است؛ کارت خودتان را پیدا کنید:
        </div>
      )}

      {result && result.matches.map((m, i) => (
        <div key={i} className={`mt-6 rounded-2xl border border-gold/40 bg-card p-6 shadow-soft grid gap-3 ${result.matches.length > 1 ? "border-r-4" : ""}`}>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground text-sm">نام و نام خانوادگی</span>
            <span className="font-black text-lg text-primary">{m.fullName}</span>
          </div>
          <Row label="کلاس / ترم" value={m.semesterTitle || "—"} />
          <Row label="کد کلاس" value={m.classCode || "—"} />
          {typeof m.tuitionToman === "number" && m.tuitionToman > 0 && (
            <>
              <Row label="شهریه" value={`${toFa(m.tuitionToman)} تومان`} />
              {m.paymentStatus !== "paid" && typeof m.remainingToman === "number" && m.remainingToman > 0 && (
                <Row label="مبلغ مانده" value={`${toFa(m.remainingToman)} تومان`} />
              )}
            </>
          )}
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground text-sm">وضعیت پرداخت</span>
            {m.paymentStatus === "paid" ? (
              <span className="chip inline-flex items-center gap-1 text-turquoise"><CheckCircle2 className="h-4 w-4" /> تسویه شده</span>
            ) : m.paymentStatus === "partial" ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-sm font-bold text-amber-700 border border-amber-300"><CircleDollarSign className="h-4 w-4" /> پرداخت ناقص</span>
            ) : (
              <span className="chip-gold inline-flex items-center gap-1"><Clock className="h-4 w-4" /> در انتظار پرداخت</span>
            )}
          </div>
          {m.nextAction && (
            <div className="flex gap-2 rounded-xl border border-gold/40 bg-gold/10 p-4 text-sm font-bold text-primary leading-6">
              <ArrowLeftCircle className="h-5 w-5 shrink-0 text-gold mt-0.5" />
              <span>{m.nextAction}</span>
            </div>
          )}
        </div>
      ))}
    </section>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-primary/10 pb-3">
      <span className="text-muted-foreground text-sm">{label}</span>
      <span className="font-bold text-primary">{value}</span>
    </div>
  );
}
