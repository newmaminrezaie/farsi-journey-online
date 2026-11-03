import { Link } from "react-router-dom";
import { MapPin, Phone, Clock, Instagram, MessageCircle } from "lucide-react";
import logo from "@/assets/logo-en.png";

export default function SiteFooter() {
  return (
    <footer className="mt-24 bg-primary text-primary-foreground relative overflow-hidden">
      <div className="absolute inset-0 tile-bg-navy opacity-40 pointer-events-none" />
      <div className="container relative py-16 grid gap-10 md:grid-cols-5">
        <div className="md:col-span-2">
          <img src={logo} alt="HiGooya" className="h-16 w-auto bg-parchment rounded-xl p-2 mb-5" />
          <p className="text-primary-foreground/80 leading-8 max-w-md">
            آموزشگاه زبان‌های خارجی گویا، مرجعی معتبر برای آموزش انگلیسی، مکالمه و آیلتس در گناباد. حضوری و آنلاین.
          </p>
          <div className="flex gap-3 mt-6">
            <a href="https://instagram.com/higooya" target="_blank" rel="noreferrer" title="اینستاگرام @higooya" className="p-3 rounded-full bg-gold/20 hover:bg-gold hover:text-primary transition-colors"><Instagram className="h-4 w-4" /></a>
            <a href="https://eitaa.com/higooya" target="_blank" rel="noreferrer" title="ایتا @higooya" className="p-3 rounded-full bg-gold/20 hover:bg-gold hover:text-primary transition-colors"><MessageCircle className="h-4 w-4" /></a>
          </div>
        </div>

        <div>
          <h4 className="text-gold mb-4 text-lg">دسترسی سریع</h4>
          <ul className="space-y-2 text-sm text-primary-foreground/85">
            <li><Link to="/" className="hover:text-gold" title="خانه آموزشگاه زبان گویا">خانه</Link></li>
            <li><Link to="/semesters" className="hover:text-gold" title="کلاس‌های در حال ثبت‌نام زبان انگلیسی">کلاس‌های جاری</Link></li>
            <li><Link to="/assessment" className="hover:text-gold" title="تعیین سطح رایگان زبان انگلیسی">تعیین سطح رایگان</Link></li>
            <li><Link to="/teachers" className="hover:text-gold" title="اساتید و کارکنان آموزشگاه گویا">اساتید و کارکنان</Link></li>
            <li><Link to="/shop" className="hover:text-gold" title="فروشگاه کتاب زبان انگلیسی">فروشگاه کتاب</Link></li>
            <li><Link to="/register" className="hover:text-gold" title="ثبت‌نام در کلاس‌های زبان">ثبت‌نام آنلاین</Link></li>
            <li><Link to="/portal" className="hover:text-gold" title="استعلام وضعیت ثبت‌نام زبان‌آموز">ورود زبان آموز</Link></li>
            <li><Link to="/about" className="hover:text-gold" title="درباره آموزشگاه گویا">درباره ما</Link></li>
            <li><Link to="/contact" className="hover:text-gold" title="تماس با آموزشگاه گویا در گناباد">تماس با ما</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-gold mb-4 text-lg">دوره‌های محبوب</h4>
          <ul className="space-y-2 text-sm text-primary-foreground/85">
            <li><Link to="/semesters" className="hover:text-gold" title="کلاس آیلتس آکادمیک در گناباد">آماده‌سازی آیلتس آکادمیک</Link></li>
            <li><Link to="/semesters" className="hover:text-gold" title="کلاس مکالمه زبان انگلیسی">دوره مکالمه انگلیسی</Link></li>
            <li><Link to="/semesters" className="hover:text-gold" title="کلاس زبان انگلیسی کودکان">زبان انگلیسی کودکان</Link></li>
            <li><Link to="/semesters" className="hover:text-gold" title="کلاس انگلیسی نوجوانان">انگلیسی نوجوانان</Link></li>
            <li><Link to="/semesters" className="hover:text-gold" title="کلاس آنلاین زبان انگلیسی">کلاس آنلاین انگلیسی</Link></li>
            <li><Link to="/assessment" className="hover:text-gold" title="تعیین سطح رایگان">تعیین سطح آنلاین</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-gold mb-4 text-lg">تماس با ما</h4>
          <ul className="space-y-3 text-sm text-primary-foreground/85">
            <li className="flex gap-2"><MapPin className="h-4 w-4 mt-1 shrink-0 text-gold" /> گناباد، خراسان رضوی، غفاری ۶</li>
            <li className="flex gap-2"><Phone className="h-4 w-4 mt-1 shrink-0 text-gold" /> <span dir="ltr">۰۵۱ ۵۷۲۲ ۳۷۷۲</span></li>
            <li className="flex gap-2"><Phone className="h-4 w-4 mt-1 shrink-0 text-gold" /> <span dir="ltr">۰۵۱ ۵۷۲۲ ۲۰۷۷</span></li>
            <li className="flex gap-2"><Phone className="h-4 w-4 mt-1 shrink-0 text-gold" /> <span dir="ltr">۰۹۹۱ ۵۱۳ ۱۱۶۲</span></li>
            <li className="flex gap-2"><Instagram className="h-4 w-4 mt-1 shrink-0 text-gold" /> <a href="https://instagram.com/higooya" target="_blank" rel="noreferrer" dir="ltr" className="hover:text-gold">@higooya</a></li>
            <li className="flex gap-2"><MessageCircle className="h-4 w-4 mt-1 shrink-0 text-gold" /> <a href="https://eitaa.com/higooya" target="_blank" rel="noreferrer" dir="ltr" className="hover:text-gold">@higooya</a> <span className="text-primary-foreground/60">(ایتا)</span></li>
            <li className="flex gap-2"><Clock className="h-4 w-4 mt-1 shrink-0 text-gold" /> شنبه تا پنجشنبه، ۸ صبح تا ۹ شب</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-primary-foreground/10 relative">
        <div className="container py-5 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-primary-foreground/60">
          <div>© {new Intl.DateTimeFormat("fa-IR-u-ca-persian", { year: "numeric" }).format(new Date()).replace(/[^\u06F0-\u06F9]/g, "")} آموزشگاه زبان‌های گویا — تمامی حقوق محفوظ است.</div>
          <div
            className="bg-parchment rounded-lg p-2 min-h-[64px] flex items-center justify-center"
            dangerouslySetInnerHTML={{
              __html:
                "<a referrerpolicy='origin' target='_blank' rel='noreferrer' href='https://trustseal.enamad.ir/?id=6822574&Code=HjavLZ2pFAUYOmsGJfEyaiPL5Nun4GzK'>" +
                "<img referrerpolicy='origin' src='https://trustseal.enamad.ir/logo.aspx?id=6822574&Code=HjavLZ2pFAUYOmsGJfEyaiPL5Nun4GzK' " +
                "alt='نماد اعتماد الکترونیکی' style='cursor:pointer;max-height:90px;width:auto' code='HjavLZ2pFAUYOmsGJfEyaiPL5Nun4GzK' /></a>",
            }}
          />

        </div>
      </div>
    </footer>
  );
}
