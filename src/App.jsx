import ServerSessionBridge from './components/ServerSessionBridge';
import useNumberInputGuard from './hooks/useNumberInputGuard';
import AppRoutes from './routes/AppRoutes';

function App() {
  useNumberInputGuard();

  return (
    <>
      <ServerSessionBridge />
      <AppRoutes />
    </>
  );
}

export default App;
