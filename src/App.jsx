import { useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import Create from './pages/Create';
import Tree from './pages/Tree';
import Support from './pages/Support';
import Legal from './pages/Legal';

export default function App() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/create" element={<Create />} />
        <Route path="/u/:slug" element={<Tree />} />
        <Route path="/u/:slug/owner" element={<Tree owner />} />
        <Route path="/support" element={<Support />} />
        <Route path="/privacy" element={<Legal page="privacy" />} />
        <Route path="/terms" element={<Legal page="terms" />} />
        <Route path="*" element={<Home />} />
      </Routes>
    </Layout>
  );
}
