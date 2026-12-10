import React from 'react';
import { BookOpen, FilePlus2, GitBranch, Clock, ShieldCheck } from 'lucide-react';

export default function MudhSystemGuide({ lang = 'ps' }) {
  const isPs = lang === 'ps';

  const steps = [
    {
      icon: FilePlus2,
      color: 'bg-sky-50 text-sky-700',
      title: isPs ? '۱. د نوي حکم یا مکتوب ثبتول' : '۱. ثبت حکم یا مکتوب جدید',
      desc: isPs
        ? 'پورته پر ژېړه تڼۍ (نوی حکم / مکتوب) کلک وکړئ. که سند د وزارت داخلي وي، لومړی آپشن (د وزارت داخلي سند) او که له بهر راغلی وي، دوهم آپشن (خارجي سند) انتخاب کړئ، معلومات ډک کړئ او ثبت یې کړئ.'
        : 'بالای دکمه زرد رنگ (حکم / مکتوب جدید) کلیک کنید. اگر سند داخلی است گزینه اول و اگر از بیرون آمده گزینه دوم را انتخاب نموده و اطلاعات را ثبت کنید.',
    },
    {
      icon: GitBranch,
      color: 'bg-emerald-50 text-emerald-700',
      title: isPs ? '۲. پړاو په پړاو تعقیب او سکن پورته کول' : '۲. پیگیری مرحله‌به‌مرحله و آپلود اسکن',
      desc: isPs
        ? 'د اسنادو په جدول کې د هر سند مخې ته پر (تعقیب) کلک وکړئ. هلته کولی شئ د اړونده ریاست اجراآت، نوې نېټې او سکن شوي اسناد (PDF یا انځور) اضافه کړئ.'
        : 'در جدول اسناد، روبروی هر سند روی دکمه (تعقیب) کلیک کنید تا اجراآت ریاست مربوطه، تاریخ‌های جدید و فایل‌های اسکن‌شده را اضافه نمایید.',
    },
    {
      icon: Clock,
      color: 'bg-amber-50 text-amber-700',
      title: isPs ? '۳. د ضرب‌الاجل او وخت مدیریت' : '۳. مدیریت زمان و ضرب‌الاجل',
      desc: isPs
        ? 'د سند د ثبت پر مهال د اجرا وروستۍ نېټه (Due Date) وټاکئ. سیستم په اتومات ډول هغه اسناد چې تر ۵ ورځو کم وخت لري یا یې وخت تېر شوی وي، په سور او ژېړ رنګ درته ښيي.'
        : 'هنگام ثبت سند، تاریخ نهایی اجرا را مشخص کنید. سیستم به‌صورت خودکار اسنادی را که کمتر از ۵ روز وقت دارند یا مهلت‌شان گذشته است نمایش می‌دهد.',
    },
    {
      icon: ShieldCheck,
      color: 'bg-purple-50 text-purple-700',
      title: isPs ? '۴. د ستنو تنظیم او چټک فلټر' : '۴. تنظیم ستون‌ها و فیلتر سریع',
      desc: isPs
        ? 'په هره پاڼه کې کولی شئ د لټون (Search) له لارې مکتوب پیدا کړئ او د ستنو د تنظیم تڼۍ په مرسته خپلې خوښې ستنې پټې یا ښکاره کړئ.'
        : 'در هر بخش می‌توانید از طریق جستجو سند مورد نظر را بیابید و با دکمه تنظیم ستون‌ها، ستون‌های دلخواه جدول را مخفی یا ظاهر کنید.',
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0B3A70] text-white">
          <BookOpen size={20} />
        </div>
        <div>
          <h2 className="text-base font-extrabold text-[#0B3A70]">
            {isPs ? 'د سیستم د کارونې لارښود' : 'رهنمای استفاده از سیستم'}
          </h2>
          <p className="text-xs text-slate-500">
            {isPs
              ? 'د کور او ښار جوړولو وزارت د اسنادو او مکتوبونو د تعقیب سیستم لنډه لارښوونه'
              : 'رهنمای مختصر سیستم پیگیری اسناد و مکاتیب وزارت شهرسازی و مسکن'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {steps.map((s, idx) => {
          const Icon = s.icon;
          return (
            <div key={idx} className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="mb-2 flex items-center gap-2.5">
                <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${s.color}`}>
                  <Icon size={18} />
                </span>
                <h3 className="text-sm font-extrabold text-slate-800">{s.title}</h3>
              </div>
              <p className="text-xs leading-6 text-slate-600">{s.desc}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
