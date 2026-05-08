import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Send, 
  ImageIcon, 
  BookOpen, 
  User, 
  Sparkles, 
  Trash2, 
  ChevronRight, 
  Plus,
  X,
  GraduationCap,
  BrainCircuit,
  MessageSquare,
  Lightbulb,
  Zap,
  FlaskConical,
  Dna,
  Landmark,
  Globe,
  Cpu,
  PenTool,
  Settings2,
  Check,
  History,
  Search,
  Calendar,
  Trophy,
  AlertCircle,
  Volume2
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { askTeacher, summarizeLesson, generateSubjectExercise, generateMixedExercises, ChatMessage, SubjectExercise } from './services/geminiService';

interface ChatHistoryItem {
  id: string;
  title: string;
  subjectId: string;
  date: number;
  messages: ChatMessage[];
  completed?: boolean;
  summary?: string;
}

const AVAILABLE_SUBJECTS = [
  { id: 'math', name: 'Matematika', icon: <Plus className="w-4 h-4" /> },
  { id: 'uzbek', name: 'Ona tili', icon: <BookOpen className="w-4 h-4" /> },
  { id: 'english', name: 'Ingliz tili', icon: <GraduationCap className="w-4 h-4" /> },
  { id: 'physics', name: 'Fizika', icon: <FlaskConical className="w-4 h-4" /> },
  { id: 'chemistry', name: 'Kimyo', icon: <FlaskConical className="w-4 h-4" /> },
  { id: 'biology', name: 'Biologiya', icon: <Dna className="w-4 h-4" /> },
  { id: 'history', name: 'Tarix', icon: <Landmark className="w-4 h-4" /> },
  { id: 'geography', name: 'Geografiya', icon: <Globe className="w-4 h-4" /> },
  { id: 'it', name: 'Informatika', icon: <Cpu className="w-4 h-4" /> },
  { id: 'lit', name: 'Adabiyot', icon: <PenTool className="w-4 h-4" /> },
];

const BACKGROUND_OPTIONS = [
  { id: 'rainbow', name: 'Kamalak', class: 'animate-rainbow-soft-bg' },
  { id: 'white', name: 'Oq', class: 'bg-white' },
  { id: 'slate', name: 'Kulrang', class: 'bg-slate-50' },
  { id: 'indigo', name: 'Siyohrang', class: 'bg-indigo-50/30' },
  { id: 'grid', name: 'Katakli', class: 'bg-pattern-grid bg-white' },
  { id: 'dots', name: 'Nuqtali', class: 'bg-pattern-dots bg-white' },
];

