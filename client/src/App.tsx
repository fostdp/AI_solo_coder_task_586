import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import FormPage from './pages/FormPage';
import Preview from './pages/Preview';
import History from './pages/History';
import ShareTemplate from './pages/ShareTemplate';
import Collaboration from './pages/Collaboration';
import Reminders from './pages/Reminders';

export default function App() {
  return (
    <Router>
      <div className="min-h-screen bg-background">
        <Navbar />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/form/:templateId" element={<FormPage />} />
          <Route path="/preview/:recordId" element={<Preview />} />
          <Route path="/history" element={<History />} />
          <Route path="/share/:code" element={<ShareTemplate />} />
          <Route path="/collaboration/:templateId" element={<Collaboration />} />
          <Route path="/reminders" element={<Reminders />} />
        </Routes>
      </div>
    </Router>
  );
}
