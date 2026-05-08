import React, { useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { Activity, PieChart as PieChartIcon } from 'lucide-react';

const COLORS = ['#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899'];

const DashboardCharts = ({ issHistory, newsCategories }) => {
  // Format ISS History for Recharts
  const speedData = useMemo(() => {
    return issHistory.map(point => {
      const date = new Date(point.timestamp * 1000);
      return {
        time: `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}:${date.getSeconds().toString().padStart(2, '0')}`,
        speed: point.speed,
      };
    });
  }, [issHistory]);

  // Format News Data for Recharts
  const pieData = useMemo(() => {
    return Object.keys(newsCategories).map(key => ({
      name: key,
      value: newsCategories[key]
    })).filter(item => item.name && item.value > 0);
  }, [newsCategories]);

  return (
    <div className="space-y-8">
      {/* ISS Speed Chart */}
      <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-700 transition-colors duration-200">
        <div className="flex items-center gap-2 mb-6">
          <Activity className="text-red-500" />
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">ISS Speed Trend</h2>
        </div>
        <div className="h-64">
          {speedData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={speedData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" className="dark:stroke-slate-600" />
                <XAxis dataKey="time" stroke="#9ca3af" fontSize={12} tickLine={false} />
                <YAxis stroke="#9ca3af" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: 'rgba(30, 41, 59, 0.9)', color: '#fff', borderRadius: '8px', border: 'none' }}
                  itemStyle={{ color: '#fff' }}
                />
                <Line 
                  type="monotone" 
                  dataKey="speed" 
                  stroke="#ef4444" 
                  strokeWidth={3} 
                  dot={false}
                  activeDot={{ r: 6 }} 
                  isAnimationActive={false} // Disable animation for live updates to prevent jitter
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-gray-400">
              Awaiting speed data...
            </div>
          )}
        </div>
      </div>

      {/* News Distribution Chart */}
      <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-700 transition-colors duration-200">
        <div className="flex items-center gap-2 mb-6">
          <PieChartIcon className="text-purple-500" />
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">News Distribution</h2>
        </div>
        <div className="h-64">
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: 'rgba(30, 41, 59, 0.9)', color: '#fff', borderRadius: '8px', border: 'none' }}
                />
                <Legend verticalAlign="bottom" height={36} iconType="circle" />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-gray-400">
              Loading news distribution...
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DashboardCharts;
