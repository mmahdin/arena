import { useEffect, useState } from "react";
import { Header } from "./components/Header";
import { Hero } from "./components/Hero";
import { Different, Topics, What, When } from "./components/Sections";
import { Chat } from "./components/Chat";
import { FAQ, FinalCTA, Footer } from "./components/Footer";

export default function App() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", dark ? "#12110D" : "#FFFFFF");
    try {
      localStorage.setItem("theia-theme", dark ? "dark" : "light");
    } catch {
      /* ignore */
    }
  }, [dark]);

  return (
    <>
      <Header dark={dark} onToggle={() => setDark((d) => !d)} />
      <main>
        <Hero />
        <When />
        <What />
        <Topics />
        <Chat />
        <Different />
        <FAQ />
        <FinalCTA />
      </main>
      <Footer />
    </>
  );
}
