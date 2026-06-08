import { Route, Routes } from 'react-router-dom';
import RequireAdmin from '../components/guards/RequireAdmin';
import RequireAuth from '../components/guards/RequireAuth';
import RequireDelinquentEncoder from '../components/guards/RequireDelinquentEncoder';
import RequireMainEncoder from '../components/guards/RequireMainEncoder';
import RequireRecordsAccess from '../components/guards/RequireRecordsAccess';
import MainLayout from '../layouts/MainLayout';
import AdminAccountsPage from '../pages/admin/AdminAccountsPage';
import AdminDashboardPage from '../pages/admin/AdminDashboardPage';
import AdminMonthlyExpensesPage from '../pages/admin/AdminMonthlyExpensesPage';
import AddNewAccount from '../pages/transmittal/AddNewAccount';
import DelinquentQueuePage from '../pages/delinquent/DelinquentQueuePage';
import DelinquentTaskPage from '../pages/delinquent/DelinquentTaskPage';
import FirstRunSetupPage from '../pages/auth/FirstRunSetupPage';
import HomeEntryPage from '../pages/auth/HomeEntryPage';
import LoginPage from '../pages/auth/LoginPage';
import Records from '../pages/records/Records';
import StatementOfClientsPayment from '../pages/records/StatementOfClientsPayment';
import Transmittal from '../pages/transmittal/Transmittal';

function AppRoutes() {
  return (
    <Routes>
      <Route path="/setup" element={<FirstRunSetupPage />} />
      <Route path="/login" element={<LoginPage />} />

      <Route element={<RequireAuth />}>
        <Route element={<MainLayout />}>
          <Route path="/" element={<HomeEntryPage />} />
          <Route element={<RequireAdmin />}>
            <Route path="/admin" element={<AdminMonthlyExpensesPage />} />
            <Route path="/admin/revenue" element={<AdminMonthlyExpensesPage />} />
            <Route path="/admin/monthly-expenses" element={<AdminMonthlyExpensesPage />} />
            <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
          </Route>
          <Route element={<RequireRecordsAccess />}>
            <Route path="/transmittal-records" element={<Records />} />
            <Route
              path="/statement-of-clients-payment/:transmittalId"
              element={<StatementOfClientsPayment />}
            />
            <Route
              path="/statement-of-payment/:transmittalId"
              element={<StatementOfClientsPayment />}
            />
          </Route>
          <Route element={<RequireMainEncoder />}>
            <Route path="/transmittal" element={<Transmittal />} />
            <Route path="/add-new-account" element={<AddNewAccount />} />
            <Route path="/staff" element={<AdminAccountsPage />} />
            <Route path="/admin/accounts" element={<AdminAccountsPage />} />
            <Route path="/admin/accounts-and-roles" element={<AdminAccountsPage />} />
          </Route>
          <Route element={<RequireDelinquentEncoder />}>
            <Route path="/delinquent" element={<DelinquentQueuePage />} />
            <Route path="/delinquent/:taskId" element={<DelinquentTaskPage />} />
          </Route>
        </Route>
      </Route>
    </Routes>
  );
}

export default AppRoutes;
