import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import "./Hero.css";

const EASE = [0.22, 1, 0.36, 1];

const Hero = () => {
  const sectionRef = useRef(null);
  const canvasRef = useRef(null);
  const [ready, setReady] = useState(false);
  const reduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end end"],
  });
  // Scrolling climbs over the ridge while the name sets behind it.
  const nameY = useTransform(scrollYProgress, [0, 1], ["0svh", "34svh"]);
  // Functions, not ranges: ranges are handed to the browser's native view
  // timeline, which is offset here and dims the text before any scrolling.
  const copyOpacity = useTransform(scrollYProgress, (p) =>
    reduced ? 1 : Math.max(0, 1 - p / 0.35),
  );
  const copyVisibility = useTransform(copyOpacity, (o) =>
    o > 0.01 ? "visible" : "hidden",
  );
  const veil = useTransform(scrollYProgress, (p) =>
    reduced ? 0 : Math.max(0, (p - 0.6) / 0.4),
  );

  useEffect(() => {
    let dispose;
    let cancelled = false;
    const show = () => !cancelled && setReady(true);
    import("./scene")
      .then(({ createScene }) => {
        if (cancelled) return;
        dispose = createScene({
          canvas: canvasRef.current,
          getProgress: () => (reduced ? 0 : scrollYProgress.get()),
          reduced,
          onReady: show,
          onError: show,
        });
      })
      .catch(show); // no WebGL: the name and sky still stand on their own
    return () => {
      cancelled = true;
      dispose?.();
    };
  }, [reduced, scrollYProgress]);

  return (
    <section className="hero" id="home-grid" ref={sectionRef}>
      <div className="hero-view">
        <motion.h1 className="hero-name" style={{ y: reduced ? 0 : nameY }}>
          <motion.span
            initial={{ opacity: 0, y: "22%" }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.6, ease: EASE, delay: 0.15 }}
          >
            Om Joshi
          </motion.span>
        </motion.h1>

        <canvas
          ref={canvasRef}
          className={`hero-canvas ${ready ? "is-ready" : ""}`}
          aria-hidden="true"
        />

        <motion.div className="hero-copy"
          style={{ opacity: copyOpacity, visibility: copyVisibility }}
        >
          <p className="hero-role">
            <span className="accent">AI/ML</span> and <span className="accent">full stack</span>{" "}
            developer
          </p>
          <p className="hero-desc">
            I'm a curious Computer Science student crafting clean, thoughtful
            digital products with Python, MERN and Next.js, and practicing
            applied AI alongside classical ML.
          </p>
          <div className="hero-actions">
            <a href="#projects-grid" className="btn btn-solid">
              View projects
            </a>
            <a href="#connect-grid" className="btn btn-line">
              Get in touch
            </a>
          </div>
        </motion.div>
        <motion.div className="hero-veil" style={{ opacity: veil }} aria-hidden="true" />
      </div>
    </section>
  );
};

export default Hero;
