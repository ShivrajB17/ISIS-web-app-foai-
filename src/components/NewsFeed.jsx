import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { Newspaper, Search, RefreshCw, AlertCircle, ExternalLink, Filter } from 'lucide-react';

const CACHE_KEY = 'news_cache';
const CACHE_DURATION = 15 * 60 * 1000; // 15 minutes

const NewsFeed = ({ onNewsLoaded }) => {
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('date'); // 'date' or 'source'
  const [visibleCount, setVisibleCount] = useState(5);

  const fetchNews = async (forceRefresh = false) => {
    setLoading(true);
    setError(null);
    
    if (!forceRefresh) {
      const cached = localStorage.getItem(CACHE_KEY);
      if (cached) {
        const { timestamp, data } = JSON.parse(cached);
        if (Date.now() - timestamp < CACHE_DURATION) {
          setArticles(data);
          processCategories(data);
          setLoading(false);
          return;
        }
      }
    }

    try {
      const apiKey = import.meta.env.VITE_NEWS_API_KEY;
      if (!apiKey) {
        throw new Error('NewsAPI key is missing in .env file.');
      }
      
      const res = await axios.get(`https://newsdata.io/api/1/news?apikey=${apiKey}&language=en&category=top,technology,science`);
      
      if (res.data.status === 'success') {
        const validArticles = res.data.results.map(item => ({
          title: item.title,
          url: item.link,
          urlToImage: item.image_url,
          description: item.description,
          publishedAt: item.pubDate,
          source: { name: item.source_name || item.source_id },
          author: item.creator ? item.creator[0] : null
        })).filter(a => a.title && a.url);
        setArticles(validArticles);
        processCategories(validArticles);
        
        // Cache data
        localStorage.setItem(CACHE_KEY, JSON.stringify({
          timestamp: Date.now(),
          data: validArticles
        }));
      } else {
        throw new Error(res.data.message || 'Failed to fetch news');
      }
    } catch (err) {
      // Provide fallback mock data if API fails or key is missing
      console.error(err);
      setError(err.message || 'Failed to load news.');
      
      // Provide dummy data so the UI doesn't break if no key
      const mockData = [
        {
          title: "NASA's James Webb Space Telescope discovers new exoplanet",
          source: { name: "Space.com" },
          author: "John Doe",
          publishedAt: new Date().toISOString(),
          urlToImage: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&q=80&w=1000",
          description: "The telescope has found a new Earth-like planet in a habitable zone.",
          url: "#"
        },
        {
          title: "SpaceX successfully launches Falcon 9",
          source: { name: "TechCrunch" },
          author: "Jane Smith",
          publishedAt: new Date(Date.now() - 3600000).toISOString(),
          urlToImage: "https://images.unsplash.com/photo-1541185933-ef5d8ed016c2?auto=format&fit=crop&q=80&w=1000",
          description: "Another successful deployment of Starlink satellites.",
          url: "#"
        }
      ];
      setArticles(mockData);
      processCategories(mockData);
    } finally {
      setLoading(false);
    }
  };

  const processCategories = (data) => {
    // Generate categories for the pie chart
    const categories = data.reduce((acc, article) => {
      const source = article.source?.name || 'Unknown';
      acc[source] = (acc[source] || 0) + 1;
      return acc;
    }, {});
    
    if (onNewsLoaded) {
      onNewsLoaded({ articles: data, categories });
    }
  };

  useEffect(() => {
    fetchNews();
  }, []);

  const filteredArticles = useMemo(() => {
    let result = [...articles];
    
    // Search
    if (searchTerm) {
      result = result.filter(a => 
        (a.title && a.title.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (a.description && a.description.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (a.source?.name && a.source.name.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }
    
    // Sort
    result.sort((a, b) => {
      if (sortBy === 'date') {
        return new Date(b.publishedAt) - new Date(a.publishedAt);
      } else {
        return (a.source?.name || '').localeCompare(b.source?.name || '');
      }
    });
    
    return result;
  }, [articles, searchTerm, sortBy]);

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-700 p-6 transition-colors duration-200">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-2">
          <Newspaper className="text-blue-500 w-6 h-6" />
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Latest News</h2>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input 
              type="text" 
              placeholder="Search news..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-4 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:text-white w-full sm:w-64"
            />
          </div>
          
          <select 
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-4 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:text-white"
          >
            <option value="date">Sort by Date</option>
            <option value="source">Sort by Source</option>
          </select>
          
          <button 
            onClick={() => fetchNews(true)}
            className="p-2 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors flex items-center justify-center gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg flex items-start gap-3">
          <AlertCircle className="text-amber-500 w-5 h-5 flex-shrink-0 mt-0.5" />
          <div className="text-amber-800 dark:text-amber-200 text-sm">
            <p className="font-semibold">Notice</p>
            <p>{error} Showing mock data instead.</p>
          </div>
        </div>
      )}

      {loading && articles.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="animate-pulse flex flex-col gap-4">
              <div className="h-48 bg-gray-200 dark:bg-slate-700 rounded-xl"></div>
              <div className="h-6 bg-gray-200 dark:bg-slate-700 rounded w-3/4"></div>
              <div className="h-4 bg-gray-200 dark:bg-slate-700 rounded w-1/4"></div>
            </div>
          ))}
        </div>
      ) : filteredArticles.length > 0 ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredArticles.slice(0, visibleCount).map((article, idx) => (
              <div key={idx} className="group bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-700 rounded-xl overflow-hidden hover:shadow-md transition-all duration-200 flex flex-col h-full">
                <div className="h-48 overflow-hidden bg-gray-100 dark:bg-slate-800 relative">
                  {article.urlToImage ? (
                    <img 
                      src={article.urlToImage} 
                      alt={article.title} 
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      onError={(e) => { e.target.style.display = 'none'; }}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-400">
                      <Newspaper className="w-12 h-12 opacity-50" />
                    </div>
                  )}
                  <div className="absolute top-3 left-3 bg-blue-600 text-white text-xs font-bold px-2 py-1 rounded">
                    {article.source?.name || 'News'}
                  </div>
                </div>
                
                <div className="p-5 flex flex-col flex-grow">
                  <h3 className="font-bold text-gray-900 dark:text-white text-lg mb-2 line-clamp-2">
                    {article.title}
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400 text-sm mb-4 line-clamp-3 flex-grow">
                    {article.description || 'No description available for this article.'}
                  </p>
                  
                  <div className="flex items-center justify-between mt-auto pt-4 border-t border-gray-100 dark:border-slate-800">
                    <div className="text-xs text-gray-500 dark:text-gray-400 flex flex-col">
                      <span>{article.author ? `By ${article.author}` : ''}</span>
                      <span>{new Date(article.publishedAt).toLocaleDateString()}</span>
                    </div>
                    
                    <a 
                      href={article.url} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 transition-colors"
                    >
                      Read More <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
          
          {visibleCount < filteredArticles.length && (
            <div className="mt-8 flex justify-center">
              <button 
                onClick={() => setVisibleCount(prev => prev + 5)}
                className="px-6 py-2 bg-gray-100 dark:bg-slate-700 hover:bg-gray-200 dark:hover:bg-slate-600 text-gray-800 dark:text-white font-medium rounded-full transition-colors"
              >
                Load More Articles
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="text-center py-12 text-gray-500 dark:text-gray-400">
          No articles found matching your criteria.
        </div>
      )}
    </div>
  );
};

export default NewsFeed;
