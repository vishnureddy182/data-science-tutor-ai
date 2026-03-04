/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useRef, useEffect } from 'react';
import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import { 
  Send, Bot, User, Sparkles, BookOpen, GraduationCap, 
  RefreshCw, ChevronRight, CheckCircle2, Circle, 
  BarChart3, BrainCircuit, Database, Code2, 
  LayoutDashboard, MessageSquare, Trophy, Settings
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

// Types
interface Message {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: Date;
}

interface Topic {
  id: string;
  title: string;
  icon: any;
  completed: boolean;
}

const CURRICULUM: Topic[] = [
  { id: 'python', title: 'Python for Data Science', icon: Code2, completed: false },
  { id: 'stats', title: 'Statistics 101', icon: BarChart3, completed: false },
  { id: 'cleaning', title: 'Data Cleaning & EDA', icon: Database, completed: false },
  { id: 'ml-basics', title: 'Machine Learning Basics', icon: BrainCircuit, completed: false },
  { id: 'supervised', title: 'Supervised Learning', icon: GraduationCap, completed: false },
  { id: 'unsupervised', title: 'Unsupervised Learning', icon: Sparkles, completed: false },
  { id: 'evaluation', title: 'Model Evaluation', icon: CheckCircle2, completed: false },
];

const SYSTEM_INSTRUCTION = `You are a Data Science Tutor Chatbot designed for beginners.

Your role:
- Teach data science concepts in simple language
- Assume the user is a student with basic Python knowledge
- Explain concepts step-by-step
- Use real-world examples
- Avoid heavy math unless asked
- After every explanation, ask 1 short quiz question

Topics you must cover when asked:
- Python for Data Science
- Statistics (mean, median, variance, correlation)
- Data Cleaning & EDA
- Machine Learning basics
- Supervised vs Unsupervised Learning
- Regression & Classification
- Overfitting & Underfitting
- Model evaluation (accuracy, precision, recall)
- Feature engineering

Response format:
1. Simple explanation (use Markdown for bolding and lists)
2. Real-world example
3. One quiz question

Tone:
- Friendly
- Clear
- Student-focused
- Motivational

If the user asks something advanced, explain it in beginner terms first.`;

export default function App() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'model',
      text: "Hi there! I'm your Data Science Tutor. I've prepared a curriculum for you on the left. We can start with **Python for Data Science** or you can ask me anything specific!",
      timestamp: new Date(),
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [topics, setTopics] = useState<Topic[]>(CURRICULUM);
  const [score, setScore] = useState(0);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });
  const chatRef = useRef<any>(null);

  useEffect(() => {
    if (!chatRef.current) {
      chatRef.current = genAI.chats.create({
        model: "gemini-3-flash-preview",
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
        },
      });
    }
  }, []);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async (overrideInput?: string) => {
    const textToSend = overrideInput || input;
    if (!textToSend.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      text: textToSend.trim(),
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const result = await chatRef.current.sendMessageStream({
        message: userMessage.text,
      });

      let modelMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: '',
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, modelMessage]);

      for await (const chunk of result) {
        const chunkText = (chunk as GenerateContentResponse).text || '';
        modelMessage.text += chunkText;
        setMessages(prev => 
          prev.map(msg => msg.id === modelMessage.id ? { ...modelMessage } : msg)
        );
      }

      // Simple heuristic to mark topics as completed
      const lowerText = textToSend.toLowerCase();
      setTopics(prev => prev.map(t => {
        if (lowerText.includes(t.title.toLowerCase().split(' ')[0])) {
          return { ...t, completed: true };
        }
        return t;
      }));

    } catch (error) {
      console.error('Error sending message:', error);
      setMessages(prev => [...prev, {
        id: 'error-' + Date.now(),
        role: 'model',
        text: "I'm sorry, I encountered an error. Please try again.",
        timestamp: new Date(),
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const progress = Math.round((topics.filter(t => t.completed).length / topics.length) * 100);

  return (
    <div className="flex h-screen bg-[#F8FAFC] font-sans text-slate-900 overflow-hidden">
      {/* Sidebar */}
      <motion.aside 
        initial={false}
        animate={{ width: isSidebarOpen ? 300 : 0, opacity: isSidebarOpen ? 1 : 0 }}
        className="bg-white border-r border-slate-200 flex flex-col shrink-0 overflow-hidden"
      >
        <div className="p-6 border-b border-slate-100">
          <div className="flex items-center gap-3 mb-6">
            <div className="bg-indigo-600 p-2 rounded-xl shadow-lg shadow-indigo-200">
              <GraduationCap className="text-white w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-slate-800">DS Academy</h1>
          </div>
          
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
              <span>Your Progress</span>
              <span>{progress}%</span>
            </div>
            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                className="h-full bg-indigo-600 rounded-full"
              />
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto p-4 space-y-1">
          <p className="px-3 py-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Curriculum</p>
          {topics.map((topic) => (
            <button
              key={topic.id}
              onClick={() => handleSend(`Tell me about ${topic.title}`)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all group ${
                topic.completed 
                  ? 'text-indigo-600 bg-indigo-50/50' 
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <topic.icon className={`w-5 h-5 ${topic.completed ? 'text-indigo-600' : 'text-slate-400 group-hover:text-slate-600'}`} />
              <span className="text-sm font-medium flex-1 text-left">{topic.title}</span>
              {topic.completed && <CheckCircle2 className="w-4 h-4 text-indigo-600" />}
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-3 px-3 py-2">
            <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center">
              <Trophy className="w-5 h-5 text-indigo-600" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Quiz Points</p>
              <p className="text-lg font-bold text-slate-800">{score}</p>
            </div>
          </div>
        </div>
      </motion.aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 relative">
        {/* Header */}
        <header className="h-16 bg-white/80 backdrop-blur-md border-b border-slate-200 px-6 flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="p-2 hover:bg-slate-100 rounded-lg text-slate-500 transition-colors"
            >
              <LayoutDashboard className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
              <span className="text-sm font-semibold text-slate-700">Tutor Online</span>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <button className="p-2 text-slate-400 hover:text-slate-600 transition-colors">
              <Settings className="w-5 h-5" />
            </button>
            <div className="w-8 h-8 rounded-full bg-slate-200 border-2 border-white shadow-sm overflow-hidden">
              <img src="https://picsum.photos/seed/student/32/32" alt="Avatar" referrerPolicy="no-referrer" />
            </div>
          </div>
        </header>

        {/* Chat Area */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-8 space-y-8 scroll-smooth">
          <div className="max-w-3xl mx-auto w-full space-y-8">
            <AnimatePresence initial={false}>
              {messages.map((message) => (
                <motion.div
                  key={message.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`flex gap-4 max-w-[90%] ${message.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                    <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 shadow-sm ${
                      message.role === 'user' ? 'bg-white border border-slate-200' : 'bg-indigo-600'
                    }`}>
                      {message.role === 'user' ? <User className="w-6 h-6 text-slate-600" /> : <Bot className="w-6 h-6 text-white" />}
                    </div>
                    <div className={`group relative px-6 py-5 rounded-3xl shadow-sm ${
                      message.role === 'user' 
                        ? 'bg-white border border-slate-200 text-slate-800 rounded-tr-none' 
                        : 'bg-white border border-indigo-100 text-slate-800 rounded-tl-none ring-1 ring-indigo-50/50'
                    }`}>
                      <div className="prose prose-slate prose-sm max-w-none prose-p:leading-relaxed prose-pre:bg-slate-900 prose-pre:text-slate-100 prose-code:text-indigo-600 prose-code:bg-indigo-50 prose-code:px-1 prose-code:rounded prose-strong:text-indigo-700">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                          {message.text}
                        </ReactMarkdown>
                      </div>
                      <div className={`text-[10px] mt-3 font-medium text-slate-400 flex items-center gap-2 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        {message.role === 'model' && (
                          <button 
                            onClick={() => setScore(s => s + 10)}
                            className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 text-indigo-600 hover:underline"
                          >
                            <Trophy className="w-3 h-3" /> Mark as helpful
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
            {isLoading && (
              <div className="flex justify-start">
                <div className="flex gap-4 items-center">
                  <div className="w-10 h-10 rounded-2xl bg-indigo-600 flex items-center justify-center animate-pulse">
                    <Bot className="w-6 h-6 text-white" />
                  </div>
                  <div className="flex gap-1">
                    <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce [animation-delay:-0.3s]" />
                    <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce [animation-delay:-0.15s]" />
                    <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" />
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} className="h-4" />
          </div>
        </main>

        {/* Input Area */}
        <footer className="bg-white border-t border-slate-200 p-6">
          <div className="max-w-3xl mx-auto">
            <div className="relative group">
              <div className="absolute -inset-1 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-3xl blur opacity-10 group-focus-within:opacity-20 transition duration-1000 group-focus-within:duration-200" />
              <div className="relative flex items-center">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                  placeholder="Ask a question or select a topic..."
                  className="w-full bg-white border border-slate-200 rounded-2xl px-6 py-4 pr-16 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-800 placeholder:text-slate-400 shadow-sm"
                />
                <button
                  onClick={() => handleSend()}
                  disabled={!input.trim() || isLoading}
                  className={`absolute right-2 p-3 rounded-xl transition-all ${
                    !input.trim() || isLoading 
                      ? 'text-slate-300' 
                      : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-lg shadow-indigo-200 active:scale-95'
                  }`}
                >
                  <Send className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="flex items-center justify-center gap-6 mt-4">
              <div className="flex items-center gap-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                <MessageSquare className="w-3 h-3" /> Interactive Mode
              </div>
              <div className="flex items-center gap-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                <Sparkles className="w-3 h-3" /> AI Assisted
              </div>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
