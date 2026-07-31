import { Routes, Route, Navigate } from 'react-router-dom';
import Sidebar from './components/Sidebar.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Contracts from './pages/Contracts.jsx';
import Tracker from './pages/Tracker.jsx';
import RateCalculator from './pages/RateCalculator.jsx';
import Activity from './pages/Activity.jsx';

export default function App() {
  return (
    <div className="app-shell">
      <Sidebar />
      <div className="main">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route
            path="/signed"
            element={
              <Contracts
                defaultStatus="Signed"
                pageTitle="Signed Contracts (Green)"
                pageSubtitle="Signed contracts — for follow-up tracking, terms, and invoicing."
              />
            }
          />
          <Route
            path="/estimates"
            element={
              <Contracts
                defaultStatus="Sent Estimates"
                pageTitle="Sent Estimates (Blue)"
                pageSubtitle="Contracts where estimates have been sent to clients."
              />
            }
          />
          <Route
            path="/proposed"
            element={
              <Contracts
                defaultStatus="Prospect"
                pageTitle="Proposed / Not Signed (White)"
                pageSubtitle="Proposed contracts — for everyone to check and review proposals."
              />
            }
          />
          <Route
            path="/contracts"
            element={
              <Contracts
                defaultStatus=""
                pageTitle="All Contracts (Master Sheet)"
                pageSubtitle="Combined view of all Green (Signed), Blue (Estimates), and White (Not Signed) contracts."
              />
            }
          />
          <Route path="/tracker" element={<Tracker />} />
          <Route path="/calculator" element={<RateCalculator />} />
          <Route path="/activity" element={<Activity />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </div>
  );
}
