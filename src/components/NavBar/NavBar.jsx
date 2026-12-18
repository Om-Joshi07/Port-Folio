import { useEffect, useState } from "react";
import { SECTIONS } from "../../data/content";
import "./NavBar.css";

const NavBar = () => {
  const [active, setActive] = useState(SECTIONS[0].id);
  const [solid, setSolid] = useState(false);

  useEffect(() => {
    let raf = 0;
    // The current section is the last one whose top passed the reading line.
    const update = () => {
      raf = 0;
      const line = window.innerHeight * 0.45;
      const current = SECTIONS.findLast(({ id }) => {
        const el = document.getElementById(id);
        return el && el.getBoundingClientRect().top <= line;
      });
      const about = document.getElementById(SECTIONS[1].id);
      setSolid(about.getBoundingClientRect().top <= 80);
      setActive((current ?? SECTIONS[0]).id);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    update();
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <nav className={`navbar ${solid ? "is-solid" : ""}`} aria-label="Sections">
      {SECTIONS.map(({ id, label }, i) => (
        <a
          key={id}
          href={`#${id}`}
          className={i === 0 ? "nav-home" : undefined}
          aria-current={active === id ? "true" : undefined}
        >
          {i === 0 ? "Om Joshi" : label}
        </a>
      ))}
    </nav>
  );
};

export default NavBar;
