import Nav from "@/components/Nav";
import SmoothScroll from "@/components/SmoothScroll";
import Prologue from "@/components/Prologue";
import WhatIs from "@/components/WhatIs";
import Topics from "@/components/Topics";
import Site4Thread from "@/components/Site4Thread";
import Conversation from "@/components/Conversation";
import Different from "@/components/Different";
import Faq from "@/components/Faq";
import Finale from "@/components/Finale";

export default function HomePage() {
  return (
    <>
      <a className="skip-link" href="#faq-title">
        پرش به پرسش‌های پرتکرار
      </a>
      <SmoothScroll />
      <Nav />
      <main>
        <Prologue />
        <div className="site4-chapters" data-scene="what">
          <div className="site4-thread-sticky" aria-hidden="true"><Site4Thread /></div>
          <WhatIs />
          <Topics />
          <Conversation />
          <Different />
          <Faq />
          <Finale />
        </div>
      </main>
    </>
  );
}
