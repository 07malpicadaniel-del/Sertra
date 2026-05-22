"use client";
import React, { useState, KeyboardEvent, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mic, Search, CornerDownLeft, Loader2, X, Sun, Moon, Terminal } from 'lucide-react';

import { InventoryWidget } from './widgets/InventoryWidget';
import { POSWidget } from './widgets/POSWidget';
import { StatsWidget } from './widgets/StatsWidget';

type Message = { id: string; role: 'sergi' | 'user'; content: string; };

export const Omnibox = () => {
  const [query, setQuery] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [activeWidgets, setActiveWidgets] = useState<string[]>([]);
  const [isDark, setIsDark] = useState(true);

  useEffect(() => {
    if (isDark) document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  }, [isDark]);

  const [messages, setMessages] = useState<Message[]>([
    { id: '1', role: 'sergi', content: 'Sistema en línea. Esperando comando...' }
  ]);

  const handleKeyDown = async (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && query.trim() !== '' && !isThinking) {
      const userText = query;
      setMessages((prev) => [...prev, { id: Date.now().toString(), role: 'user', content: userText }]);
      setQuery('');
      setIsThinking(true);

      try {
        const response = await fetch('http://localhost:4000/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: userText }),
        });
        const data = await response.json();

        setMessages((prev) => [...prev, { id: (Date.now() + 1).toString(), role: 'sergi', content: data.reply || "Proceso ejecutado." }]);

        if (data.intentID && data.intentID !== 'INTENT_GENERAL_CHAT') {
          setActiveWidgets((prev) => {
            if (prev.includes(data.intentID)) return prev;
            return [...prev, data.intentID].slice(-3);
          });
        }
      } catch (error) {
        setMessages((prev) => [...prev, { id: Date.now().toString(), role: 'sergi', content: "ERR: Conexión rechazada por el servidor." }]);
      } finally {
        setIsThinking(false);
      }
    }
  };

  const closeWidget = (intentId: string) => setActiveWidgets((prev) => prev.filter(w => w !== intentId));

  const renderWidgetContent = (intent: string) => {
    switch (intent) {
      case 'INTENT_MANAGE_INVENTORY': return <InventoryWidget />;
      case 'INTENT_POS_CHECKOUT': return <POSWidget />;
      case 'INTENT_VIEW_ANALYTICS': return <StatsWidget />;
      default: return null;
    }
  };

  const isWorkspaceActive = activeWidgets.length > 0;
  
  const getGridStyle = (count: number) => {
    if (count === 1) return { gridTemplateColumns: '1fr', gridTemplateRows: '1fr' };
    if (count === 2) return { gridTemplateColumns: '1fr 1fr', gridTemplateRows: '1fr' };
    if (count === 3) return { gridTemplateColumns: '1fr 1fr', gridTemplateRows: '1fr 1fr' };
    return {};
  };

  const getGridItemClass = (count: number, index: number) => {
    if (count === 3) {
      if (index === 0) return 'row-span-2 col-span-1'; 
      return 'row-span-1 col-span-1';
    }
    return ''; 
  };

  return (
    <div className={`w-full flex-1 flex flex-col transition-all duration-700 ease-[cubic-bezier(0.23,1,0.32,1)] ${isWorkspaceActive ? 'justify-start' : 'justify-center items-center'}`}>
      
      <div className={`w-full max-w-3xl mx-auto flex flex-col transition-all duration-700 ease-[cubic-bezier(0.23,1,0.32,1)] ${isWorkspaceActive ? 'mb-6 shrink-0' : ''}`}>
        
        <motion.div 
          layout
          className="flex items-center w-full bg-white dark:bg-[#18181b] rounded-2xl shadow-2xl border border-slate-200 dark:border-zinc-800 transition-colors focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20"
        >
          <div className="pl-6 text-slate-400 dark:text-zinc-500">
            {isThinking ? <Loader2 size={24} className="animate-spin text-indigo-500" /> : <Terminal size={24} />}
          </div>
          <input
            type="text"
            className="w-full py-5 px-4 text-xl bg-transparent outline-none text-slate-800 dark:text-zinc-100 placeholder-slate-400 dark:placeholder-zinc-600 font-medium"
            placeholder="Ejecutar comando o conversar con Sergi..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isThinking}
            autoFocus
          />
          <button onClick={() => setIsDark(!isDark)} className="p-3 mr-2 rounded-xl text-slate-400 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-800 hover:text-indigo-500 transition-all">
            {isDark ? <Sun size={20} /> : <Moon size={20} />}
          </button>
          <button className="pr-6 pl-4 py-5 text-slate-400 dark:text-zinc-600 hover:text-indigo-500 dark:hover:text-indigo-400 transition-colors border-l border-slate-100 dark:border-zinc-800">
            {query.length > 0 ? <CornerDownLeft size={24} /> : <Mic size={24} />}
          </button>
        </motion.div>

        <AnimatePresence>
          {!isWorkspaceActive && messages.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
              className="w-full mt-4 bg-white dark:bg-[#121214] border border-slate-200 dark:border-zinc-800 rounded-2xl shadow-xl overflow-hidden max-h-[40vh] flex flex-col"
            >
              <div className="p-6 flex flex-col gap-3 overflow-y-auto custom-scrollbar font-mono text-sm">
                {messages.map((msg) => (
                  <motion.div key={msg.id} className="flex flex-col w-full">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`text-[10px] font-bold tracking-widest uppercase ${msg.role === 'user' ? 'text-indigo-500' : 'text-emerald-500'}`}>
                        {msg.role === 'user' ? 'USR >' : 'SYS >'}
                      </span>
                    </div>
                    <div className={`pl-4 border-l-2 ${msg.role === 'user' ? 'border-indigo-500/50 text-slate-800 dark:text-zinc-200' : 'border-emerald-500/50 text-slate-700 dark:text-zinc-300'}`}>
                      <p className="leading-relaxed">{msg.content}</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

      </div>

      <AnimatePresence mode="popLayout">
        {isWorkspaceActive && (
          <motion.div 
            layout
            initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 30 }}
            className="flex-1 w-full grid gap-5 pb-4"
            style={getGridStyle(activeWidgets.length)}
          >
            {activeWidgets.map((intent, index) => (
              <motion.div
                key={intent}
                layout
                initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.3, ease: "easeOut" }}
                className={`relative flex flex-col h-full rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#0c0c0e] overflow-hidden shadow-2xl group transition-colors ${getGridItemClass(activeWidgets.length, index)}`}
              >
                {/* FIX: pointer-events-none permite que los clics pasen a través del gradiente, pero pointer-events-auto reactiva el botón de cerrar */}
                <div className="absolute top-0 w-full h-16 bg-gradient-to-b from-white/80 to-transparent dark:from-[#0c0c0e]/90 z-20 flex justify-end items-start p-4 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                  <button 
                    onClick={() => closeWidget(intent)} 
                    className="pointer-events-auto p-1.5 rounded-lg bg-slate-200 dark:bg-zinc-800 text-slate-500 dark:text-zinc-400 hover:text-white hover:bg-red-500 dark:hover:bg-red-500 transition-colors shadow-lg"
                  >
                    <X size={16} />
                  </button>
                </div>
                
                <div className="flex-1 w-full h-full overflow-hidden">
                  {renderWidgetContent(intent)}
                </div>
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
};