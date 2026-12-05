import React from 'react';
import { ChevronDown } from 'lucide-react';
import { TheiaMark } from '../components/TheiaBrand';
import { BackButton } from '../components/UI';

const ABOUT_DETAILS = [
  {
    title: 'چرا اسمش تیاست؟',
    text: 'اسم تیا (Theia) از اسطوره‌های یونان می‌آد. تیا مادر خورشید، ماه و سپیده‌دمه. برای ما، این اسم یادآور لحظه‌ایه که با حرف زدن، فکرهامون رو روشن‌تر می‌بینیم.',
  },
  {
    title: 'حریم خصوصی',
    text: 'اسم یا لقبت رو خودت انتخاب می‌کنی. گفت‌وگوها در حسابت ذخیره می‌شن تا بتونی ادامه‌شون بدی. از اون‌ها برای آموزش مدل‌ها، فروش یا تبلیغات استفاده نمی‌شه. تیا ممکنه بر اساس گفت‌وگوها و حافظه‌ات نامه‌ای برات بنویسه؛ می‌تونی این امکان رو از تنظیمات نامه‌ها خاموش کنی.',
  },
  {
    title: 'کمک تخصصی',
    text: 'برای تشخیص و درمان با متخصص سلامت روان صحبت کن. برای کمک فوری با خدمات اورژانسی تماس بگیر.',
  },
];

export default function About({ back }) {
  return (
    <section className="app-screen about-screen" aria-labelledby="about-title">
      <header className="about-header">
        <BackButton onClick={back} />
        <h1 id="about-title">دربارهٔ تیا</h1>
      </header>

      <div className="about-scroll">
        <div className="about-intro">
          <div className="about-emblem" aria-hidden="true">
            <TheiaMark size={64} />
          </div>
          <p>تیا یه همراه هوش مصنوعی برای گفت‌وگو به فارسیه.</p>
        </div>

        <div className="about-details">
          {ABOUT_DETAILS.map(({ title, text }) => (
            <details key={title} name="about-details">
              <summary>
                {title}
                <ChevronDown size={18} strokeWidth={1.8} aria-hidden="true" />
              </summary>
              <p>{text}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
