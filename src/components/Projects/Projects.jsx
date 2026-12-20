import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FiArrowUpRight, FiLock } from "react-icons/fi";
import { PROJECTS } from "../../data/content";
import ReliefFlight from "./ReliefFlight";
import "./Projects.css";

const Render = ({ project }) => {
  const image = (
    <img
      src={`/renders/${project.key}.webp`}
      alt=""
      width="960"
      height="960"
      loading="lazy"
    />
  );
  return project.key === "georelief" ? <ReliefFlight>{image}</ReliefFlight> : image;
};

const ProjectLinks = ({ project }) => {
  const { title, live, github, isPrivate, demo } = project;
  if (!live && !github && !isPrivate && !demo) return null;

  const repoLabel = (
    <>
      {isPrivate ? "Private repo" : "Code"}
      <span className="sr-only"> for {title}</span>
    </>
  );

  return (
    <div className="project-links">
      {live && (
        <a href={live} target="_blank" rel="noopener noreferrer">
          Live site<span className="sr-only"> for {title}</span>
          <FiArrowUpRight aria-hidden="true" />
        </a>
      )}
      {github && (
        <a
          href={github}
          className={isPrivate ? "is-private" : undefined}
          target="_blank"
          rel="noopener noreferrer"
        >
          {isPrivate && <FiLock aria-hidden="true" />}
          {repoLabel}
          {!isPrivate && <FiArrowUpRight aria-hidden="true" />}
        </a>
      )}
      {!github && isPrivate && (
        <span className="is-private">
          <FiLock aria-hidden="true" />
          {repoLabel}
        </span>
      )}
      {demo && (
        <a href={demo.href} target="_blank" rel="noopener noreferrer">
          {demo.label}
          <FiArrowUpRight aria-hidden="true" />
        </a>
      )}
    </div>
  );
};

const Projects = () => {
  const [active, setActive] = useState(PROJECTS[0]);

  return (
    <section className="projects" id="projects-grid">
      <div className="container">
        <h2 className="section-title">
          Crafted <span className="accent">projects</span>
        </h2>
        <div className="projects-layout">
          <div className="projects-stage" aria-hidden="true">
            <AnimatePresence initial={false}>
              <motion.div
                key={active.key}
                className="projects-object"
                initial={{ opacity: 0, scale: 0.86, rotate: -10 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                exit={{ opacity: 0, scale: 1.08, rotate: 6 }}
                transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              >
                <Render project={active} />
              </motion.div>
            </AnimatePresence>
          </div>

          <div>
            {PROJECTS.map((project) => (
              <motion.article
                key={project.key}
                className={`project ${active === project ? "is-active" : ""}`}
                onViewportEnter={() => setActive(project)}
                viewport={{ margin: "-50% 0px -50% 0px" }}
              >
                <div className="project-inline">
                  <Render project={project} />
                </div>
                <h3>{project.title}</h3>
                <p>{project.description}</p>
                <p className="project-stacks">{project.stacks.join(", ")}</p>
                <ProjectLinks project={project} />
                {project.shot && (
                  <img
                    className="project-shot"
                    src={`/shots/${project.key}.webp`}
                    alt={`${project.title} screenshot`}
                    loading="lazy"
                  />
                )}
              </motion.article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default Projects;
