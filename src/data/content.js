export const SECTIONS = [
  { id: "home-grid", label: "Home" },
  { id: "about-grid", label: "About" },
  { id: "projects-grid", label: "Projects" },
  { id: "skills-grid", label: "Skills" },
  { id: "connect-grid", label: "Connect" },
];

// `key` names the render in public/renders (modelled in 3d/*.sculta) and,
// when `shot` is true, a real screenshot in public/shots.
export const PROJECTS = [
  {
    key: "hospital",
    shot: true,
    title: "Hospital Management System",
    description:
      "A Python-based system built with Object-Oriented Programming (OOP). Lets hospital staff and admins manage doctors and patients, store data, and generate reports.",
    github: "https://github.com/Om-Joshi07/Hospital-Management-System",
    stacks: ["Python"],
  },
  {
    key: "home",
    shot: true,
    title: "Smart Heating Home",
    description:
      "An Arduino-based smart home heating system designed in TinkerCAD, monitoring temperature, motion, and light with automatic control and LCD feedback.",
    github: "https://github.com/Om-Joshi07/Smart-Home-Heating-System",
    demo: {
      label: "Open in Tinkercad",
      href: "https://www.tinkercad.com/things/4QJIbq461wX-smart-heating-home",
    },
    stacks: ["TinkerCAD", "Arduino"],
  },
  {
    key: "esports",
    shot: true,
    title: "Beast Esports",
    description:
      "An online eSports platform bringing players and fans together, watch live tournaments and scrims while players register for events on the hub.",
    github: "https://github.com/Om-Joshi07/Beast-Esports",
    demo: {
      label: "View Figma design",
      href: "https://www.figma.com/design/jUpMklNkrTajS2QyVZdbH3/Untitled?node-id=0-1&t=W67h4WfPEmkZFp3v-1",
    },
    stacks: ["HTML", "CSS"],
  },
  {
    key: "krishi",
    shot: true,
    title: "KrishiPath",
    description:
      "A responsive agriculture platform with weather updates, soil insights and map tracking, plus an AI-powered RAG chatbot for personalized farming guidance.",
    github: "https://github.com/Om-Joshi07/Krishipath",
    stacks: ["HTML", "CSS", "JavaScript", "Django", "Jinja", "LangChain"],
  },
  {
    key: "rag",
    title: "RAG Pipeline",
    description:
      "A local RAG (Retrieval-Augmented Generation) pipeline. PDFs are ingested into a persistent Chroma vector store with Jina embeddings, then a hybrid retriever blends BM25 keyword search with semantic (Chroma) search to answer from source-cited context using a Gemini LLM, wrapped in a clean CLI, FastAPI server, and Streamlit UI.",
    github: "https://github.com/Om-Joshi07/RAG-Pipeline",
    stacks: ["ChromaDB", "LangChain", "FastAPI", "Streamlit"],
  },
  {
    key: "shoppers",
    title: "Online Shoppers Purchasing Intention",
    description:
      "An end-to-end MLOps pipeline predicting a customer's real-time purchase intention. Built on an ELT architecture with One Big Table (OBT) storage for lightning-fast response times, automated data validation, and continuous model and data drift monitoring.",
    github:
      "https://github.com/Om-Joshi07/Online-Shoppers-Purchasing-Intention",
    stacks: [
      "FastAPI",
      "Redis",
      "Docker",
      "Airflow",
      "MLflow",
      "Evidently",
      "Great Expectations",
      "Scikit-learn",
    ],
  },
];

export const EMAIL = "omjoshi424566@gmail.com";
