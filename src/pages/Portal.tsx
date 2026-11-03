import { useState } from "react";
import { Search, CheckCircle2, Clock, AlertCircle } from "lucide-react";
import { normalizeDigits } from "@/lib/sanitize";

type Status = { fullName: string; semesterTitle: string; classCode: string; paymentStatus: "paid" | "pending" };

export default function Portal() {
  const [nationalId, setNationalId] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Status | null>(null);
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nid = normalizeDigits(nationalId);
    const ph = normalizeDigits(phone);
    setResult(null); setError("");
    if (!nid || !ph) { setError("کد ملی و شماره موبایل را وارد کنید."); return; }
    setLoading(true);
    try {
      const res = await fetch(`/api/public/student-status?nationalId=${encodeURIComponent(nid)}&phone=${encodeURIComponent(ph)}`);
      if (res.status === 404) setError("رکوردی با این کد ملی و شماره موبایل یافت نشد.");
      else if (res.status === 429) setError("تعداد درخواست‌ها زیاد است. یک دقیقه دیگر دوباره تلاش کنید.");
      else if (!res.ok) setError("خطا در استعلام. لطفاً دوباره تلاش کنید.");
      else setResult(await res.json());
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally { setLoading(false); }
  };

  const input = "w-full rounded-lg border border-primary/20 bg-background px-4 py-3 text-left focus:outline-none focus:ring-2 focus:ring-gold";

  return (
    <section className="container py-12 max-w-xl">
      <h1 className="text-3xl font-black text-primary mb-2">ورود زبان آموز</h1>
      <p className="text-muted-foreground mb-8">برای مشاهدهٔ وضعیت ثبت‌نام، کد ملی و شماره موبایلی را که هنگام ثبت‌نام وارد کرده‌اید بنویسید.</p>

      <form onSubmit={submit} className="rounded-2xl bg-card border border-primary/10 shadow-soft p-6 grid gap-4">
        <label className="grid gap-1.5 text-sm font-bold text-primary">
          کد ملی
          <input dir="ltr" inputMode="numeric" maxLength={20} value={nationalId} onChange={e => setNationalId(e.target.value)} className={input} />
        </label>
        <label className="grid gap-1.5 text-sm font-bold text-primary">
          شماره موبایل
          <input dir="ltr" inputMode="tel" maxLength={20} placeholder="09xxxxxxxxx" value={phone} onChange={e => setPhone(e.target.value)} className={input} />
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

      {result && (
        <div className="mt-6 rounded-2xl border border-gold/40 bg-card p-6 shadow-soft grid gap-3">
          <Row label="نام و نام خانوادگی" value={result.fullName} />
          <Row label="کلاس / ترم" value={result.semesterTitle || "—"} />
          <Row label="کد کلاس" value={result.classCode || "—"} />
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground text-sm">وضعیت پرداخت</span>
            {result.paymentStatus === "paid" ? (
              <span className="chip inline-flex items-center gap-1 text-turquoise"><CheckCircle2 className="h-4 w-4" /> پرداخت شده</span>
            ) : (
              <span className="chip-gold inline-flex items-center gap-1"><Clock className="h-4 w-4" /> در انتظار پرداخت</span>
            )}
          </div>
        </div>
      )}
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
