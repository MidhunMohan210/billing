import { Navigate, Route, Routes, useNavigate, useOutletContext, useParams } from "react-router-dom";
import { MASTER_ITEMS, MODULES } from "@/constants/navigation";
import Login from "@/pages/auth/Login";
import Register from "@/pages/auth/Register";
import Dashboard, { PlaceholderScreen } from "@/pages/Dashboard";
import CompanyMaster from "@/pages/masters/CompanyMaster";
import BranchMaster from "@/pages/masters/BranchMaster";
import ProtectedRoute from "@/routes/ProtectedRoute";

function CompanyRoute() {
  const { companies, canCreateCompany } = useOutletContext();
  return <CompanyMaster companies={companies} canCreateCompany={canCreateCompany} />;
}

function BranchRoute() {
  const { selectedCompany, branches, selectedBranchId } = useOutletContext();
  return <BranchMaster selectedCompany={selectedCompany} branches={branches} selectedBranchId={selectedBranchId} />;
}

function MasterPlaceholderRoute() {
  const { master } = useParams();
  const navigate = useNavigate();
  if (!MASTER_ITEMS.some((item) => item.id === master)) return <CompanyRoute />;
  return <PlaceholderScreen section="masters" master={master} onNavigate={navigate} />;
}

function ModulePlaceholderRoute() {
  const { section } = useParams();
  const navigate = useNavigate();
  if (!MODULES.some((module) => module.id === section) || section === "masters") return <CompanyRoute />;
  return <PlaceholderScreen section={section} onNavigate={navigate} />;
}

export default function AppRoutes({ isAuthenticated, user, onAuth, onLogout }) {
  return (
    <Routes>
      <Route path="/login" element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <Login onAuth={onAuth} />} />
      <Route path="/register" element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <Register onAuth={onAuth} />} />
      <Route element={<ProtectedRoute isAuthenticated={isAuthenticated} />}>
        <Route path="/dashboard" element={<Dashboard user={user} onLogout={onLogout} />}>
          <Route index element={<CompanyRoute />} />
          <Route path="masters" element={<CompanyRoute />} />
          <Route path="masters/company/*" element={<CompanyRoute />} />
          <Route path="masters/branch/*" element={<BranchRoute />} />
          <Route path="masters/:master/*" element={<MasterPlaceholderRoute />} />
          <Route path=":section/*" element={<ModulePlaceholderRoute />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to={isAuthenticated ? "/dashboard" : "/login"} replace />} />
    </Routes>
  );
}
