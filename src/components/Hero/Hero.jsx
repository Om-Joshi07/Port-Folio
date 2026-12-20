import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import {
  STILL, climbAt, copyAt, eruptionAt, hintAt, nameAt, veilAt,
} from "./timeline";
import "./Hero.css";

const visibility = (opacity) => (opacity > 0.01 ? "visible" : "hidden");

const Hero = () => {
  const sectionRef = useRef(null);
  const canvasRef = useRef(null);
  // "loading" until the land is drawn; "flat" if WebGL or the files fail.
  const [status, setStatus] = useState("loading");
  const reduced = useReducedMotion();
  const still = reduced || status === "flat";

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end end"],
  });

  // Functions, not ranges: ranges are handed to the browser's native view
  // timeline, which is offset here and starts effects before any scrolling.
  const progress = useTransform(scrollYProgress, (p) => (still ? STILL : p));
  // The name waits behind the mountain, rises, then sinks as we climb over.
  const nameY = useTransform(progress, (p) =>
    `${(1 - nameAt(p)) * 56 + climbAt(p) * 60}svh`,
  );
  const heat = useTransform(progress, (p) => 1 - nameAt(p));
  const glow = useTransform(progress, (p) => 0.12 + eruptionAt(p) * 0.88);
  const copyOpacity = useTransform(progress, copyAt);
  const copyVisibility = useTransform(copyOpacity, visibility);
  const hintOpacity = useTransform(progress, hintAt);
  const veil = useTransform(progress, veilAt);

  useEffect(() => {
    let dispose;
    let cancelled = false;
    const fail = () => !cancelled && setStatus("flat");
    import("./scene")
      .then(({ createScene }) => {
        if (cancelled) return;
        dispose = createScene({
          canvas: canvasRef.current,
          getProgress: () => (reduced ? STILL : scrollYProgress.get()),
          reduced,
          onReady: () => !cancelled && setStatus("ready"),
          onError: fail,
        });
      })
      .catch(fail);
    return () => {
      cancelled = true;
      dispose?.();
    };
  }, [reduced, scrollYProgress]);

  return (
    <section className={`hero is-${status}`} id="home-grid" ref={sectionRef}>
      <div className="hero-view">
        <motion.div className="hero-glow" style={{ opacity: glow }} aria-hidden="true" />
        <motion.h1 className="hero-name" style={{ y: nameY, "--heat": heat }}>
          <span>Om Joshi</span>
        </motion.h1>

        <canvas ref={canvasRef} className="hero-canvas" aria-hidden="true" />

        {!still && (
          <motion.p className="hero-hint" style={{ opacity: hintOpacity }} aria-hidden="true">
            Scroll to wake it
          </motion.p>
        )}

        <motion.div
          className="hero-copy"
          style={{ opacity: copyOpacity, visibility: copyVisibility }}
        >
          <p className="hero-role">
            <span className="accent">AI/ML</span> and{" "}
            <span className="accent">full stack</span> developer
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
