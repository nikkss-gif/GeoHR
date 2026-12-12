import React from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { ToastProvider } from '@/contexts/ToastContext';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { CompanyProvider } from '@/contexts/CompanyContext';
import { AppLayout } from '@/layouts/AppLayout';
import { LoginPage } from '@/pages/auth/LoginPage';
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage';

import { AdminDashboardPage } from '@/pages/admin/AdminDashboardPage';
import { EmployeesPage } from '@/pages/admin/EmployeesPage';
import { EmployeeProfilePage } from '@/pages/admin/EmployeeProfilePage';
import { DepartmentsPage } from '@/pages/admin/DepartmentsPage';
import { AttendancePage } from '@/pages/admin/AttendancePage';
import { LeavesPage } from '@/pages/admin/LeavesPage';
import { HolidaysPage } from '@/pages/admin/HolidaysPage';
import { PayrollPage } from '@/pages/admin/PayrollPage';
import { DocumentsPage } from '@/pages/admin/DocumentsPage';
import { ActivityLogsPage } from '@/pages/admin/ActivityLogsPage';
import { ReportsPage } from '@/pages/admin/ReportsPage';
import { SettingsPage } from '@/pages/admin/SettingsPage';
import OrgChartPage from '@/pages/admin/OrgChartPage';
import ProjectsPage from '@/pages/admin/ProjectsPage';
import RecruitmentPage from '@/pages/admin/RecruitmentPage';

import { EmployeeDashboardPage } from '@/pages/employee/EmployeeDashboardPage';
import { MyProfilePage } from '@/pages/employee/MyProfilePage';
import { MyAttendancePage } from '@/pages/employee/MyAttendancePage';
import { MyLeavesPage } from '@/pages/employee/MyLeavesPage';
import { MyPayrollPage } from '@/pages/employee/MyPayrollPage';
import { MyDocumentsPage } from '@/pages/employee/MyDocumentsPage';
import { NotificationsPage } from '@/pages/employee/NotificationsPage';

function FullPageLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="flex items-center gap-3 text-sm text-muted-foreground">
        <div className="h-5 w-5 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
        <span>Loading GeoHR...</span>
      </div>
    </div>
  );
}

function RequireAuth() {
  const { user, loading } = useAuth();
  if (loading) return <FullPageLoader />;
  if (!user) return <Navigate to="/login" replace />;
  return <Outlet />;
}

function RequireRole({ role }) {
  const { user, loading } = useAuth();
  if (loading) return <FullPageLoader />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== role) {
    return <Navigate to={user.role === 'ADMIN' ? '/admin/dashboard' : '/portal/dashboard'} replace />;
  }
  return <Outlet />;
}

function PublicOnly() {
  const { user, loading } = useAuth();
  if (loading) return <FullPageLoader />;
  if (user) {
    return <Navigate to={user.role === 'ADMIN' ? '/admin/dashboard' : '/portal/dashboard'} replace />;
  }
  return <Outlet />;
}

function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <FullPageLoader />;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === 'ADMIN' ? '/admin/dashboard' : '/portal/dashboard'} replace />;
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <CompanyProvider>
            <BrowserRouter>
              <Routes>
                <Route path="/" element={<HomeRedirect />} />

                <Route element={<PublicOnly />}>
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                </Route>

                {/* HR / Admin Portal */}
                <Route element={<RequireAuth />}>
                  <Route element={<RequireRole role="ADMIN" />}>
                    <Route element={<AppLayout />}>
                      <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
                      <Route path="/admin/employees" element={<EmployeesPage />} />
                      <Route path="/admin/employees/:id" element={<EmployeeProfilePage />} />
                      <Route path="/admin/departments" element={<DepartmentsPage />} />
                      <Route path="/admin/org-chart" element={<OrgChartPage />} />
                      <Route path="/admin/projects" element={<ProjectsPage />} />
                      <Route path="/admin/recruitment" element={<RecruitmentPage />} />
                      <Route path="/admin/attendance" element={<AttendancePage />} />
                      <Route path="/admin/leaves" element={<LeavesPage />} />
                      <Route path="/admin/holidays" element={<HolidaysPage />} />
                      <Route path="/admin/payroll" element={<PayrollPage />} />
                      <Route path="/admin/documents" element={<DocumentsPage />} />
                      <Route path="/admin/notifications" element={<NotificationsPage />} />
                      <Route path="/admin/activity-logs" element={<ActivityLogsPage />} />
                      <Route path="/admin/reports" element={<ReportsPage />} />
                      <Route path="/admin/settings" element={<SettingsPage />} />
                    </Route>
                  </Route>

                  {/* Employee Self-Service Portal */}
                  <Route element={<RequireRole role="EMPLOYEE" />}>
                    <Route element={<AppLayout />}>
                      <Route path="/portal/dashboard" element={<EmployeeDashboardPage />} />
                      <Route path="/portal/profile" element={<MyProfilePage />} />
                      <Route path="/portal/attendance" element={<MyAttendancePage />} />
                      <Route path="/portal/leaves" element={<MyLeavesPage />} />
                      <Route path="/portal/payroll" element={<MyPayrollPage />} />
                      <Route path="/portal/documents" element={<MyDocumentsPage />} />
                      <Route path="/portal/notifications" element={<NotificationsPage />} />
                    </Route>
                  </Route>
                </Route>

                <Route path="*" element={<HomeRedirect />} />
              </Routes>
            </BrowserRouter>
          </CompanyProvider>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
