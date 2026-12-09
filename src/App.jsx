import { Routes, Route, Navigate } from "react-router-dom";
import Layout from "./components/Layout.jsx";
import Home from "./pages/Home.jsx";
import Freelancing from "./pages/Freelancing.jsx";
import NetworkMarketing from "./pages/NetworkMarketing.jsx";
import WhoWeAre from "./pages/WhoWeAre.jsx";
import Gallery from "./pages/Gallery.jsx";
import { GalleryManagement } from "./pages/GalleryAdmin.jsx";
import Stories from "./pages/Stories.jsx";
import { StoriesManagement } from "./pages/StoriesAdmin.jsx";
import Join from "./pages/Join.jsx";
import Orientation from "./pages/Orientation.jsx";
import AdminWorkspace from "./pages/AdminWorkspace.jsx";
import { Overview, Prospects, Analytics, Settings } from "./pages/AdminSections.jsx";
import BusinessToolkitTool from "./pages/BusinessToolkitTool.jsx";
import FAQ from "./pages/FAQ.jsx";
import Disclaimer from "./pages/Disclaimer.jsx";
import Privacy from "./pages/Privacy.jsx";
import NotFound from "./pages/NotFound.jsx";

function App() {
  return (
    <Routes>
      <Route path="/admin" element={<AdminWorkspace />}>
        <Route index element={<Overview />} />
        <Route path="prospects" element={<Prospects />} />
        <Route path="follow-ups" element={<Prospects key="followups" followups />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="gallery" element={<GalleryManagement />} />
        <Route path="stories" element={<StoriesManagement />} />
        <Route path="settings" element={<Settings />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Route>
      <Route path="/prospects-admin" element={<Navigate to="/admin/prospects" replace />} />
      <Route path="/gallery-admin" element={<Navigate to="/admin/gallery" replace />} />
      <Route path="/stories-admin" element={<Navigate to="/admin/stories" replace />} />
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/freelancing" element={<Freelancing />} />
        <Route path="/network-marketing" element={<NetworkMarketing />} />
        <Route path="/who-we-are" element={<WhoWeAre />} />
        <Route path="/leadership" element={<Navigate to="/who-we-are" replace />} />
        <Route path="/gallery" element={<Gallery />} />
        <Route path="/stories" element={<Stories />} />
        <Route path="/join" element={<Join />} />
        <Route path="/orientation" element={<Orientation />} />
        <Route path="/refer" element={<Navigate to="/orientation" replace />} />
        <Route
          path="/business-toolkit/:slug"
          element={<BusinessToolkitTool />}
        />
        <Route path="/faq" element={<FAQ />} />
        <Route path="/disclaimer" element={<Disclaimer />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}

export default App;
