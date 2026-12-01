import React from 'react';
import { ArrowLeft, Brain, Footprints, Heart, Info, ShieldCheck } from 'lucide-react';
import { TheiaMark } from '../components/TheiaBrand';
import { BackButton, PrimaryButton } from '../components/UI';

const TOPICS = [
  { title: 'فکرها', description: 'از زاویه‌ای تازه بهشون نگاه کن.', icon: Brain },
  { title: 'احساس‌ها', description: 'برای حسی که داری اسم پیدا کن.', icon: Heart },
  { title: 'کارها', description: 'قدم کوچیک بعدی رو پیدا کن.', icon: Footprints },
];

export default function About({ back, navigate }) {
  return (
    <section className="app-screen about-screen" aria-labelledby="about-title">
      <header className="about-header">
        <BackButton onClick={back} />
        <h1 id="about-title">دربارهٔ تیا</h1>
      </header>

      <div className="about-scroll">
        <div className="about-intro">
          <TheiaMark size={60} />
          <h2>یه گوشهٔ آروم <span>برای شناختن خودت</span></h2>
          <p>تیا یه همراه هوش مصنوعیه که می‌تونی باهاش به فارسی و بدون قضاوت دربارهٔ چیزهایی که ذهنت رو مشغول کردن حرف بزنی.</p>
        </div>

        <section className="about-topics" aria-labelledby="about-topics-title">
          <h2 id="about-topics-title">از چی می‌تونی حرف بزنی؟</h2>
          <ul>
            {TOPICS.map(({ title, description, icon: Icon }) => (
              <li key={title}>
                <Icon size={20} strokeWidth={1.65} aria-hidden="true" />
                <h3>{title}</h3>
                <p>{description}</p>
              </li>
            ))}
          </ul>
        </section>

        <div className="about-details">
          <section aria-labelledby="about-privacy-title">
            <ShieldCheck size={19} strokeWidth={1.7} aria-hidden="true" />
            <div>
              <h2 id="about-privacy-title">حریم خصوصی</h2>
              <p>گفت‌وگوهات روی سرورهای تیا ذخیره می‌شن تا بتونی ادامه‌شون بدی. از بخش «گفت‌وگوهای قبلی» هم می‌تونی حذفشون کنی.</p>
            </div>
          </section>
          <section aria-labelledby="about-support-title">
            <Info size={19} strokeWidth={1.7} aria-hidden="true" />
            <div>
              <h2 id="about-support-title">کمک تخصصی</h2>
              <p>تشخیص و درمان به عهدهٔ متخصص سلامت روانه. برای کمک فوری، با خدمات اورژانسی تماس بگیر.</p>
            </div>
          </section>
        </div>

        <PrimaryButton className="about-action" onClick={() => navigate('chat')}>
          گفت‌وگو با تیا
          <ArrowLeft size={18} aria-hidden="true" />
        </PrimaryButton>
      </div>
    </section>
  );
}
