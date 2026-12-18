import {
  SiCss3, SiDjango, SiExpress, SiFastapi, SiHtml5, SiJavascript, SiJinja,
  SiLangchain, SiMongodb, SiMysql, SiNextdotjs, SiNodedotjs, SiNumpy, SiPandas,
  SiPostgresql, SiPython, SiReact, SiScikitlearn, SiSqlite,
} from "react-icons/si";

// `Icon` is a one-colour glyph; `src` is used where no glyph exists.
export const TECH_STACKS = [
  {
    category: "Frontend",
    items: [
      { name: "HTML", Icon: SiHtml5 },
      { name: "CSS", Icon: SiCss3 },
      { name: "JavaScript", Icon: SiJavascript },
      { name: "React", Icon: SiReact },
      { name: "Next.js", Icon: SiNextdotjs },
      { name: "Jinja", Icon: SiJinja },
    ],
  },
  {
    category: "Backend",
    items: [
      { name: "Python", Icon: SiPython },
      { name: "Django", Icon: SiDjango },
      { name: "NodeJS", Icon: SiNodedotjs },
      { name: "ExpressJS", Icon: SiExpress },
      { name: "FastAPI", Icon: SiFastapi },
    ],
  },
  {
    category: "Database",
    items: [
      { name: "PostgreSQL", Icon: SiPostgresql },
      { name: "MySQL", Icon: SiMysql },
      { name: "MongoDB", Icon: SiMongodb },
      { name: "SQLite", Icon: SiSqlite },
      { name: "ChromaDB", src: "/chromadb.svg" },
    ],
  },
  {
    category: "AI / ML",
    items: [
      { name: "NumPy", Icon: SiNumpy },
      { name: "Pandas", Icon: SiPandas },
      { name: "Scikit-learn", Icon: SiScikitlearn },
      { name: "LangChain", Icon: SiLangchain },
      { name: "Seaborn", src: "/seaborn.svg" },
      { name: "Matplotlib", src: "/matplotlib.svg" },
    ],
  },
];