export default function App() {
  const [selectedSubjectIds, setSelectedSubjectIds] = useState<string[]>(() => {
    const saved = localStorage.getItem('selectedSubjects');
    return saved ? JSON.parse(saved) : ['math', 'uzbek', 'english'];
  });
  
  const [activeSubjectId, setActiveSubjectId] = useState(selectedSubjectIds[0] || 'math');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [bgStyle, setBgStyle] = useState(() => {
    return localStorage.getItem('chatBgStyle') || 'rainbow';
  });
  
  const [history, setHistory] = useState<ChatHistoryItem[]>(() => {
    const saved = localStorage.getItem('chatHistory');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [searchQuery, setSearchQuery] = useState('');
  const [currentChatId, setCurrentChatId] = useState<string | null>(null);
  const [isSummarizing, setIsSummarizing] = useState<string | null>(null);
  const [viewingSummary, setViewingSummary] = useState<ChatHistoryItem | null>(null);

  // Exercise States
  const [viewMode, setViewMode] = useState<'chat' | 'exercise'>('chat');
  const [currentExercise, setCurrentExercise] = useState<SubjectExercise | null>(null);
  const [exercisesCollection, setExercisesCollection] = useState<SubjectExercise[]>([]);
  const [currentExerciseIndex, setCurrentExerciseIndex] = useState(0);
  const [isGeneratingExercise, setIsGeneratingExercise] = useState(false);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [isAnswerChecked, setIsAnswerChecked] = useState(false);
  const [score, setScore] = useState(0);

  const selectedSubjects = AVAILABLE_SUBJECTS.filter(s => selectedSubjectIds.includes(s.id));
  const activeSubject = AVAILABLE_SUBJECTS.find(s => s.id === activeSubjectId)?.name || 'Matematika';
  const currentBgClass = BACKGROUND_OPTIONS.find(bg => bg.id === bgStyle)?.class || 'animate-rainbow-soft-bg';

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'model',
      text: "Assalomu alaykum! Men sizning aqlli o'qituvchingizman. Fanlar ro'yxatidan birini tanlang yoki savolingizni to'g'ridan-to'g'ri bering! ✨"
    }
  ]);
  const [input, setInput] = useState('');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    localStorage.setItem('selectedSubjects', JSON.stringify(selectedSubjectIds));
  }, [selectedSubjectIds]);

  useEffect(() => {
    localStorage.setItem('chatBgStyle', bgStyle);
  }, [bgStyle]);

  useEffect(() => {
    localStorage.setItem('chatHistory', JSON.stringify(history));
  }, [history]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const processFile = (file: File) => {
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      setSelectedImage(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const onDragLeave = () => {
    setIsDragging(false);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  const handleSend = async () => {
    if (!input.trim() && !selectedImage) return;

    const userMessage: ChatMessage = {
      role: 'user',
      text: input,
      image: selectedImage || undefined
    };

    setMessages(prev => [...prev, userMessage]);
    const currentInput = input;
    const currentImage = selectedImage;
    
    setInput('');
    setSelectedImage(null);
    setIsTyping(true);

    try {
      const historyContext = messages.slice(-6); 
      const subjectPrefix = currentInput.trim() ? `${activeSubject} fanidan: ` : "";
      const responseText = await askTeacher(`${subjectPrefix}${currentInput}`, historyContext, currentImage || undefined);
      
      const modelMessage: ChatMessage = { role: 'model' as const, text: responseText };
      const newMessages: ChatMessage[] = [...messages, userMessage, modelMessage];
      setMessages(newMessages);

      // Save to history
      if (currentChatId) {
        setHistory(prev => prev.map(item => 
          item.id === currentChatId 
            ? { ...item, messages: newMessages, date: Date.now() } 
            : item
        ));
      } else {
        const newId = Date.now().toString();
        setCurrentChatId(newId);
        setHistory(prev => [{
          id: newId,
          title: currentInput.slice(0, 30) || `${activeSubject} darsi`,
          subjectId: activeSubjectId,
          date: Date.now(),
          messages: newMessages
        }, ...prev]);
      }

    } catch (error) {
      console.error(error);
    } finally {
      setIsTyping(false);
    }
  };

  const clearChat = () => {
    setMessages([
      {
        role: 'model',
        text: `Yangi dars boshlaymizmi? Hozirda biz ${activeSubject} fanini ko'rib chiqyapmiz.`
      }
    ]);
    setCurrentChatId(null);
  };

  const loadChat = (chat: ChatHistoryItem) => {
    setMessages(chat.messages);
    setCurrentChatId(chat.id);
    setActiveSubjectId(chat.subjectId);
  };

  const deleteChat = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setHistory(prev => prev.filter(item => item.id !== id));
    if (currentChatId === id) clearChat();
  };

  const filteredHistory = history.filter(item => 
    item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    AVAILABLE_SUBJECTS.find(s => s.id === item.subjectId)?.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const toggleComplete = async (id: string) => {
    const chat = history.find(h => h.id === id);
    if (!chat) return;

    const isNowCompleted = !chat.completed;

    setHistory(prev => prev.map(item => 
      item.id === id ? { ...item, completed: isNowCompleted } : item
    ));

    // Auto-summarize if completed and no summary exists
    if (isNowCompleted && !chat.summary) {
      handleSummarize(id);
    }
  };

  const handleSummarize = async (id: string) => {
    const chat = history.find(h => h.id === id);
    if (!chat || chat.messages.length < 2) return;

    setIsSummarizing(id);
    try {
      const summaryText = await summarizeLesson(chat.messages);
      setHistory(prev => prev.map(item => 
        item.id === id ? { ...item, summary: summaryText } : item
      ));
    } catch (error) {
      console.error("Summarization error:", error);
    } finally {
      setIsSummarizing(null);
    }
  };

  const toggleSubject = (id: string) => {
    setSelectedSubjectIds(prev => {
      if (prev.includes(id)) {
        if (prev.length === 1) return prev; // Keep at least one
        return prev.filter(sid => sid !== id);
      }
      return [...prev, id];
    });
  };

  const handleStartExercise = async () => {
    setViewMode('exercise');
    setExercisesCollection([]);
    if (!currentExercise) {
      fetchNewExercise();
    }
  };

  const handleStartMixedQuiz = async () => {
    setViewMode('exercise');
    setIsGeneratingExercise(true);
    setExercisesCollection([]);
    setCurrentExerciseIndex(0);
    
    // Gather history context
    const historySummary = history
      .filter(h => h.summary)
      .map(h => `${AVAILABLE_SUBJECTS.find(s => s.id === h.subjectId)?.name}: ${h.summary}`)
      .join('\n');
    
    const activeSubjectsNames = selectedSubjects.map(s => s.name);
    
    try {
      const mixed = await generateMixedExercises(activeSubjectsNames, historySummary);
      if (mixed.length > 0) {
        setExercisesCollection(mixed);
        setCurrentExercise(mixed[0]);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsGeneratingExercise(false);
    }
  };

  const fetchNewExercise = async () => {
    if (exercisesCollection.length > 0) {
      const nextIndex = currentExerciseIndex + 1;
      if (nextIndex < exercisesCollection.length) {
        setCurrentExerciseIndex(nextIndex);
        setCurrentExercise(exercisesCollection[nextIndex]);
        setSelectedAnswer(null);
        setIsAnswerChecked(false);
      } else {
        // End of quiz
        setViewMode('chat');
        setExercisesCollection([]);
        alert(`Mashqlar tugadi! Umumiy ball: ${score}`);
      }
      return;
    }

    setIsGeneratingExercise(true);
    setSelectedAnswer(null);
    setIsAnswerChecked(false);
    try {
      const exercise = await generateSubjectExercise(activeSubject, messages);
      setCurrentExercise(exercise);
    } catch (error) {
      console.error(error);
    } finally {
      setIsGeneratingExercise(false);
    }
  };

  const handleCheckAnswer = () => {
    if (!selectedAnswer || !currentExercise) return;
    setIsAnswerChecked(true);
    if (selectedAnswer === currentExercise.correctAnswer) {
      setScore(prev => prev + 10);
    }
  };

  const speakText = (text: string) => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    
    // Clean text from markdown characters for cleaner audio
    const cleanText = text.replace(/[#*`_~]/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
    
    const utterance = new SpeechSynthesisUtterance(cleanText);
    
    const setVoice = () => {
      const voices = window.speechSynthesis.getVoices();
      if (activeSubjectId === 'english') {
        utterance.lang = 'en-US';
        const enVoice = voices.find(v => v.lang.includes('en-US')) || voices.find(v => v.lang.startsWith('en'));
        if (enVoice) utterance.voice = enVoice;
      } else if (activeSubjectId === 'uzbek' || activeSubjectId === 'lit') {
        // Try to find a Turkish voice as proxy for Uzbek if native not available
        // Some systems might have 'uz' or 'uz-UZ' now
        const uzVoice = voices.find(v => v.lang.startsWith('uz'));
        const trVoice = voices.find(v => v.lang.startsWith('tr'));
        
        if (uzVoice) {
          utterance.lang = 'uz-UZ';
          utterance.voice = uzVoice;
        } else if (trVoice) {
          utterance.lang = 'tr-TR';
          utterance.voice = trVoice;
        }
      }
      
      utterance.rate = 0.9;
      utterance.pitch = 1.0;
      window.speechSynthesis.speak(utterance);
    };

    if (window.speechSynthesis.getVoices().length === 0) {
      window.speechSynthesis.onvoiceschanged = setVoice;
    } else {
      setVoice();
    }
  };

  return (
    <div className={`flex h-screen ${currentBgClass} text-slate-900 font-sans transition-all duration-700 overflow-hidden`}>
      {/* Sidebar */}
      <aside className="hidden lg:flex w-64 bg-white/80 backdrop-blur-md border-r border-slate-200 flex-col h-full shrink-0">
        <div className="p-6 flex-1 flex flex-col min-h-0">
          <div className="flex items-center gap-2 mb-8">
            <div className="w-8 h-8 animate-rainbow-bg rounded-lg flex items-center justify-center shadow-lg shadow-indigo-100">
              <span className="text-white font-bold text-lg">N</span>
            </div>
            <h1 className="text-xl font-bold tracking-tight text-slate-800 animate-rainbow-text">NAJOT AI</h1>
          </div>

          <button 
            onClick={clearChat}
            className="w-full flex items-center justify-center gap-2 mb-6 py-3 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:animate-rainbow-border hover:animate-rainbow-text transition-all shadow-sm active:scale-95"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Yangi Dars Boshlash</span>
          </button>
          
          <nav className="space-y-1 flex-1 overflow-y-auto no-scrollbar">
            <div className="flex items-center justify-between mb-3 px-3">
              <p className="text-[10px] uppercase font-bold text-slate-400 tracking-widest">Sizning Fanlaringiz</p>
              <button 
                onClick={() => setIsSettingsOpen(true)}
                className="p-1 text-slate-400 hover:animate-rainbow-text transition-colors"
              >
                <Settings2 className="w-3.5 h-3.5" />
              </button>
            </div>
            {selectedSubjects.map((sub) => (
              <button 
                key={sub.id}
                onClick={() => {
                  setActiveSubjectId(sub.id);
                  clearChat();
                }}
                className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all duration-200 group
                  ${activeSubjectId === sub.id 
                    ? 'animate-rainbow-bg text-white shadow-lg' 
                    : 'text-slate-600 hover:bg-white hover:shadow-sm'}`}
              >
                <span className={`${activeSubjectId === sub.id ? 'text-white' : 'text-slate-400 group-hover:animate-rainbow-text'}`}>
                  {sub.icon}
                </span>
                <span className={`text-sm font-semibold ${activeSubjectId === sub.id ? 'text-white' : ''}`}>{sub.name}</span>
              </button>
            ))}
            
            <button 
              onClick={() => setIsSettingsOpen(true)}
              className="w-full mt-4 flex items-center gap-3 px-4 py-2.5 rounded-xl text-slate-400 hover:bg-white hover:shadow-sm border border-dashed border-slate-200 transition-all group"
            >
              <Plus className="w-4 h-4 group-hover:scale-110 group-hover:animate-rainbow-text transition-transform" />
              <span className="text-sm font-semibold group-hover:animate-rainbow-text">Fan qo'shish</span>
            </button>

            <div className="mt-8">
              <div className="flex items-center justify-between mb-4 px-3">
                <p className="text-[10px] uppercase font-bold text-slate-400 tracking-widest">Bilimni Sinash</p>
                <Sparkles className="w-3 h-3 text-amber-500" />
              </div>
              <button 
                onClick={handleStartMixedQuiz}
                className="w-full flex items-center gap-3 px-4 py-3 bg-gradient-to-r from-indigo-50 to-white border border-indigo-100 rounded-xl text-left transition-all hover:shadow-md group active:scale-95"
              >
                <div className="w-8 h-8 rounded-lg bg-indigo-500 flex items-center justify-center shadow-lg shadow-indigo-100 group-hover:animate-bounce">
                  <Trophy className="w-4 h-4 text-white" />
                </div>
                <div>
                  <p className="text-xs font-black text-indigo-900 uppercase tracking-tight">Umumiy Quiz</p>
                  <p className="text-[9px] font-bold text-indigo-400 uppercase tracking-widest">Tarix asosida</p>
                </div>
              </button>
            </div>

            <div className="mt-8">
              <div className="flex items-center justify-between mb-4 px-3">
                <p className="text-[10px] uppercase font-bold text-slate-400 tracking-widest">Darslar Tarixi</p>
                <div className="relative group/search">
                  <Search className="w-3.5 h-3.5 text-slate-300 absolute left-2 top-1/2 -translate-y-1/2 group-focus-within/search:text-indigo-500 transition-colors" />
                  <input 
                    type="text" 
                    placeholder="Qidirish..." 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-24 focus:w-32 bg-slate-50 border-none rounded-lg text-[10px] py-1 pl-7 outline-none transition-all placeholder:text-slate-300"
                  />
                </div>
              </div>
              
              <div className="space-y-1 max-h-[300px] overflow-y-auto no-scrollbar pb-10">
                {filteredHistory.length > 0 ? (
                  filteredHistory.map(chat => (
                    <div 
                      key={chat.id}
                      onClick={() => loadChat(chat)}
                      className={`group flex items-center justify-between px-3 py-2.5 rounded-xl cursor-pointer transition-all border
                        ${currentChatId === chat.id 
                          ? 'bg-white border-slate-200 shadow-sm ring-1 ring-slate-100' 
                          : 'border-transparent hover:bg-slate-50 text-slate-500'}`}
                    >
                      <div className="flex items-center gap-2.5 overflow-hidden">
                        <div className={`p-1.5 rounded-lg shrink-0 ${currentChatId === chat.id ? 'bg-indigo-50 text-indigo-600' : 'bg-slate-100'}`}>
                          {AVAILABLE_SUBJECTS.find(s => s.id === chat.subjectId)?.icon || <History className="w-3 h-3" />}
                        </div>
                        <div className="min-w-0">
                          <p className={`text-xs font-bold truncate ${currentChatId === chat.id ? 'text-slate-800' : ''}`}>
                            {chat.title}
                          </p>
                          <div className="flex items-center gap-1.5 opacity-60">
                            <Calendar className="w-2.5 h-2.5" />
                            <span className="text-[9px] font-bold">{new Date(chat.date).toLocaleDateString()}</span>
                            {chat.completed && (
                              <span className="flex items-center gap-0.5 text-emerald-500 font-black">
                                <Check className="w-2 h-2" />
                                YAKUNLANGAN
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        {chat.summary && (
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              setViewingSummary(chat);
                            }}
                            className="p-1 text-amber-500 hover:scale-110 transition-transform"
                            title="Xulosani ko'rish"
                          >
                            <Sparkles className="w-3 h-3" />
                          </button>
                        )}
                        {isSummarizing === chat.id && (
                          <div className="w-3 h-3 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                        )}
                        {chat.completed && (
                          <div className="w-2 h-2 bg-emerald-500 rounded-full shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
                        )}
                        <button 
                          onClick={(e) => deleteChat(e, chat.id)}
                          className="opacity-0 group-hover:opacity-100 p-1 hover:text-red-500 transition-all"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-6">
                    <p className="text-[10px] font-bold text-slate-300 uppercase letter-spacing-widest">Tarix bo'sh</p>
                  </div>
                )}
              </div>
            </div>
          </nav>
        </div>
        
        <div className="p-6 border-t border-slate-100">
          <div className="bg-gradient-to-br from-slate-900 to-indigo-950 rounded-[24px] p-5 text-white shadow-xl relative overflow-hidden group">
            <div className="relative z-10">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-2 h-2 animate-rainbow-bg rounded-full animate-pulse" />
                <p className="text-[10px] animate-rainbow-text font-black tracking-[0.15em] uppercase">VIP MAQOMI FAOL</p>
              </div>
              
              <div className="space-y-2 mb-4">
                {[
                  "Cheksiz AI darslar",
                  "Rasmli masalalar tahlili",
                  "Aqlli darslar tarixi",
                  "Premium vizual fonlar"
                ].map((feat, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <div className="w-1 h-1 bg-emerald-400 rounded-full" />
                    <span className="text-[10px] font-bold text-slate-300">{feat}</span>
                  </div>
                ))}
              </div>

              <div className="w-full bg-white/10 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 border border-white/10 shadow-inner">
                <Sparkles className="w-3 h-3 text-amber-400 animate-bounce" />
                <span>Barchasi BEPUL</span>
              </div>
            </div>
            <div className="absolute -right-8 -bottom-8 w-24 h-24 animate-rainbow-bg opacity-10 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-700" />
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col relative h-full max-w-5xl mx-auto w-full">
        {/* Header */}
        <header className="h-16 flex-shrink-0 bg-white/60 backdrop-blur-md border-b border-slate-200 flex items-center justify-between px-8 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="relative flex">
              <span className="absolute inline-flex h-2 w-2 rounded-full animate-rainbow-bg animate-ping opacity-75"></span>
              <span className="relative inline-flex h-2 w-2 rounded-full animate-rainbow-bg"></span>
            </div>
            <span className="text-sm font-bold text-slate-600 tracking-tight">
              AI O'qituvchi <span className="animate-rainbow-text">Onlayn</span>
            </span>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200">
              <button 
                onClick={() => setViewMode('chat')}
                className={`px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all
                  ${viewMode === 'chat' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-400 hover:text-slate-600'}`}
              >
                Suhbat
              </button>
              <button 
                onClick={handleStartExercise}
                className={`px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all
                  ${viewMode === 'exercise' ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-400 hover:text-slate-600'}`}
              >
                Mashqlar
              </button>
            </div>
            {currentChatId && (
              <button 
                onClick={() => toggleComplete(currentChatId)}
                className={`hidden md:flex px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest transition-all
                  ${history.find(h => h.id === currentChatId)?.completed
                    ? 'bg-emerald-50 text-emerald-600 border border-emerald-100'
                    : 'bg-white border border-slate-200 text-slate-500 hover:animate-rainbow-border hover:animate-rainbow-text shadow-sm'}`}
              >
                {history.find(h => h.id === currentChatId)?.completed ? 'Dars Yakunlangan' : 'Darsni Yakunlash'}
              </button>
            )}
            <div className="hidden sm:flex px-4 py-1.5 bg-white border border-slate-200 text-slate-600 rounded-full text-[11px] font-bold uppercase tracking-wider shadow-sm animate-rainbow-border">
              {activeSubject}
            </div>
            <button 
              onClick={clearChat}
              className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all duration-200"
            >
              <Trash2 className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Chat or Exercise Area */}
        <div 
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
          className={`flex-1 overflow-y-auto px-4 sm:px-8 py-8 flex flex-col no-scrollbar relative transition-colors duration-300 ${isDragging ? 'bg-indigo-50/50' : ''}`}
        >
          {isDragging && (
            <div className="absolute inset-0 z-40 flex items-center justify-center pointer-events-none">
              <div className="bg-white/90 backdrop-blur-md p-10 rounded-[40px] border-4 border-dashed border-indigo-400 flex flex-col items-center gap-4 animate-in zoom-in-95 shadow-2xl">
                <div className="w-20 h-20 rounded-3xl animate-rainbow-bg flex items-center justify-center shadow-xl">
                  <ImageIcon className="w-10 h-10 text-white animate-bounce" />
                </div>
                <p className="text-lg font-black text-indigo-600 uppercase tracking-widest">Rasmni bu yerga tashlang</p>
              </div>
            </div>
          )}
          {viewMode === 'chat' ? (
            <div className="space-y-8 flex flex-col">
              <AnimatePresence initial={false}>
                {messages.map((msg, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex w-full ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div className={`relative max-w-[90%] sm:max-w-2xl bg-white/90 backdrop-blur-sm border border-slate-200 px-6 py-5 shadow-sm
                      ${msg.role === 'user' 
                        ? 'rounded-3xl rounded-tr-none' 
                        : 'rounded-3xl rounded-tl-none border-l-4 animate-rainbow-border'}`}
                    >
                      <div className="flex items-start gap-4">
                        {msg.role === 'model' && (
                          <div className="w-10 h-10 rounded-2xl animate-rainbow-bg flex items-center justify-center shrink-0 shadow-lg shadow-indigo-100">
                            <BrainCircuit className="w-5 h-5 text-white" />
                          </div>
                        )}
                        <div className="space-y-4 w-full">
                          {msg.image && (
                            <div className="mb-4 rounded-2xl overflow-hidden border-4 border-white shadow-xl max-w-sm">
                              <img src={msg.image} alt="Uploaded" className="w-full h-auto" />
                            </div>
                          )}
                          <div className="prose prose-sm prose-slate max-w-none">
                            <ReactMarkdown
                              components={{
                                a: ({ node, ...props }) => {
                                  if (props.href?.startsWith('audio:')) {
                                    const word = props.href.replace('audio:', '').trim();
                                    return (
                                      <button 
                                        onClick={() => speakText(word)}
                                        className="inline-flex items-center gap-1 px-2 py-0.5 bg-indigo-50 text-indigo-600 rounded-md hover:bg-indigo-100 transition-colors mx-1"
                                      >
                                        <Volume2 className="w-3 h-3" />
                                        <span className="text-xs font-bold">{word}</span>
                                      </button>
                                    );
                                  }
                                  return <a {...props} />;
                                }
                              }}
                            >
                              {msg.text}
                            </ReactMarkdown>
                          </div>
                          <div className="flex items-center justify-between mt-4">
                             <span className="text-[10px] font-bold animate-rainbow-text uppercase tracking-widest">
                               {msg.role === 'model' ? 'Najot O\'qituvchi' : 'O\'quvchi'}
                             </span>
                             {msg.role === 'model' && (
                               <div className="flex gap-2">
                                 {(activeSubjectId === 'english' || activeSubjectId === 'uzbek') && (
                                   <button 
                                     onClick={() => speakText(msg.text.replace(/[#*`]/g, ''))}
                                     className="p-1.5 bg-slate-100 hover:bg-indigo-50 text-slate-400 hover:text-indigo-600 rounded-lg transition-all"
                                     title="Eshittirish"
                                   >
                                     <Volume2 className="w-3.5 h-3.5" />
                                   </button>
                                 )}
                                 <button className="text-slate-300 hover:animate-rainbow-text"><Sparkles className="w-3 h-3" /></button>
                               </div>
                             )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>

              {isTyping && (
                <div className="flex justify-start">
                  <div className="bg-white/90 backdrop-blur-sm border border-slate-200 px-6 py-4 rounded-3xl rounded-tl-none flex items-center gap-2 shadow-sm animate-rainbow-border">
                    <div className="flex gap-1">
                      <span className="w-1.5 h-1.5 animate-rainbow-bg rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                      <span className="w-1.5 h-1.5 animate-rainbow-bg rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                      <span className="w-1.5 h-1.5 animate-rainbow-bg rounded-full animate-bounce"></span>
                    </div>
                    <span className="text-xs font-bold text-slate-400 ml-2">O'qituvchi o'ylamoqda...</span>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="max-w-3xl mx-auto w-full py-10"
            >
              <div className="bg-white/90 backdrop-blur-md rounded-[40px] border border-slate-200 p-10 shadow-2xl space-y-10">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl animate-rainbow-bg flex items-center justify-center shadow-xl shadow-indigo-100">
                      <PenTool className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h2 className="text-xl font-black text-slate-800 uppercase tracking-tight">
                        {exercisesCollection.length > 0 ? 'Umumiy Bilim Quiz' : `${activeSubject} Mashqlari`}
                      </h2>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">
                        {exercisesCollection.length > 0 ? `Savol ${currentExerciseIndex + 1} / ${exercisesCollection.length}` : 'Suhbat asosida tayyorlangan'}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <div className="px-5 py-2 bg-indigo-50 border border-indigo-100 rounded-2xl">
                      <span className="text-[10px] font-black text-indigo-600 uppercase tracking-widest">Ball: {score}</span>
                    </div>
                    {currentExercise.subject && (
                      <span className="text-[9px] font-black text-slate-400 uppercase tracking-tighter">Fan: {currentExercise.subject}</span>
                    )}
                  </div>
                </div>

                {isGeneratingExercise ? (
                  <div className="py-20 flex flex-col items-center justify-center gap-6">
                    <div className="w-16 h-16 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin shadow-lg" />
                    <p className="text-sm font-black text-slate-400 uppercase tracking-[0.2em] animate-pulse">Mashq tayyorlanmoqda...</p>
                  </div>
                ) : currentExercise ? (
                  <div className="space-y-10">
                    <div className="p-8 bg-slate-50 rounded-3xl border border-slate-100">
                      <p className="text-lg font-bold text-slate-800 leading-relaxed italic">
                        "{currentExercise.question}"
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {currentExercise.options.map((opt, idx) => {
                        const isCorrect = opt === currentExercise.correctAnswer;
                        const isSelected = selectedAnswer === opt;
                        
                        let buttonClass = 'bg-white border-slate-100 hover:border-indigo-100 text-slate-600';
                        if (isSelected) {
                          if (isAnswerChecked) {
                            buttonClass = isCorrect 
                              ? 'bg-emerald-50 border-emerald-500 text-emerald-700 shadow-lg shadow-emerald-100' 
                              : 'bg-red-50 border-red-500 text-red-700 shadow-lg shadow-red-100';
                          } else {
                            buttonClass = 'bg-indigo-50 border-indigo-500 text-indigo-700 shadow-md';
                          }
                        } else if (isAnswerChecked && isCorrect) {
                          buttonClass = 'bg-emerald-50 border-emerald-500 text-emerald-700 border-dashed animate-pulse';
                        }

                        return (
                          <button
                            key={idx}
                            disabled={isAnswerChecked}
                            onClick={() => setSelectedAnswer(opt)}
                            className={`p-6 rounded-[24px] border-2 text-left font-bold transition-all duration-300 ${buttonClass}`}
                          >
                            <div className="flex items-center gap-4">
                              <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-black transition-colors
                                ${isSelected ? 'bg-white text-indigo-600' : 'bg-slate-50 text-slate-400'}`}>
                                {String.fromCharCode(65 + idx)}
                              </div>
                              <span>{opt}</span>
                              {isAnswerChecked && isCorrect && isSelected && <Check className="w-5 h-5 ml-auto text-emerald-600" />}
                              {isAnswerChecked && isCorrect && !isSelected && <Sparkles className="w-5 h-5 ml-auto text-emerald-500 animate-spin" />}
                              {isAnswerChecked && !isCorrect && isSelected && <X className="w-5 h-5 ml-auto text-red-600" />}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    <AnimatePresence>
                      {isAnswerChecked && (
                        <motion.div 
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className={`p-6 rounded-3xl flex items-center gap-4 border-2 ${
                            selectedAnswer === currentExercise.correctAnswer 
                              ? 'bg-emerald-50 border-emerald-100 text-emerald-800' 
                              : 'bg-amber-50 border-amber-100 text-amber-800'
                          }`}
                        >
                          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                            selectedAnswer === currentExercise.correctAnswer ? 'bg-emerald-500' : 'bg-amber-500'
                          }`}>
                            {selectedAnswer === currentExercise.correctAnswer 
                              ? <Trophy className="w-6 h-6 text-white" />
                              : <AlertCircle className="w-6 h-6 text-white" />
                            }
                          </div>
                          <div>
                            <p className="font-black text-xs uppercase tracking-widest mb-1">
                              {selectedAnswer === currentExercise.correctAnswer ? 'Ajoyib Natija!' : 'Harakatdan To\'xtamang!'}
                            </p>
                            <p className="text-sm font-bold opacity-90 leading-relaxed">
                              {selectedAnswer === currentExercise.correctAnswer 
                                ? "To'g'ri topdingiz! Bilimingiz yanada mustahkamlanmoqda. 🚀" 
                                : "Bu safar biroz adashdingiz, lekin xatolar o'rganish uchun eng yaxshi imkoniyatdir! 😊"}
                            </p>
                          </div>
                        </motion.div>
                      )}

                      {isAnswerChecked && (
                        <motion.div 
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          className="p-8 bg-indigo-50 rounded-3xl border-l-8 border-indigo-500 space-y-3"
                        >
                          <p className="text-sm font-black text-indigo-900 uppercase tracking-widest flex items-center gap-2">
                             <Lightbulb className="w-5 h-5" />
                             Yechim va tushuntirish
                          </p>
                          <p className="text-sm text-indigo-700 font-medium leading-relaxed">
                            {currentExercise.explanation}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <div className="flex gap-4">
                      {!isAnswerChecked ? (
                        <button
                          onClick={handleCheckAnswer}
                          disabled={!selectedAnswer}
                          className="flex-1 py-5 animate-rainbow-bg text-white rounded-[24px] font-black text-sm shadow-xl active:scale-95 disabled:opacity-50 transition-all uppercase tracking-widest"
                        >
                          Tekshirish
                        </button>
                      ) : (
                        <button
                          onClick={fetchNewExercise}
                          className="flex-1 py-5 bg-slate-900 text-white rounded-[24px] font-black text-sm shadow-xl hover:bg-slate-800 active:scale-95 transition-all uppercase tracking-widest flex items-center justify-center gap-3"
                        >
                          <span>Keyingi Mashq</span>
                          <ChevronRight className="w-5 h-5" />
                        </button>
                      )}
                    </div>
                  </div>
                ) : null}
              </div>
            </motion.div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        {viewMode === 'chat' && (
          <div className="p-6 sm:p-8 flex-shrink-0">
            <div className="relative bg-white/90 backdrop-blur-md border animate-rainbow-border rounded-[28px] shadow-2xl p-2 flex items-center ring-8 ring-white/30">
              <div className="flex items-center px-2">
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="p-3 text-slate-400 hover:animate-rainbow-text hover:bg-slate-50 rounded-2xl transition-all duration-200"
                >
                  <ImageIcon className="w-6 h-6" />
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    onChange={handleImageChange} 
                    className="hidden" 
                    accept="image/*" 
                  />
                </button>
              </div>
              
              <div className="flex-1 flex flex-col pt-1">
                 {selectedImage && (
                  <div className="relative inline-block w-16 h-16 ml-3 mb-2 animate-in zoom-in-50 duration-200">
                    <img src={selectedImage} alt="Preview" className="w-full h-full object-cover rounded-xl border-2 animate-rainbow-border" />
                    <button 
                      onClick={() => setSelectedImage(null)}
                      className="absolute -top-2 -right-2 p-1 bg-red-500 text-white rounded-full shadow-lg hover:scale-110 transition-transform"
                    >
                      <X className="w-2 h-2" />
                    </button>
                  </div>
                )}
                <input 
                  type="text" 
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                  placeholder={selectedImage ? "Rasm haqida so'rang yoki shunchaki yuboring..." : `${activeSubject} muammolabini yechamiz...`} 
                  className="bg-transparent px-4 py-3 outline-none text-sm text-slate-800 placeholder-slate-400 font-bold"
                />
              </div>

              <button 
                onClick={handleSend}
                disabled={(!input.trim() && !selectedImage) || isTyping}
                className={`flex items-center gap-2 px-6 py-3 rounded-2xl font-bold text-sm transition-all duration-200 shadow-xl active:scale-95
                  ${(!input.trim() && !selectedImage) || isTyping 
                    ? 'bg-slate-100 text-slate-300' 
                    : 'animate-rainbow-bg text-white shadow-indigo-200 ring-2 ring-white/50'}`}
              >
                <span>So'rash</span>
                <Send className="w-4 h-4" />
              </button>
            </div>
            <p className="text-center text-[10px] animate-rainbow-text mt-4 uppercase tracking-[0.25em] font-black">
              NAJOT TEACHER AI — Bilim yo'lida cheksiz imkoniyat
            </p>
          </div>
        )}
      </main>

      {/* Settings Modal */}
      <AnimatePresence>
        {isSettingsOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsSettingsOpen(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-2xl bg-white rounded-[32px] shadow-2xl overflow-hidden"
            >
              <div className="p-8 max-h-[90vh] overflow-y-auto no-scrollbar">
                <div className="flex items-center justify-between mb-8">
                  <h2 className="text-2xl font-bold text-slate-800 tracking-tight">Sozlamalar</h2>
                  <button 
                    onClick={() => setIsSettingsOpen(false)}
                    className="p-2 hover:bg-slate-100 rounded-full text-slate-400 transition-colors"
                  >
                    <X className="w-6 h-6" />
                  </button>
                </div>

                <div className="space-y-10">
                  {/* Subjects Section */}
                  <section>
                    <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest mb-4">Fanlar</h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-left">
                      {AVAILABLE_SUBJECTS.map((sub) => {
                        const isSelected = selectedSubjectIds.includes(sub.id);
                        return (
                          <button
                            key={sub.id}
                            onClick={() => toggleSubject(sub.id)}
                            className={`flex items-center gap-3 p-4 rounded-2xl border-2 transition-all duration-200
                              ${isSelected 
                                ? 'border-indigo-600 bg-indigo-50 text-indigo-700' 
                                : 'border-slate-100 bg-white hover:border-indigo-200'}`}
                          >
                            <div className={`p-2 rounded-xl ${isSelected ? 'bg-indigo-600 text-white' : 'bg-slate-50 text-slate-400'}`}>
                              {sub.icon}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-bold truncate">{sub.name}</p>
                            </div>
                            {isSelected && <Check className="w-4 h-4 text-indigo-600 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  {/* Background Section */}
                  <section>
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest">Fon (Background)</h3>
                      <span className="px-2 py-0.5 bg-amber-50 text-amber-600 text-[9px] font-black uppercase tracking-widest rounded-full border border-amber-100 flex items-center gap-1">
                        <Sparkles className="w-2.5 h-2.5 outline-none" />
                        Premium
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {BACKGROUND_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          onClick={() => setBgStyle(opt.id)}
                          className={`flex flex-col items-center gap-3 p-4 rounded-2xl border-2 transition-all duration-300
                            ${bgStyle === opt.id 
                              ? 'border-indigo-600 bg-indigo-50 text-indigo-700 shadow-md' 
                              : 'border-slate-100 bg-white hover:border-indigo-100'}`}
                        >
                          <div className={`w-full h-12 rounded-xl ring-1 ring-slate-100 ${opt.class} flex items-center justify-center overflow-hidden`}>
                             {bgStyle === opt.id && <Check className="w-5 h-5 text-indigo-600" />}
                          </div>
                          <span className="text-[11px] font-bold">{opt.name}</span>
                        </button>
                      ))}
                    </div>
                  </section>

                  {/* Premium Benefits Info */}
                  <section className="p-6 bg-slate-50 rounded-3xl border border-slate-100">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 rounded-xl animate-rainbow-bg flex items-center justify-center shadow-lg shadow-indigo-100">
                         <Sparkles className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <h4 className="text-sm font-black text-slate-800 uppercase tracking-wide">Najot Premium</h4>
                        <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Siz uchun barcha imkoniyatlar ochiq!</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {[
                        { title: "Smart Tahlil", desc: "Masalalarni bosqichma-bosqich yechish" },
                        { title: "Rasm Yuklash", desc: "Kitob yoki daftardagi masalalarni rasmga oling" },
                        { title: "Cheksiz Tarix", desc: "Barcha darslaringiz saqlanib qoladi" },
                        { title: "Maxsus Fonlar", desc: "O'qish jarayonini rangdor va qiziqarli qiling" }
                      ].map((benefit, i) => (
                        <div key={i} className="flex flex-col gap-1">
                          <span className="text-xs font-bold text-slate-800">{benefit.title}</span>
                          <span className="text-[10px] text-slate-400 font-medium">{benefit.desc}</span>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>

                <div className="mt-10 flex gap-3">
                  <button 
                    onClick={() => setIsSettingsOpen(false)}
                    className="flex-1 py-4 animate-rainbow-bg text-white rounded-2xl font-bold text-sm shadow-xl active:scale-95 transition-all"
                  >
                    Tayyor
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Summary Modal */}
      <AnimatePresence>
        {viewingSummary && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setViewingSummary(null)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-md"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 30 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 30 }}
              className="relative w-full max-w-lg bg-white rounded-[40px] shadow-2xl overflow-hidden"
            >
              <div className="p-10">
                <div className="flex items-center justify-between mb-8">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl animate-rainbow-bg flex items-center justify-center shadow-xl shadow-indigo-100">
                       <Sparkles className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h2 className="text-xl font-black text-slate-800 tracking-tight uppercase">Dars Xulosasi</h2>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{viewingSummary.title}</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => setViewingSummary(null)}
                    className="p-2 hover:bg-slate-100 rounded-full text-slate-400 transition-colors"
                  >
                    <X className="w-6 h-6" />
                  </button>
                </div>

                <div className="bg-slate-50/50 rounded-3xl p-6 border border-slate-100 mb-8 max-h-[50vh] overflow-y-auto no-scrollbar">
                  <div className="prose prose-sm prose-slate max-w-none">
                    <ReactMarkdown
                      components={{
                        a: ({ node, ...props }) => {
                          if (props.href?.startsWith('audio:')) {
                            const word = props.href.replace('audio:', '').trim();
                            return (
                              <button 
                                onClick={() => speakText(word)}
                                className="inline-flex items-center gap-1 px-2 py-0.5 bg-indigo-50 text-indigo-600 rounded-md hover:bg-indigo-100 transition-colors mx-1"
                              >
                                <Volume2 className="w-3 h-3" />
                                <span className="text-xs font-bold">{word}</span>
                              </button>
                            );
                          }
                          return <a {...props} />;
                        }
                      }}
                    >
                      {viewingSummary.summary || ""}
                    </ReactMarkdown>
                  </div>
                </div>

                <button 
                  onClick={() => setViewingSummary(null)}
                  className="w-full py-4 animate-rainbow-bg text-white rounded-[20px] font-black text-xs shadow-xl shadow-indigo-100 uppercase tracking-[0.2em] active:scale-95 transition-all"
                >
                  Tushunarli
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
