import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { MessageSquare, X, Send, Trash2, Bot, User, Loader2 } from 'lucide-react';

const CHAT_CACHE_KEY = 'chat_history';

const Chatbot = ({ currentIssData, currentNews }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);

  // Load history
  useEffect(() => {
    const saved = localStorage.getItem(CHAT_CACHE_KEY);
    if (saved) {
      setMessages(JSON.parse(saved));
    } else {
      setMessages([{
        role: 'bot',
        content: 'Hello! I am your Dashboard AI. Ask me about the current ISS location, speed, or the latest news displayed on this dashboard.'
      }]);
    }
  }, []);

  // Save history (last 30)
  useEffect(() => {
    if (messages.length > 0) {
      const last30 = messages.slice(-30);
      localStorage.setItem(CHAT_CACHE_KEY, JSON.stringify(last30));
    }
  }, [messages]);

  // Auto-scroll to bottom
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isLoading]);

  const clearChat = () => {
    const initialMsg = [{
      role: 'bot',
      content: 'Chat history cleared. How can I help you with the dashboard data today?'
    }];
    setMessages(initialMsg);
    localStorage.setItem(CHAT_CACHE_KEY, JSON.stringify(initialMsg));
  };

  const handleSend = async (e) => {
    e?.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setIsLoading(true);

    try {
      const token = import.meta.env.VITE_AI_TOKEN;
      if (!token) {
        throw new Error('Hugging Face API token is missing');
      }

      // Prepare context from dashboard
      const newsContext = currentNews?.slice(0, 5).map(n => `- ${n.title} (Source: ${n.source?.name})`).join('\n') || 'No news available.';
      const issContext = currentIssData ? 
        `Latitude: ${currentIssData.lat.toFixed(4)}, Longitude: ${currentIssData.lng.toFixed(4)}, Speed: ${Math.round(currentIssData.speed)} km/h.` : 
        'ISS data currently unavailable.';

      const systemPrompt = `You are a helpful AI assistant for a dashboard. You MUST ONLY answer based on the following provided dashboard data. Do not use any outside knowledge, do not browse the internet, and do not guess. If the user asks something not related to this data, politely tell them you can only answer questions about the dashboard data.

Current Dashboard Data:
ISS Live Status: ${issContext}
Latest News Headlines: 
${newsContext}

User Question: ${userMessage}
Please provide a concise answer based ONLY on the above data.`;

      // Hugging Face API call (Mistral Instruct format uses [INST] tokens)
      const formattedPrompt = `<s>[INST] ${systemPrompt} [/INST]`;

      const response = await axios.post(
        'https://api-inference.huggingface.co/models/mistralai/Mistral-7B-Instruct-v0.2',
        { 
          inputs: formattedPrompt,
          parameters: {
            max_new_tokens: 250,
            temperature: 0.1,
            return_full_text: false
          }
        },
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          }
        }
      );

      let botResponse = response.data[0]?.generated_text || "I'm sorry, I couldn't generate a response.";
      
      setMessages(prev => [...prev, { role: 'bot', content: botResponse.trim() }]);

    } catch (error) {
      console.error('Chat API Error:', error);
      let errorMsg = "Sorry, I'm having trouble connecting to my AI brain.";
      if (error.message.includes('token')) {
        errorMsg = "API token is missing. Please check the .env configuration.";
      }
      setMessages(prev => [...prev, { role: 'bot', content: errorMsg }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      {/* Floating Button */}
      <button
        onClick={() => setIsOpen(true)}
        className={`fixed bottom-6 right-6 p-4 rounded-full bg-blue-600 text-white shadow-lg hover:bg-blue-700 hover:scale-105 hover:shadow-xl transition-all duration-300 z-40 ${isOpen ? 'opacity-0 pointer-events-none scale-75' : 'opacity-100 scale-100'}`}
        aria-label="Open AI Chatbot"
      >
        <MessageSquare className="w-6 h-6" />
      </button>

      {/* Chat Window */}
      <div 
        className={`fixed bottom-6 right-6 w-full max-w-sm md:max-w-md bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-700 flex flex-col overflow-hidden transition-all duration-300 transform origin-bottom-right z-50 ${isOpen ? 'scale-100 opacity-100' : 'scale-0 opacity-0 pointer-events-none'}`}
        style={{ height: '500px', maxHeight: 'calc(100vh - 48px)' }}
      >
        {/* Header */}
        <div className="bg-blue-600 p-4 flex items-center justify-between text-white shrink-0">
          <div className="flex items-center gap-2">
            <Bot className="w-6 h-6" />
            <div>
              <h3 className="font-bold">Dashboard AI</h3>
              <p className="text-xs text-blue-200">Answers based on live data</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={clearChat}
              className="p-1.5 hover:bg-blue-700 rounded-md transition-colors"
              title="Clear Chat"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button 
              onClick={() => setIsOpen(false)}
              className="p-1.5 hover:bg-blue-700 rounded-md transition-colors"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Message Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50 dark:bg-slate-900">
          {messages.map((msg, idx) => (
            <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`flex gap-2 max-w-[80%] ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${msg.role === 'user' ? 'bg-indigo-100 text-indigo-600 dark:bg-indigo-900/50 dark:text-indigo-300' : 'bg-blue-100 text-blue-600 dark:bg-blue-900/50 dark:text-blue-300'}`}>
                  {msg.role === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                </div>
                <div className={`p-3 rounded-2xl text-sm ${
                  msg.role === 'user' 
                    ? 'bg-blue-600 text-white rounded-tr-sm' 
                    : 'bg-white dark:bg-slate-800 text-gray-800 dark:text-gray-200 shadow-sm border border-gray-100 dark:border-slate-700 rounded-tl-sm'
                }`}>
                  {msg.content}
                </div>
              </div>
            </div>
          ))}
          
          {/* Typing Indicator */}
          {isLoading && (
            <div className="flex justify-start">
              <div className="flex gap-2 max-w-[80%]">
                <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 dark:bg-blue-900/50 dark:text-blue-300 flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="p-4 bg-white dark:bg-slate-800 shadow-sm border border-gray-100 dark:border-slate-700 rounded-2xl rounded-tl-sm flex items-center gap-1">
                  <span className="w-2 h-2 bg-blue-400 rounded-full animate-bounce"></span>
                  <span className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></span>
                  <span className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></span>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="p-3 bg-white dark:bg-slate-800 border-t border-gray-200 dark:border-slate-700 shrink-0">
          <form onSubmit={handleSend} className="relative">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about ISS or News..."
              className="w-full pl-4 pr-12 py-3 bg-gray-100 dark:bg-slate-900 border-transparent focus:bg-white dark:focus:bg-slate-800 focus:border-blue-500 focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-500 rounded-xl text-sm text-gray-900 dark:text-white transition-colors"
              disabled={isLoading}
            />
            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </button>
          </form>
        </div>
      </div>
    </>
  );
};

export default Chatbot;
