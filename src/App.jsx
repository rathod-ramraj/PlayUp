import { BrowserRouter, Route, Routes } from 'react-router-dom';
import SiteIntro from './components/common/TrailerIntro';
import CricketEmbedPage from './pages/CricketEmbedPage';
import HomePage from './pages/HomePage';
import MatchesPage from './pages/MatchesPage';
import PlayUpAltPage from './pages/PlayUpAltPage';
import SportsPage from './pages/SportsPage';
import WillowPage from './pages/WillowPage';

export default function App() {
  return (
    <BrowserRouter>
      <SiteIntro />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/index.html" element={<HomePage />} />

        <Route path="/matches" element={<MatchesPage />} />
        <Route path="/matches.html" element={<MatchesPage />} />

        <Route path="/cricket/playup" element={<PlayUpAltPage />} />
        <Route path="/cricket/playup.html" element={<PlayUpAltPage />} />
        <Route path="/playup" element={<PlayUpAltPage />} />
        <Route path="/playup.html" element={<PlayUpAltPage />} />

        <Route path="/cricket/willow" element={<WillowPage />} />
        <Route path="/cricket/willow.html" element={<WillowPage />} />

        <Route path="/cricket/sports" element={<SportsPage />} />
        <Route path="/cricket/sports.html" element={<SportsPage />} />

        <Route path="/cricket/eng" element={<CricketEmbedPage preset="eng" />} />
        <Route path="/cricket/eng.html" element={<CricketEmbedPage preset="eng" />} />

        <Route path="/cricket/ssphd2" element={<CricketEmbedPage preset="ssphd2" />} />
        <Route path="/cricket/ssphd2.html" element={<CricketEmbedPage preset="ssphd2" />} />

        <Route path="/cricket/sonyLivEng" element={<CricketEmbedPage preset="sonyLivEng" />} />
        <Route path="/cricket/sonyLivEng.html" element={<CricketEmbedPage preset="sonyLivEng" />} />

        <Route path="/cricket/sonyLivHin" element={<CricketEmbedPage preset="sonyLivHin" />} />
        <Route path="/cricket/sonyLivHin.html" element={<CricketEmbedPage preset="sonyLivHin" />} />

        <Route path="/cricket/sonyLivtel" element={<CricketEmbedPage preset="sonyLivtel" />} />
        <Route path="/cricket/sonyLivtel.html" element={<CricketEmbedPage preset="sonyLivtel" />} />

        <Route path="*" element={<HomePage />} />
      </Routes>
    </BrowserRouter>
  );
}
