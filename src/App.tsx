import { useEffect } from "react";
import { Link, Route, Routes, useLocation } from "react-router-dom";
import { BottomNav } from "./components/BottomNav";
import { GiveFeedback } from "./components/GiveFeedback";
import { LogoMark } from "./components/LogoMark";
import { Splash } from "./components/Splash";
import { APP_NAME } from "./config";
import { CityPage } from "./pages/CityPage";
import { ComparePage } from "./pages/ComparePage";
import { ExplorePage } from "./pages/ExplorePage";
import { MethodsPage } from "./pages/MethodsPage";
import { StoryPage } from "./pages/StoryPage";

export function App() {
  const location = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <>
      <Splash />
      <div className="app">
        <a className="skip" href="#content">
          Skip to content
        </a>
        <div className="feedback-bar">
          <GiveFeedback />
        </div>
        {location.pathname !== "/" ? (
          <header className="mast">
            <div className="wrap topbar">
              <Link className="wordmark" to="/">
                <LogoMark size={36} />
                {APP_NAME}
              </Link>
            </div>
          </header>
        ) : null}
        <main id="content">
          <Routes>
            <Route path="/" element={<ExplorePage />} />
            <Route path="/city/:id" element={<CityPage />} />
            <Route path="/compare" element={<ComparePage />} />
            <Route path="/story" element={<StoryPage />} />
            <Route path="/methods" element={<MethodsPage />} />
            <Route path="*" element={<ExplorePage />} />
          </Routes>
        </main>
        <BottomNav />
      </div>
    </>
  );
}
