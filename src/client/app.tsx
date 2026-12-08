import { useEffect } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { AppNav, reportLocation } from "@clawnify/app/client";
import Matters from "./routes/matters";
import Matter from "./routes/matter";
import ReviewGrid from "./routes/review";
import Redline from "./routes/redline";
import Workflows from "./routes/workflows";
import Settings from "./routes/settings";

// One nav: inside the Clawnify dashboard its sidebar draws these sections, and
// anywhere else the SDK's own rail draws them. The hidden home item is what the
// app's name opens; Matters stays a row of its own so it is never only behind
// the brand.
const HOST_NAV = [{ items: [
  { id: "home", label: "Matters", href: "/matters", home: true },
  { id: "matters", label: "Matters", icon: "briefcase", href: "/matters" },
  { id: "workflows", label: "Workflows", icon: "list-checks", href: "/workflows" },
  { id: "settings", label: "Settings", icon: "settings", href: "/settings" },
] }];

function activeSection(pathname: string): string {
  if (pathname.startsWith("/workflows")) return "workflows";
  if (pathname.startsWith("/settings")) return "settings";
  return "matters";
}

export default function App() {
  const location = useLocation();
  const navigate = useNavigate();

  // Report every route, including the open matter, review or redline, so a
  // reload of the dashboard reopens the same screen.
  useEffect(() => {
    reportLocation(location.pathname + location.search);
  }, [location.pathname, location.search]);

  return (
    <div className="flex min-h-dvh flex-col md:flex-row">
      <AppNav
        title="OpenCounsel"
        icon="briefcase"
        groups={HOST_NAV}
        active={activeSection(location.pathname)}
        onNavigate={(item) => navigate(item.href!)}
      />

      <main className="min-w-0 flex-1">
        <Routes>
          <Route path="/" element={<Navigate to="/matters" replace />} />
          <Route path="/matters" element={<Matters />} />
          <Route path="/matters/:id" element={<Matter />} />
          <Route path="/reviews/:id" element={<ReviewGrid />} />
          <Route path="/documents/:id/redline" element={<Redline />} />
          <Route path="/workflows" element={<Workflows />} />
          <Route path="/settings" element={<Settings />} />
        </Routes>
      </main>
    </div>
  );
}
