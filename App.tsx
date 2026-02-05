
import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { ChatArea } from './components/ChatArea';
import { Message, ChatSession } from './types';
import { aiService } from './services/geminiService';
import { Menu, X } from 'lucide-react';

const App: React.FC = () => {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  // Initialize and load from local storage
  useEffect(() => {
    const savedSessions = localStorage.getItem('gpt5_sessions');
    const savedTheme = localStorage.getItem('gpt5_theme') as 'dark' | 'light';
    
    if (savedTheme) setTheme(savedTheme);
    
    if (savedSessions) {
      const parsed = JSON.parse(savedSessions);
      setSessions(parsed);
      if (parsed.length > 0) setCurrentSessionId(parsed[0].id);
    } else {
      createNewChat();
    }
  }, []);

  // Save to local storage
  useEffect(() => {
    if (sessions.length > 0) {
      localStorage.setItem('gpt5_sessions', JSON.stringify(sessions));
    }
  }, [sessions]);

  useEffect(() => {
    localStorage.setItem('gpt5_theme', theme);
  }, [theme]);

  const createNewChat = () => {
    const newSession: ChatSession = {
      id: Date.now().toString(),
      title: 'New Chat',
      messages: [],
      updatedAt: Date.now(),
    };
    setSessions(prev => [newSession, ...prev]);
    setCurrentSessionId(newSession.id);
  };

  const toggleTheme = () => setTheme(prev => prev === 'dark' ? 'light' : 'dark');

  const handleSendMessage = async (content: string) => {
    if (!currentSessionId) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content,
      timestamp: Date.now(),
    };

    setSessions(prev => prev.map(s => {
      if (s.id === currentSessionId) {
        const newMessages = [...s.messages, userMsg];
        return {
          ...s,
          messages: newMessages,
          title: s.messages.length === 0 ? content.slice(0, 30) + '...' : s.title,
          updatedAt: Date.now()
        };
      }
      return s;
    }));

    setIsLoading(true);

    try {
      const currentSession = sessions.find(s => s.id === currentSessionId);
      const history = currentSession?.messages || [];

      const response = await aiService.sendMessage(history, content);

      const assistantMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response,
        timestamp: Date.now(),
      };

      setSessions(prev => prev.map(s => {
        if (s.id === currentSessionId) {
          return {
            ...s,
            messages: [...s.messages, assistantMsg],
            updatedAt: Date.now()
          };
        }
        return s;
      }));
    } catch (error) {
      console.error(error);
      const errorMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: "I apologize, but I encountered a connection error. Please ensure your API key is correctly configured.",
        timestamp: Date.now(),
      };
      setSessions(prev => prev.map(s => s.id === currentSessionId ? { ...s, messages: [...s.messages, errorMsg] } : s));
    } finally {
      setIsLoading(false);
    }
  };

  const deleteSession = (id: string) => {
    setSessions(prev => {
      const filtered = prev.filter(s => s.id !== id);
      if (id === currentSessionId) {
        setCurrentSessionId(filtered.length > 0 ? filtered[0].id : null);
      }
      return filtered;
    });
    if (sessions.length <= 1) {
      createNewChat();
    }
  };

  const currentSession = sessions.find(s => s.id === currentSessionId) || null;

  return (
    <div className={`flex h-screen transition-colors duration-500 overflow-hidden relative ${
      theme === 'dark' ? 'bg-[#050505] text-slate-200' : 'bg-slate-50 text-slate-900'
    }`}>
      {/* 3D Animated Background Elements */}
      <div className={`absolute top-[-10%] left-[-10%] w-[40%] h-[40%] blur-[120px] rounded-full animate-pulse transition-colors ${
        theme === 'dark' ? 'bg-indigo-600/10' : 'bg-indigo-400/20'
      }`}></div>
      <div className={`absolute bottom-[-10%] right-[-10%] w-[30%] h-[30%] blur-[100px] rounded-full animate-pulse delay-1000 transition-colors ${
        theme === 'dark' ? 'bg-purple-600/10' : 'bg-purple-400/20'
      }`}></div>
      
      {/* Mobile Sidebar Toggle */}
      <button 
        onClick={() => setIsSidebarOpen(!isSidebarOpen)}
        className={`fixed top-4 left-4 z-50 p-2 rounded-lg md:hidden border transition-all ${
          theme === 'dark' ? 'bg-white/5 border-white/10' : 'bg-white border-slate-200'
        }`}
      >
        {isSidebarOpen ? <X size={20} /> : <Menu size={20} />}
      </button>

      {/* Sidebar */}
      <div className={`${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0 transition-transform duration-300 fixed md:relative h-full z-40`}>
        <Sidebar 
          sessions={sessions}
          currentSessionId={currentSessionId}
          onNewChat={createNewChat}
          onSelectSession={setCurrentSessionId}
          onDeleteSession={deleteSession}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      </div>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col h-full relative z-30">
        <ChatArea 
          messages={currentSession?.messages || []}
          isLoading={isLoading}
          onSendMessage={handleSendMessage}
          theme={theme}
        />
      </main>

      {/* Visual Decor - Grid Overlay */}
      <div className={`absolute inset-0 pointer-events-none opacity-[0.02] ${theme === 'dark' ? 'invert-0' : 'invert'}`} style={{ backgroundImage: 'linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)', backgroundSize: '40px 40px' }}></div>
    </div>
  );
};

export default App;
