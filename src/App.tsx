import { BrowserRouter } from 'react-router-dom';
import { AppProvider } from './services/AppContext';
import { AppRoutes } from './routes/AppRoutes';
import { ToastContainer } from './components/ui/ToastContainer';

export function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <AppRoutes />
        <ToastContainer />
      </AppProvider>
    </BrowserRouter>
  );
}

export default App;
