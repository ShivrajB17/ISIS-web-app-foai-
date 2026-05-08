import { useState, useEffect } from 'react';
import { Moon, Sun, LayoutDashboard } from 'lucide-react';
import ISSTracker from './components/ISSTracker';
import NewsFeed from './components/NewsFeed';
import DashboardCharts from './components/DashboardCharts';
import Chatbot from './components/Chatbot';

function App() {
  const [darkMode, setDarkMode] = useState(false);
  const [issDataHistory, setIssDataHistory] = useState([]);
  const [newsData, setNewsData] = useState({ articles: [], categories: {} });

  // Initialize theme from localStorage
  useEffect(() => {
    const isDark = localStorage.getItem('theme') === 'dark';
    setDarkMode(isDark);
    if (isDark) {
      document.body.classList.add('dark');
    } else {
      document.body.classList.remove('dark');
    }
  }, []);

  const toggleTheme = () => {
    const newTheme = !darkMode;
    setDarkMode(newTheme);
    if (newTheme) {
      document.body.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.body.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  };

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="bg-white dark:bg-slate-800 shadow-sm sticky top-0 z-50 transition-colors duration-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <LayoutDashboard className="h-8 w-8 text-blue-500" />
              <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-500 to-indigo-600">
                Space & News Hub
              </h1>
            </div>
            <button
              onClick={toggleTheme}
              className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-slate-700 transition-colors"
              aria-label="Toggle Dark Mode"
            >
              {darkMode ? (
                <Sun className="h-5 w-5 text-yellow-400" />
              ) : (
                <Moon className="h-5 w-5 text-slate-600" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        
        {/* Top row: Map (span 2 on large) and Charts (span 1) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <ISSTracker onDataUpdate={(data) => {
              setIssDataHistory(prev => {
                const updated = [...prev, data];
                return updated.slice(-30); // Keep last 30 for charts
              });
            }} />
          </div>
          <div className="lg:col-span-1">
            <DashboardCharts issHistory={issDataHistory} newsCategories={newsData.categories} />
          </div>
        </div>

        {/* Bottom row: News Feed */}
        <div>
          <NewsFeed onNewsLoaded={(data) => setNewsData(data)} />
        </div>

      </main>

      {/* Chatbot overlay */}
      <Chatbot 
        currentIssData={issDataHistory[issDataHistory.length - 1]} 
        currentNews={newsData.articles} 
      />
    </div>
  );
}

export default App;
