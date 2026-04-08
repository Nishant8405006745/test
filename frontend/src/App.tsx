import type { ReactNode } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { useSessionStore } from "@/stores/session-store";
import LoginPage from "@/pages/LoginPage";
import SignupPage from "@/pages/SignupPage";
import ForgotPasswordPage from "@/pages/ForgotPasswordPage";
import AppLayout from "@/layouts/AppLayout";
import DashboardPage from "@/pages/DashboardPage";
import InventoryPage from "@/pages/InventoryPage";
import InvoicesPage from "@/pages/InvoicesPage";
import CustomersPage from "@/pages/CustomersPage";
import AdminPage from "@/pages/AdminPage";
import OnboardingPage from "@/pages/OnboardingPage";
import PlaceholderPage from "@/pages/PlaceholderPage";
import ProfilePage from "@/pages/ProfilePage";
import LandingPage from "@/pages/LandingPage";
import ProductsPage from "@/pages/ProductsPage";
import ProductDetailsPage from "@/pages/ProductDetailsPage";

function Protected({ children }: { children: ReactNode }) {
  const session = useSessionStore((s) => s.session);
  if (!session) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route
        path="/app"
        element={
          <Protected>
            <AppLayout />
          </Protected>
        }
      >
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="onboarding" element={<OnboardingPage />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="live-tracking" element={<PlaceholderPage title="Live Tracking" />} />
        <Route path="notifications" element={<PlaceholderPage title="Notifications" />} />
        <Route path="messages" element={<PlaceholderPage title="Messages" />} />
        <Route path="products" element={<ProductsPage />} />
        <Route path="products/:id" element={<ProductDetailsPage />} />
        <Route path="inventory" element={<InventoryPage />} />
        <Route path="po-so" element={<PlaceholderPage title="PO & SO" />} />
        <Route path="invoices" element={<InvoicesPage />} />
        <Route path="sales" element={<PlaceholderPage title="Sales" />} />
        <Route path="purchases" element={<PlaceholderPage title="Purchase" />} />
        <Route path="billing" element={<PlaceholderPage title="Billing" />} />
        <Route path="shipping" element={<PlaceholderPage title="Shipping" />} />
        <Route path="returns" element={<PlaceholderPage title="Returns" />} />
        <Route path="customers" element={<CustomersPage />} />
        <Route path="ledger" element={<PlaceholderPage title="Ledger" />} />
        <Route path="accounting" element={<PlaceholderPage title="Accounting" />} />
        <Route path="payments" element={<PlaceholderPage title="Payments" />} />
        <Route path="expense" element={<PlaceholderPage title="Expences" />} />
        <Route path="reports" element={<PlaceholderPage title="Report" />} />
        <Route path="hr" element={<PlaceholderPage title="HR Department" />} />
        <Route path="email-marketing" element={<PlaceholderPage title="Email Marketing" />} />
        <Route path="push-notification" element={<PlaceholderPage title="Push Notification" />} />
        <Route path="help" element={<PlaceholderPage title="Help Centre" />} />
        <Route path="support" element={<PlaceholderPage title="Support" />} />
        <Route path="faqs" element={<PlaceholderPage title="FAQs" />} />
        <Route path="token" element={<PlaceholderPage title="Token" />} />
        <Route path="docs" element={<PlaceholderPage title="Docs" />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="settings" element={<PlaceholderPage title="Settings" />} />
        <Route path="admin-panel" element={<AdminPage />} />
        <Route path="role-permissions" element={<PlaceholderPage title="Role Permission" />} />
        <Route path="permission-control" element={<PlaceholderPage title="Permission Control" />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
