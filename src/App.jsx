import { MotionConfig } from "framer-motion";
import NavBar from "./components/NavBar/NavBar";
import Footer from "./components/Footer/Footer";
import Home from "./components/Home/Home";

function App() {
  return (
    <MotionConfig reducedMotion="user">
      <NavBar />
      <Home />
      <Footer />
    </MotionConfig>
  );
}

export default App;
