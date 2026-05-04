import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Mic, 
  MicOff, 
  Send, 
  User, 
  Bot, 
  CheckCircle2, 
  AlertCircle, 
  Info,
  ChevronRight,
  Volume2,
  Settings,
  BookOpen
} from 'lucide-react';
import { getTeacherResponse, TeacherResponse, Correction } from '../services/geminiService';

interface Message {
  id: string;
  role: 'user' | 'model';
  text: string;
  response?: TeacherResponse;
  timestamp: Date;
}

export default function ChatInterface() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'model',
      text: "Hello! I am your English teacher. How are you doing today?",
      timestamp: new Date()
    }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [level, setLevel] = useState<'beginner' | 'intermediate' | 'advanced'>('beginner');
  const [nativeLanguage, setNativeLanguage] = useState<string>('Bangla');
  const [activeCorrection, setActiveCorrection] = useState<Correction | null>(null);
  
  const scrollRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  useEffect(() => {
    // Initialize Web Speech API for recognition
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInput(transcript);
        setIsRecording(false);
      };

      recognitionRef.current.onerror = () => {
        setIsRecording(false);
      };
    }
  }, []);

  const handleSend = async () => {
    if (!input.trim() || isTyping) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      text: input,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsTyping(true);
    setActiveCorrection(null);

    const history = messages.map(m => ({
      role: m.role,
      parts: [{ text: m.text }]
    }));

    const result = await getTeacherResponse(input, history, level, nativeLanguage);

    const botMessage: Message = {
      id: (Date.now() + 1).toString(),
      role: 'model',
      text: result.reply,
      response: result,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, botMessage]);
    setIsTyping(false);
    
    // Automatically show first correction if exists
    if (result.corrections.length > 0) {
      setActiveCorrection(result.corrections[0]);
    }
  };

  const toggleRecording = () => {
    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
    } else {
      recognitionRef.current?.start();
      setIsRecording(true);
    }
  };

  const speak = (text: string) => {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = level === 'beginner' ? 0.85 : 1.0;
    window.speechSynthesis.speak(utterance);
  };

  return (
    <div className="flex flex-col h-screen max-w-5xl mx-auto p-4 md:p-6 gap-6">
      {/* Header */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-500 rounded-xl flex items-center justify-center text-white shadow-lg shadow-blue-200">
            <BookOpen size={20} />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">LinguistAI</h1>
            <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">English Speaking Partner</p>
          </div>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 bg-white p-1 rounded-full border border-slate-200 shadow-sm">
            {(['beginner', 'intermediate', 'advanced'] as const).map((l) => (
              <button
                key={l}
                onClick={() => setLevel(l)}
                className={`px-3 py-1.2 rounded-full text-[10px] font-semibold transition-all ${
                  level === l 
                    ? 'bg-slate-900 text-white' 
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {l.charAt(0).toUpperCase() + l.slice(1)}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-full border border-slate-200 shadow-sm">
            <span className="text-[10px] font-bold text-slate-400 uppercase">Native:</span>
            <select 
              value={nativeLanguage}
              onChange={(e) => setNativeLanguage(e.target.value)}
              className="text-xs font-semibold bg-transparent border-none focus:ring-0 outline-none cursor-pointer pr-1"
            >
              <option value="None">None</option>
              <option value="Bangla">Bangla</option>
              <option value="Spanish">Spanish</option>
              <option value="French">French</option>
              <option value="Hindi">Hindi</option>
              <option value="Arabic">Arabic</option>
            </select>
          </div>
        </div>
      </header>

      <main className="flex-1 flex flex-col md:flex-row gap-6 min-h-0">
        {/* Chat Area */}
        <div className="flex-1 flex flex-col teacher-card min-h-0">
          <div 
            ref={scrollRef}
            className="flex-1 overflow-y-auto space-y-6 pr-2 custom-scrollbar"
          >
            <AnimatePresence initial={false}>
              {messages.map((message) => (
                <motion.div
                  key={message.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`flex gap-3 max-w-[85%] ${message.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                    <div className={`w-8 h-8 rounded-lg flex-shrink-0 flex items-center justify-center ${
                      message.role === 'user' ? 'bg-slate-100 text-slate-600' : 'bg-blue-50 text-blue-600'
                    }`}>
                      {message.role === 'user' ? <User size={16} /> : <Bot size={16} />}
                    </div>
                    <div className="space-y-1">
                      <div className={`px-4 py-3 rounded-2xl text-sm leading-relaxed ${
                        message.role === 'user' 
                          ? 'bg-slate-900 text-white rounded-tr-none' 
                          : 'bg-blue-50/50 text-slate-800 rounded-tl-none border border-blue-100/50'
                      }`}>
                        {message.text}
                        {message.role === 'model' && message.response?.translation && (
                          <div className="mt-2 pt-2 border-t border-blue-100 italic text-xs text-slate-500 font-serif">
                            {message.response.translation}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-slate-400">
                          {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                        {message.role === 'model' && (
                          <button 
                            onClick={() => speak(message.text)}
                            className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-blue-500 transition-colors"
                          >
                            <Volume2 size={12} />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
            {isTyping && (
              <motion.div 
                initial={{ opacity: 0 }} 
                animate={{ opacity: 1 }} 
                className="flex items-center gap-2 text-slate-400"
              >
                <div className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center text-blue-400">
                  <Bot size={16} />
                </div>
                <div className="flex gap-1">
                  <div className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce" />
                  <div className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce [animation-delay:0.2s]" />
                  <div className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce [animation-delay:0.4s]" />
                </div>
              </motion.div>
            )}
          </div>

          {/* Input Area */}
          <div className="mt-4 pt-4 border-t border-slate-100">
            <div className="relative flex items-center">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                placeholder="Type your message..."
                className="w-full bg-slate-50 border-none rounded-2xl py-3.5 pl-4 pr-24 text-sm focus:ring-2 focus:ring-blue-500/20 transition-all outline-none"
              />
              <div className="absolute right-2 flex items-center gap-1">
                <button
                  onClick={toggleRecording}
                  className={`p-2 rounded-xl transition-all ${
                    isRecording 
                      ? 'bg-red-100 text-red-500 animate-pulse' 
                      : 'text-slate-400 hover:bg-slate-100 hover:text-blue-500'
                  }`}
                >
                  {isRecording ? <Mic size={20} /> : <MicOff size={20} />}
                </button>
                <button
                  onClick={handleSend}
                  disabled={!input.trim() || isTyping}
                  className="p-2 bg-blue-500 text-white rounded-xl hover:bg-blue-600 disabled:opacity-50 disabled:hover:bg-blue-500 transition-all shadow-md shadow-blue-200"
                >
                  <Send size={20} />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar: Teacher's Notes */}
        <div className="w-full md:w-80 flex flex-col gap-4 min-h-0">
          <div className="teacher-card flex-1 flex flex-col min-h-0 overflow-hidden">
            <div className="flex items-center gap-2 mb-4 border-b border-slate-50 pb-4">
              <Info size={18} className="text-blue-500" />
              <h2 className="font-semibold text-slate-800">Teacher's Notes</h2>
            </div>
            
            <div className="flex-1 overflow-y-auto space-y-4 pr-1">
              {messages.filter(m => m.response?.corrections.length).length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-3">
                  <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center text-slate-300">
                    <AlertCircle size={24} />
                  </div>
                  <p className="text-xs text-slate-400 font-medium">Keep talking! I'll give you feedback on your English here.</p>
                </div>
              ) : (
                messages.filter(m => m.response?.corrections.length).map((m) => (
                  <div key={m.id} className="space-y-3">
                     {m.response?.corrections.map((corr, idx) => (
                       <motion.div
                         key={`${m.id}-${idx}`}
                         initial={{ opacity: 0, x: 20 }}
                         animate={{ opacity: 1, x: 0 }}
                         className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                           activeCorrection === corr 
                             ? 'bg-blue-50 border-blue-200 ring-2 ring-blue-500/5' 
                             : 'bg-white border-slate-100 hover:border-blue-100'
                         }`}
                         onClick={() => setActiveCorrection(corr)}
                       >
                         <div className="flex items-center justify-between mb-2">
                           <span className={`correction-pill ${
                             corr.category === 'grammar' ? 'bg-orange-50 text-orange-600' :
                             corr.category === 'vocabulary' ? 'bg-green-50 text-green-600' :
                             'bg-blue-50 text-blue-600'
                           }`}>
                             {corr.category}
                           </span>
                           <ChevronRight size={14} className={activeCorrection === corr ? 'text-blue-400 rotate-90' : 'text-slate-300'} />
                         </div>
                         <div className="space-y-2">
                           <div className="text-xs line-through text-slate-400 decoration-red-300/50">"{corr.original}"</div>
                           <div className="text-sm font-medium text-slate-800 flex items-center gap-1.5">
                             <CheckCircle2 size={14} className="text-green-500" />
                             "{corr.corrected}"
                           </div>
                           {activeCorrection === corr && (
                             <motion.p 
                               initial={{ height: 0, opacity: 0 }}
                               animate={{ height: 'auto', opacity: 1 }}
                               className="text-xs text-slate-500 leading-relaxed pt-2 border-t border-blue-100/50 italic"
                             >
                               {corr.explanation}
                             </motion.p>
                           )}
                         </div>
                       </motion.div>
                     ))}
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="p-4 bg-slate-900 rounded-3xl text-white">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-400 mb-2">Quick Tip</h3>
            <p className="text-xs leading-relaxed text-slate-300 italic">
              "Try to use 'get' for many different actions like 'arrive', 'become', or 'buy' to sound more natural in casual English!"
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
