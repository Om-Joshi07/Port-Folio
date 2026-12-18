import { useState } from "react";
import { motion } from "framer-motion";
import { VscGithubInverted } from "react-icons/vsc";
import { BsInstagram, BsStackOverflow } from "react-icons/bs";
import { RxLinkedinLogo } from "react-icons/rx";
import Hero from "../Hero/Hero";
import Projects from "../Projects/Projects";
import { EMAIL } from "../../data/content";
import { TECH_STACKS } from "../../data/stacks";
import portrait from "../../assets/om.webp";
import "./Home.css";

const SOCIAL_LINKS = [
  {
    href: "https://www.linkedin.com/in/om-joshi07/",
    label: "LinkedIn",
    icon: <RxLinkedinLogo />,
  },
  {
    href: "https://github.com/Om-Joshi07",
    label: "GitHub",
    icon: <VscGithubInverted />,
  },
  {
    href: "https://www.instagram.com/",
    label: "Instagram",
    icon: <BsInstagram />,
  },
  {
    href: "https://stackoverflow.com/users/om-joshi07",
    label: "StackOverflow",
    icon: <BsStackOverflow />,
  },
];

const About = () => (
  <section className="about" id="about-grid">
    <div className="container about-layout">
      <div>
        <h2 className="section-title">
          Turning ideas into <span className="accent">working software</span>
        </h2>
        <div className="about-text">
          <p>
            I build with Python, JavaScript and React while weaving applied AI
            into real products through tools like LangChain and LangGraph, all
            in service of engaging user experiences, animations and dynamic
            effects.
          </p>
          <p>
            Beyond coding, I enjoy exploring machine learning and deep
            learning, from LLM-powered RAG pipelines to understanding how
            systems work under the hood, and combining creativity with
            programming in fresh ways.
          </p>
        </div>
      </div>
      <motion.div
        className="about-photo"
        initial={{ opacity: 0, y: 48 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
      >
        <img src={portrait} alt="Om Joshi" width="1000" height="1198" />
      </motion.div>
    </div>
  </section>
);

const Skills = () => (
  <section className="skills" id="skills-grid">
    <div className="container">
      <h2 className="section-title">
        Tech <span className="accent">stacks</span>
      </h2>
      {TECH_STACKS.map(({ category, items }) => (
        <div className="skill-row" key={category}>
          <h3>{category}</h3>
          <ul>
            {items.map(({ name, Icon, src }) => (
              <li key={name}>
                {Icon ? <Icon aria-hidden="true" /> : <img src={src} alt="" />}
                {name}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  </section>
);

const Connect = () => {
  const [sent, setSent] = useState(false);

  // No backend here: hand the message to the visitor's own mail app.
  const handleSubmit = (e) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const subject = encodeURIComponent(data.get("subject"));
    const body = encodeURIComponent(
      `${data.get("message")}\n\n${data.get("name")}\n${data.get("email")}`,
    );
    window.location.href = `mailto:${EMAIL}?subject=${subject}&body=${body}`;
    setSent(true);
  };

  return (
    <section className="connect" id="connect-grid">
      <div className="container connect-layout">
        <div>
          <h2 className="section-title">
            Have an idea <span className="accent">worth building?</span>
          </h2>
          <p className="connect-lead">
            Whether it's a full-fledged website or an experimental concept, I'm
            excited to hear about it.
          </p>
          <address>
            <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
            <a href="tel:+9779849126620">+977 9849126620</a>
            <span>Kathmandu, Nepal</span>
          </address>
          <div className="social-row">
            {SOCIAL_LINKS.map((link) => (
              <a
                key={link.label}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={link.label}
              >
                {link.icon}
              </a>
            ))}
          </div>
        </div>

        <form className="contact-form" onSubmit={handleSubmit}>
          <label>
            Name
            <input name="name" type="text" autoComplete="name" required />
          </label>
          <label>
            Email
            <input name="email" type="email" autoComplete="email" required />
          </label>
          <label className="wide">
            Subject
            <input name="subject" type="text" required />
          </label>
          <label className="wide">
            Message
            <textarea name="message" rows={5} required />
          </label>
          <button type="submit" className="btn btn-solid wide">
            Write the email
          </button>
          <p className="wide form-note" role="status">
            {sent
              ? `Your mail app should now be open with the message. If not, write to ${EMAIL}.`
              : "Opens your mail app with the message filled in."}
          </p>
        </form>
      </div>
    </section>
  );
};

const Home = () => (
  <main>
    <Hero />
    <About />
    <Projects />
    <Skills />
    <Connect />
  </main>
);

export default Home;
