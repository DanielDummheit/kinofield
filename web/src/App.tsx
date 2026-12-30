import { useEffect } from 'react';
import { HashRouter, Route, Routes, useLocation } from 'react-router-dom';
import Home from './pages/Home';
import Studio from './pages/Studio';
import Explore from './pages/Explore';
import Generations from './pages/Generations';
import Pricing from './pages/Pricing';
import VideoLanding from './pages/VideoLanding';

function ScrollManager() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const id = hash.slice(1);
      window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }), 80);
      return;
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

// HashRouter keeps deep links working on static hosts (GitHub Pages) with no server rewrites.
export default function App() {
  return (
    <HashRouter>
      <ScrollManager />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/studio" element={<Studio />} />
        <Route path="/generate" element={<Studio />} />
        <Route path="/explore" element={<Explore />} />
        <Route path="/effects" element={<Explore />} />
        <Route path="/generations" element={<Generations />} />
        <Route path="/pricing" element={<Pricing />} />
        <Route path="/ai/video" element={<VideoLanding />} />
        <Route path="*" element={<Home />} />
      </Routes>
    </HashRouter>
  );
}
