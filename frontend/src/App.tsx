import { Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import BottomNavigation from '@mui/material/BottomNavigation';
import BottomNavigationAction from '@mui/material/BottomNavigationAction';
import RestaurantMenuIcon from '@mui/icons-material/RestaurantMenu';
import BarChartIcon from '@mui/icons-material/BarChart';
import { WeekSettingsProvider } from './context/WeekSettingsContext';
import { WeekPage } from './pages/WeekPage/WeekPage';
import { StatsPage } from './pages/StatsPage/StatsPage';

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const value = location.pathname === '/stats' ? 1 : 0;

  return (
    <WeekSettingsProvider>
      <div className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col">
        <div className="flex-1">
          <Routes>
            <Route path="/" element={<WeekPage />} />
            <Route path="/stats" element={<StatsPage />} />
            <Route path="*" element={<WeekPage />} />
          </Routes>
        </div>

        <BottomNavigation
          showLabels
          value={value}
          onChange={(_e, next) => navigate(next === 1 ? '/stats' : '/')}
          className="sticky bottom-0 z-10 border-t border-gray-200"
        >
          <BottomNavigationAction label="Woche" value={0} icon={<RestaurantMenuIcon />} />
          <BottomNavigationAction label="Statistik" value={1} icon={<BarChartIcon />} />
        </BottomNavigation>
      </div>
    </WeekSettingsProvider>
  );
}
