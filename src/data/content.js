export const SECTIONS = [
  { id: "home-grid", label: "Home" },
  { id: "about-grid", label: "About" },
  { id: "projects-grid", label: "Projects" },
  { id: "skills-grid", label: "Skills" },
  { id: "connect-grid", label: "Connect" },
];

// `key` names the render in public/renders (modelled in 3d/*.sculta) and,
// when `shot` is true, a real screenshot in public/shots. `isPrivate` puts a
// lock on the repo link; drop it once the repo is public.
export const PROJECTS = [
  {
    key: "typegaram",
    shot: true,
    title: "TypeGaram",
    description:
      "A typing practice and racing web app with no sign-up. A custom typing engine tracks live WPM and accuracy, and each correct word moves your car in a real-time 3D race against bots. Results are saved in the browser and shown as interactive charts.",
    live: "https://typing-garam.vercel.app/",
    github: "https://github.com/Om-Joshi07/type-garam",
    isPrivate: true,
    stacks: [
      "Next.js",
      "React",
      "TypeScript",
      "Three.js",
      "Tailwind CSS",
      "Motion",
      "Recharts",
    ],
  },
  {
    key: "georelief",
    shot: true,
    title: "GeoRelief",
    description:
      "A disaster-relief coordination web app for Nepal, currently in development. Reporters post urgent needs and responders post available supplies; PostGIS matches them by type and distance, ranking needs by severity. Everything open appears on a live map, with role-based access and an English/Nepali interface.",
    live: "https://geo-relief-six.vercel.app/",
    github: "https://github.com/Om-Joshi07/Geo-Relief",
    isPrivate: true,
    stacks: [
      "Next.js",
      "React",
      "TypeScript",
      "Express",
      "PostgreSQL",
      "PostGIS",
      "Prisma",
      "Leaflet",
      "Three.js",
      "Tailwind CSS",
    ],
  },
  {
    key: "signal",
    title: "Intent-Driven Outbound Signal Engine",
    description:
      "An end-to-end system that mines live startup job boards for AI-engineering hiring signals and writes personalized cold outreach. It filters roles by intent, verifies company domains over DNS, validates gpt-4o-mini output against strict Pydantic schemas, and uses guardrails to reject weak copy before staging CRM-ready JSON.",
    stacks: [
      "Python",
      "Pydantic",
      "OpenAI API",
      "OpenRouter",
      "Requests",
      "BeautifulSoup",
    ],
  },
  {
    key: "rag",
    title: "RAG Chatbot",
    description:
      "A conversational PDF question-answering system that combines semantic vector search with BM25 keyword retrieval to give accurate, source-cited answers. It handles follow-up questions through session-based chat history, and runs through a FastAPI backend, a Streamlit interface and a CLI.",
    github: "https://github.com/Om-Joshi07/RAG-Pipeline",
    isPrivate: true,
    stacks: ["LangChain", "ChromaDB", "Pydantic", "FastAPI", "Streamlit", "Gemini"],
  },
  {
    key: "guardrail",
    title: "LLM Guardrail Robustness Tester",
    description:
      "An automated LLM safety testing pipeline that evaluates model responses against adversarial prompt patterns. LangGraph orchestrates the tests, each response is classified as secure or vulnerable, and every prompt, response, status and timestamp is stored in MySQL for audit and analysis.",
    github: "https://github.com/Om-Joshi07/exploit-model",
    isPrivate: true,
    stacks: [
      "LangGraph",
      "Hugging Face API",
      "MySQL",
      "PyMySQL",
      "Docker",
    ],
  },
  {
    key: "guardnet",
    title: "GuardNet Multi-Agent Fraud Detection",
    description:
      "A fraud detection system built during the GlobalIME Hackathon. Four specialized agents (Geo, Velocity, Graph and Synthesis) analyze each transaction from a different perspective, then allow, deny or conditionally permit it.",
    isPrivate: true,
    stacks: [
      "FastAPI",
      "Streamlit",
      "Redis",
      "Scikit-learn",
      "PostgreSQL",
      "Docker",
    ],
  },
  {
    key: "krishi",
    shot: true,
    title: "KrishiPath",
    description:
      "A web app for farmers with bilingual voice support and a reliable assistant. A RAG pipeline built with LangChain, FAISS and Gemini powers semantic search, while soil and weather APIs add real-time, location-specific insights.",
    github: "https://github.com/Om-Joshi07/KrishiPath",
    isPrivate: true,
    stacks: ["Django", "LangChain", "FAISS", "Gemini"],
  },
  {
    key: "shoppers",
    title: "Online Shoppers Purchasing Intention",
    description:
      "An end-to-end MLOps pipeline predicting a customer's real-time purchase intention. Built on an ELT architecture with One Big Table (OBT) storage for lightning-fast response times, automated data validation, and continuous model and data drift monitoring.",
    github: "https://github.com/Om-Joshi07/online_shoppes_purchasing_intention",
    isPrivate: true,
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
  {
    key: "calli",
    title: "CalliVision",
    description:
      "A mobile app for practicing calligraphy in the Ranjana Lipi script. Built with Flutter for an intuitive interface, it enables real-time interaction and works with backend APIs for a smooth experience.",
    github: "https://github.com/Om-Joshi07/Calli-Vision",
    isPrivate: true,
    stacks: [
      "Flutter",
      "Django",
      "OpenCV",
    ],
  },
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
    demo: {
      label: "View Figma design",
      href: "https://www.figma.com/design/jUpMklNkrTajS2QyVZdbH3/Untitled?node-id=0-1&t=W67h4WfPEmkZFp3v-1",
    },
    stacks: ["HTML", "CSS"],
  },
];

export const EMAIL = "omjoshi424566@gmail.com";
