import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { Dashboard } from "./pages/Dashboard";
import { Transactions } from "./pages/Transactions";
import { WalletDetail } from "./pages/WalletDetail";
import { Predictions } from "./pages/Predictions";
import { Wallets } from "./pages/Wallets";
import { Markets } from "./pages/Markets";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="transactions" element={<Transactions />} />
          <Route path="wallets" element={<Wallets />} />
          <Route path="wallets/:address" element={<WalletDetail />} />
          <Route path="markets" element={<Markets />} />
          <Route path="predictions" element={<Predictions />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
