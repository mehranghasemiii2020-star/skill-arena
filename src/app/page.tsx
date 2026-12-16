import Link from 'next/link';
import {
  ArrowLeft,
  Award,
  BarChart3,
  Briefcase,
  CheckCircle2,
  ClipboardCheck,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';

const coreFeatures = [
  {
    title: 'چالش‌های عملی و سناریومحور',
    description:
      'سنجش توانمندی واقعی در موقعیت‌های شبیه‌سازی‌شده و کاربردی، به‌جای اتکا صرف به رزومه یا سوالات تئوری.',
    badge: 'مهارت واقعی',
    icon: ClipboardCheck,
  },
  {
    title: 'سیستم ضد تقلب و پایش یکپارچگی',
    description:
      'پایش شفاف و منظم روند انجام چالش برای حفظ عدالت بین شرکت‌کنندگان و افزایش اطمینان کارفرما به اصالت نتیجه.',
    badge: 'اعتماد و شفافیت',
    icon: ShieldCheck,
  },
  {
    title: 'داشبورد، ارزیابی و بازخورد دقیق',
    description:
      'پیگیری لحظه‌ای وضعیت ارسال‌ها، مشاهده نمره ثبت‌شده، بررسی نظر داور و ورود سریع به جزئیات هر تلاش.',
    badge: 'پیگیری لحظه‌ای',
    icon: BarChart3,
  },
  {
    title: 'مسیر مستقیم به دعوت مصاحبه',
    description:
      'اتصال شفاف نتیجه ارزیابی به مرحله دعوت به مصاحبه تا کارجویان توانمند دیده شوند و کارفرماها انتخاب دقیق‌تری داشته باشند.',
    badge: 'فرصت واقعی',
    icon: UserCheck,
  },
];

const candidatePoints = [
  'مهارت عملی خود را در چالش‌های واقعی نشان دهید و از رقابت منصفانه بهره‌مند شوید.',
  'وضعیت هر تلاش (در انتظار داوری یا ارزیابی‌شده)، نمره و بازخورد داور را شفاف ببینید.',
  'مسیر چالش‌ها، فیلترها و دعوت‌های مصاحبه را در یک داشبورد منظم مدیریت کنید.',
];

const employerPoints = [
  'کارجویان را بر اساس عملکرد واقعی در سناریو بسنجید و زمان غربالگری را کوتاه‌تر کنید.',
  'با اتکا به پایش یکپارچگی و ضد تقلب، به صحت انجام آزمون‌ها اطمینان بیشتری داشته باشید.',
  'نتایج، امتیازها و وضعیت ارزیابی و دعوت‌ها را منسجم و قابل مقایسه دنبال کنید.',
];

const steps = [
  {
    step: '۰۱',
    title: 'انتخاب یا تعریف چالش',
    desc: 'کارجو چالش مرتبط را انتخاب می‌کند و کارفرما یا تیم ارزیابی سناریو و معیارها را مشخص می‌کند.',
  },
  {
    step: '۰۲',
    title: 'انجام تحت پایش سلامت و ضد تقلب',
    desc: 'پاسخ در بستر ارزیابی ثبت می‌شود و شاخص‌های یکپارچگی برای حفظ سلامت فرآیند پایش می‌شوند.',
  },
  {
    step: '۰۳',
    title: 'داوری، نمره، بازخورد و مصاحبه',
    desc: 'نتیجه، نمره و نظر داور در داشبورد و جزئیات تلاش قابل مشاهده است و مسیر مصاحبه هموار می‌شود.',
  },
];

export default function HomePage() {
  return (
    <div dir="rtl" className="min-h-screen bg-slate-50 text-slate-900">
      {/* نوار بالایی ساده و سریع */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-extrabold text-sm shadow-sm">
              م
            </div>
            <div>
              <span className="font-extrabold text-base text-slate-900 block leading-none">
                مهارت‌بان
              </span>
              <span className="text-[11px] text-slate-500 mt-0.5 block">
                پلتفرم ارزیابی مهارتی و چالش‌های عملی
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a href="#features" className="hover:text-indigo-600 transition">
              قابلیت‌ها
            </a>
            <a href="#integrity" className="hover:text-indigo-600 transition">
              ضد تقلب و اعتماد
            </a>
            <a href="#audience" className="hover:text-indigo-600 transition">
              کارجو و کارفرما
            </a>
            <a href="#how-it-works" className="hover:text-indigo-600 transition">
              نحوه کار
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/challenges"
              className="px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-100 transition"
            >
              چالش‌ها
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition"
            >
              <span>ورود به داشبورد</span>
              <ArrowLeft className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* بخش قهرمان (Hero) */}
        <section className="relative overflow-hidden bg-white border-b border-slate-200">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
            <div className="max-w-3xl mx-auto text-center space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100 text-xs font-bold">
                <Sparkles className="w-3.5 h-3.5" />
                <span>ارزیابی مهارت واقعی با پایش یکپارچگی و شفافیت کامل</span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight leading-tight">
                جایی که مهارت واقعی در چالش‌های عملی ثابت می‌شود
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl mx-auto">
                در <strong className="text-slate-900 font-bold">مهارت‌بان</strong>، توانمندی‌ها
                به‌صورت کاربردی سنجیده می‌شوند؛ همراه با{' '}
                <strong className="text-slate-900 font-bold">سیستم ضد تقلب و پایش یکپارچگی</strong>
                ، داشبورد پیگیری وضعیت و نمره، بازخورد داور و مسیر شفاف برای دعوت به مصاحبه.
              </p>

              <div className="flex flex-wrap items-center justify-center gap-3.5 pt-2">
                <Link
                  href="/challenges"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl text-sm font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition"
                >
                  <Users className="w-4 h-4" />
                  <span>شروع کارجو و دیدن چالش‌ها</span>
                  <ArrowLeft className="w-4 h-4" />
                </Link>

                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl text-sm font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 transition"
                >
                  <Briefcase className="w-4 h-4 text-indigo-600" />
                  <span>ورود کارفرما و پنل ارزیابی</span>
                </Link>
              </div>

              {/* نوار اعتماد سریع */}
              <div className="pt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs sm:text-sm text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  پایش سلامت و ضد تقلب
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  نمایش نمره و نظر داور
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  پیگیری دعوت مصاحبه
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* قابلیت‌های کلیدی اضافه شده */}
        <section id="features" className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <span className="text-xs font-bold text-indigo-600 uppercase">
                امکانات مهارت‌بان
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
                قابلیت‌هایی که به نفع هر دو طرف طراحی شده‌اند
              </h2>
            </div>
            <p className="text-sm text-slate-500 max-w-md">
              هر آنچه برای انجام چالش، اطمینان از صحت ارزیابی و پیگیری نتایج نیاز دارید در یک مسیر
              منسجم قرار گرفته است.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {coreFeatures.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm hover:border-indigo-200 transition space-y-3"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-semibold px-3 py-1 rounded-full bg-slate-100 text-slate-700">
                      {item.badge}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">{item.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{item.description}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* بخش ویژه ضد تقلب و پایش یکپارچگی */}
        <section id="integrity" className="max-w-6xl mx-auto px-4 sm:px-6 pb-14 sm:pb-16">
          <div className="bg-slate-900 text-white rounded-3xl p-6 sm:p-10 shadow-sm">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7 space-y-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-400/25 text-xs font-bold">
                  <ShieldCheck className="w-4 h-4" />
                  <span>سیستم ضد تقلب و پایش یکپارچگی</span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold leading-snug">
                  نتیجه‌ای که کارجو با تلاش واقعی به دست می‌آورد و کارفرما با خیال راحت می‌پذیرد
                </h2>
                <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                  در بسیاری از آزمون‌های آنلاین، بی‌اعتمادی به نحوه انجام کار باعث هدر رفتن وقت
                  تیم‌ها و بی‌ارزش شدن تلاش افراد توانمند می‌شود. در مهارت‌بان با ردیابی رویدادهای
                  یکپارچگی در حین انجام چالش، محیطی منصفانه و قابل استناد فراهم کرده‌ایم.
                </p>
              </div>

              <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3.5">
                <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
                  <div className="font-bold text-sm text-white">عدالت برای کارجوی واقعی</div>
                  <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                    توانایی واقعی شما در شرایط شفاف سنجیده می‌شود و جایگاهتان بی‌دلیل کمرنگ نمی‌شود.
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
                  <div className="font-bold text-sm text-white">اطمینان بیشتر برای کارفرما</div>
                  <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                    ثبت نشانه‌های یکپارچگی کمک می‌کند ارزیابی‌ها با دید بازتر و دقت بالاتری بررسی
                    شوند.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* بخش دوگانه: کارجو و کارفرما */}
        <section id="audience" className="max-w-6xl mx-auto px-4 sm:px-6 pb-14 sm:pb-16">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* کارت کارجو */}
            <div className="bg-white rounded-2xl p-6 sm:p-7 border border-slate-200 shadow-sm flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold">
                  <Award className="w-4 h-4" />
                  <span>ویژه کارجویان</span>
                </div>
                <h3 className="text-xl font-extrabold text-slate-900">
                  مهارتتان را در عمل نشان دهید و مسیرتان را پیگیری کنید
                </h3>
                <ul className="space-y-3 text-sm text-slate-600">
                  {candidatePoints.map((point) => (
                    <li key={point} className="flex items-start gap-2.5 leading-relaxed">
                      <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0 mt-1" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <Link
                  href="/challenges"
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-indigo-600 hover:text-indigo-700"
                >
                  <span>مشاهده چالش‌های فعال</span>
                  <ArrowLeft className="w-4 h-4" />
                </Link>
              </div>
            </div>

            {/* کارت کارفرما */}
            <div className="bg-white rounded-2xl p-6 sm:p-7 border border-slate-200 shadow-sm flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold">
                  <Briefcase className="w-4 h-4" />
                  <span>ویژه کارفرماها و سازمان‌ها</span>
                </div>
                <h3 className="text-xl font-extrabold text-slate-900">
                  انتخاب دقیق‌تر بر پایه عملکرد واقعی و قابل اتکا
                </h3>
                <ul className="space-y-3 text-sm text-slate-600">
                  {employerPoints.map((point) => (
                    <li key={point} className="flex items-start gap-2.5 leading-relaxed">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-1" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-700 hover:text-emerald-800"
                >
                  <span>رفتن به داشبورد مدیریت</span>
                  <ArrowLeft className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* نحوه کار در ۳ گام */}
        <section id="how-it-works" className="bg-white border-y border-slate-200 py-14 sm:py-16">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="text-center max-w-2xl mx-auto mb-10 space-y-2">
              <span className="text-xs font-bold text-indigo-600">مسیر ساده و روشن</span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                فرآیند ارزیابی در سه قدم کوتاه
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {steps.map((s) => (
                <div
                  key={s.step}
                  className="rounded-2xl p-6 bg-slate-50 border border-slate-200 space-y-2.5"
                >
                  <div className="text-xs font-black text-indigo-600 tracking-wider">
                    گام {s.step}
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">{s.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{s.desc}</p>
                </div>
              ))}
            </div>

            <div className="mt-10 text-center">
              <Link
                href="/challenges"
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl text-sm font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition"
              >
                <span>همین حالا در مهارت‌بان شروع کنید</span>
                <ArrowLeft className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* فوتر ساده */}
      <footer className="max-w-6xl mx-auto px-4 sm:px-6 py-8 text-xs sm:text-sm text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-4">
        <span>مهارت‌بان — ارزیابی مهارتی مبتنی بر چالش و شفافیت</span>
        <div className="flex items-center gap-5">
          <Link href="/challenges" className="hover:text-slate-800 transition">
            چالش‌ها
          </Link>
          <Link href="/dashboard" className="hover:text-slate-800 transition">
            داشبورد
          </Link>
        </div>
      </footer>
    </div>
  );
}