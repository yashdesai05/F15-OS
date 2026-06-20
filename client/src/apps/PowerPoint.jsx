import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
    Presentation, Play, Image as ImageIcon, Layout, Save, Plus, 
    ChevronLeft, ChevronRight, Check, AlertCircle, Trash2,
    Monitor, Type, Maximize2, Share2, User, Search, ChevronDown,
    Square, Circle, PlayCircle
} from 'lucide-react';
import { useWindowStore, useDialogStore } from '../store';

const PowerPoint = ({ window }) => {
  const { closeWindow, updateWindowProps } = useWindowStore();
  const { openThreeChoice } = useDialogStore();
  const [slides, setSlides] = useState([
    { id: 1, title: 'F15 OS', content: 'Modern Web Operating System\nVersion 1.0.0' },
    { id: 2, title: 'Future of Computing', content: 'Seamless interaction across environments.' }
  ]);
  const [activeSlide, setActiveSlide] = useState(0);
  const [title, setTitle] = useState('Presentation1.pptx');
  const [status, setStatus] = useState('');
  const [activeTab, setActiveTab] = useState('Home');
  const [isPresenting, setIsPresenting] = useState(false);

  const [savedSlidesString, setSavedSlidesString] = useState(JSON.stringify([
    { id: 1, title: 'F15 OS', content: 'Modern Web Operating System\nVersion 1.0.0' },
    { id: 2, title: 'Future of Computing', content: 'Seamless interaction across environments.' }
  ]));
  const [savedTitle, setSavedTitle] = useState('Presentation1.pptx');

  useEffect(() => {
    if (window?.title?.startsWith('PowerPoint - ')) {
        const fn = window.title.replace('PowerPoint - ', '');
        setTitle(fn);
        setSavedTitle(fn);
        const fetchFile = async () => {
            try {
                setStatus('loading');
                const res = await axios.get(`/api/files/${fn}`);
                if (res.data.content) {
                    const parsed = JSON.parse(res.data.content);
                    if (Array.isArray(parsed)) {
                        setSlides(parsed);
                        setSavedSlidesString(res.data.content);
                        setActiveSlide(0);
                    }
                }
                setStatus('');
            } catch (err) {
                console.error(err);
                setStatus('error');
            }
        };
        fetchFile();
    }
  }, [window?.title]);

  const addSlide = () => {
    setSlides([...slides, { id: Date.now(), title: 'New Slide', content: 'Click to add text' }]);
    setActiveSlide(slides.length);
  };

  const deleteSlide = (id) => {
    if (slides.length <= 1) return;
    const newSlides = slides.filter(s => s.id !== id);
    setSlides(newSlides);
    if (activeSlide >= newSlides.length) setActiveSlide(newSlides.length - 1);
  };

  const handleSave = async () => {
    try {
      setStatus('saving');
      const slidesStr = JSON.stringify(slides);
      await axios.post('/api/files', {
        name: title,
        content: slidesStr
      });
      setSavedSlidesString(slidesStr);
      setSavedTitle(title);
      setStatus('saved');
      setTimeout(() => setStatus(''), 2000);
      window.dispatchEvent(new CustomEvent('refresh_desktop'));
      return true;
    } catch {
      setStatus('error');
      setTimeout(() => setStatus(''), 2000);
      return false;
    }
  };

  useEffect(() => {
    const onCloseAttempt = () => {
      const isDirty = JSON.stringify(slides) !== savedSlidesString || title !== savedTitle;
      
      if (isDirty) {
        openThreeChoice(
          'Unsaved Changes',
          `Do you want to save changes to ${title}?`,
          async () => {
            const success = await handleSave();
            if (success) {
              closeWindow(window.id);
            }
          },
          () => {
            closeWindow(window.id);
          },
          () => {}
        );
      } else {
        closeWindow(window.id);
      }
    };

    updateWindowProps(window.id, { onCloseAttempt });
  }, [slides, savedSlidesString, title, savedTitle, window?.id, openThreeChoice, closeWindow, updateWindowProps]);

  const tabs = ['File', 'Home', 'Insert', 'Draw', 'Design', 'Transitions', 'Animations', 'Slide Show', 'Review', 'View'];

  if (isPresenting) {
      return (
          <div className="fixed inset-0 bg-black z-[10000] flex flex-col items-center justify-center animate-in zoom-in duration-500">
              <div onClick={() => setIsPresenting(false)} className="absolute top-4 right-4 text-white/20 hover:text-white cursor-pointer px-4 py-2 border border-white/10 rounded-full transition-all bg-white/5">
                  End Show [ESC]
              </div>
              <div className="bg-white aspect-video w-[90vw] shadow-2xl flex flex-col items-center justify-center p-24 text-center">
                  <h1 className="text-6xl font-black text-gray-900 mb-8">{slides[activeSlide]?.title}</h1>
                  <p className="text-3xl text-gray-500 whitespace-pre-wrap">{slides[activeSlide]?.content}</p>
              </div>
              <div className="mt-12 flex items-center space-x-12">
                  <button onClick={() => setActiveSlide(Math.max(0, activeSlide - 1))} className="p-4 rounded-full bg-white/5 hover:bg-white/10 text-white transition-all"><ChevronLeft size={32} /></button>
                  <span className="text-white text-xl font-mono">{activeSlide + 1} / {slides.length}</span>
                  <button onClick={() => setActiveSlide(Math.min(slides.length - 1, activeSlide + 1))} className="p-4 rounded-full bg-white/5 hover:bg-white/10 text-white transition-all"><ChevronRight size={32} /></button>
              </div>
          </div>
      );
  }

  return (
    <div className="flex flex-col h-full bg-[#f3f2f1] text-gray-800 font-sans">
      {/* Top Orange Header */}
      <div className="bg-[#b7472a] text-white h-10 flex items-center justify-between px-4 flex-shrink-0 shadow-md relative z-20">
        <div className="flex items-center space-x-4">
            <div className="bg-white/10 p-1.5 rounded hover:bg-white/20 cursor-pointer transition-colors">
                <Presentation size={16} />
            </div>
            <div className="flex flex-col">
                <input 
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="bg-transparent border-none outline-none text-[11px] font-bold leading-tight w-32 focus:bg-white/10 rounded px-1 text-white placeholder-white/50"
                />
                <span className="text-[9px] opacity-70 leading-tight px-1">Saved to F15 OS</span>
            </div>
        </div>
        
        <div className="absolute left-1/2 -translate-x-1/2 flex items-center bg-black/10 rounded-md px-3 py-1 w-1/3">
            <Search size={14} className="opacity-60 mr-2" />
            <input 
                type="text" 
                placeholder="Search" 
                className="bg-transparent border-none outline-none text-xs w-full placeholder:text-white/40"
            />
        </div>

        <div className="flex items-center space-x-3">
             <div className="flex items-center space-x-1 mr-4">
                {status === 'saving' && <div className="w-2 h-2 rounded-full bg-orange-300 animate-ping" />}
                <span className="text-[10px] opacity-60">
                    {status === 'saved' ? 'Saved' : (status === 'saving' ? 'Saving...' : '')}
                </span>
            </div>
            <div className="w-7 h-7 rounded-full bg-orange-400 flex items-center justify-center border border-white/20">
                <User size={16} />
            </div>
        </div>
      </div>

      {/* Ribbon Workspace */}
      <div className="bg-white border-b border-gray-200 shadow-sm relative z-10">
        <div className="flex items-center px-4 h-9">
            {tabs.map(tab => (
                <button 
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`h-full px-4 text-xs transition-all relative ${activeTab === tab ? 'text-[#b7472a] font-bold after:content-[""] after:absolute after:bottom-0 after:left-2 after:right-2 after:h-0.5 after:bg-[#b7472a]' : 'hover:bg-gray-100'}`}
                >
                    {tab}
                </button>
            ))}
        </div>

        {activeTab === 'File' && (
            <div className="h-24 px-6 flex items-center space-x-0 bg-white border-t border-gray-100 overflow-hidden">
                <div className="flex flex-col h-full py-2 px-4 border-r border-gray-100">
                    <div className="flex-1 flex flex-col justify-center space-y-1">
                        <button onClick={() => {
                            setSlides([{ id: Date.now(), title: 'New Presentation', content: 'Click to add text' }]);
                            setActiveSlide(0);
                        }} className="flex flex-col items-center justify-center p-2 hover:bg-gray-100 rounded text-[#b7472a] transition-all">
                            <Plus size={20} />
                            <span className="text-[10px] font-bold mt-1 leading-none text-center">New</span>
                        </button>
                    </div>
                    <span className="text-[9px] text-gray-400 text-center uppercase tracking-widest mt-1">Start</span>
                </div>
                <div className="flex flex-col h-full py-2 px-4 border-r border-gray-100">
                    <div className="flex-1 flex items-center space-x-2">
                        <button 
                            onClick={handleSave}
                            className="bg-[#b7472a] text-white px-5 py-2 rounded shadow-lg shadow-orange-500/10 hover:bg-[#963a22] transition-all flex items-center space-x-2 active:scale-95 text-xs font-bold"
                        >
                            <Save size={16} />
                            <span>Save</span>
                        </button>
                    </div>
                    <span className="text-[9px] text-gray-400 text-center uppercase tracking-widest mt-1">Actions</span>
                </div>
            </div>
        )}

        {activeTab === 'Home' && (
            <div className="h-24 px-6 flex items-center space-x-0 bg-white border-t border-gray-100 overflow-hidden">
                {/* Slides Group */}
                <div className="flex flex-col h-full py-2 px-4 border-r border-gray-100">
                    <div className="flex-1 flex flex-col justify-center space-y-1">
                        <button onClick={addSlide} className="flex flex-col items-center justify-center p-2 hover:bg-gray-100 rounded text-[#b7472a] transition-all">
                            <Plus size={24} />
                            <span className="text-[10px] font-bold mt-1 leading-none text-center">New<br/>Slide</span>
                        </button>
                    </div>
                    <span className="text-[9px] text-gray-400 text-center uppercase tracking-widest mt-1">Slides</span>
                </div>

                {/* Font Group */}
                <div className="flex flex-col h-full py-2 px-4 border-r border-gray-100">
                    <div className="flex-1 flex flex-col justify-center space-y-2">
                        <div className="flex items-center space-x-1">
                            <div className="flex items-center border border-gray-200 rounded px-2 py-0.5 text-[11px] w-28 cursor-pointer hover:bg-gray-50">
                                <span className="flex-1 truncate">Arial Nova</span>
                                <ChevronDown size={12} />
                            </div>
                            <div className="flex items-center border border-gray-200 rounded px-2 py-0.5 text-[11px] w-12 cursor-pointer hover:bg-gray-50">
                                <span className="flex-1">24</span>
                                <ChevronDown size={12} />
                            </div>
                        </div>
                        <div className="flex items-center space-x-1">
                            <RibbonButton icon={Type} />
                            <RibbonButton icon={Layout} />
                            <RibbonButton icon={Plus} />
                        </div>
                    </div>
                    <span className="text-[9px] text-gray-400 text-center uppercase tracking-widest mt-1">Font</span>
                </div>

                {/* Draw Group */}
                <div className="flex flex-col h-full py-2 px-4 border-r border-gray-100">
                    <div className="flex-1 flex flex-col justify-center space-y-1">
                        <div className="grid grid-cols-2 gap-1">
                             <div className="p-1 hover:bg-gray-100 rounded border border-gray-100 flex items-center justify-center text-blue-500"><Square size={14} /></div>
                             <div className="p-1 hover:bg-gray-100 rounded border border-gray-100 flex items-center justify-center text-red-500"><Circle size={14} /></div>
                        </div>
                    </div>
                    <span className="text-[9px] text-gray-400 text-center uppercase tracking-widest mt-1">Shapes</span>
                </div>

                {/* Actions Group */}
                <div className="flex flex-col h-full py-2 px-6 border-r border-gray-100">
                     <div className="flex-1 flex items-center space-x-4">
                        <button 
                            onClick={() => setIsPresenting(true)}
                            className="flex flex-col items-center justify-center p-3 hover:bg-gray-100 rounded text-gray-600 transition-all group"
                        >
                            <PlayCircle size={28} className="group-hover:text-[#b7472a] transition-colors" />
                            <span className="text-[10px] font-bold mt-1 uppercase tracking-tighter">Present</span>
                        </button>
                     </div>
                </div>
            </div>
        )}
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Slides Sidebar */}
        <div className="w-56 bg-white border-r border-gray-200 overflow-y-auto p-4 space-y-4 shadow-inner custom-scrollbar">
            <div className="flex items-center justify-between mb-4">
                <span className="text-[10px] font-black uppercase tracking-widest opacity-30">Slide Layout</span>
                <Trash2 size={12} className="opacity-20 hover:text-red-500 cursor-pointer" onClick={() => deleteSlide(slides[activeSlide]?.id)} />
            </div>
            {slides.map((slide, i) => (
                <div 
                    key={slide.id}
                    onClick={() => setActiveSlide(i)}
                    className={`relative group aspect-video border-2 rounded-md transition-all cursor-pointer bg-white shadow-sm overflow-hidden ${activeSlide === i ? 'border-[#b7472a] ring-4 ring-[#b7472a]/10' : 'border-gray-200 hover:border-gray-300'}`}
                >
                    <div className="text-[10px] font-black scale-[0.3] origin-top-left p-12 w-[333%] h-full flex flex-col items-center justify-center text-center">
                        <div className="text-4xl mb-4 truncate w-full">{slide.title}</div>
                        <div className="w-full h-1 bg-gray-100 mb-4" />
                        <div className="text-xl line-clamp-3 opacity-40">{slide.content}</div>
                    </div>
                    <span className={`absolute -left-1 top-1/2 -translate-y-1/2 text-[11px] font-black transition-all ${activeSlide === i ? 'text-[#b7472a] scale-125' : 'text-gray-300'}`}>{i + 1}</span>
                    <div className={`absolute top-0 left-0 w-1 h-full transition-all ${activeSlide === i ? 'bg-[#b7472a]' : 'bg-transparent'}`} />
                </div>
            ))}
            <button onClick={addSlide} className="w-full aspect-video border-2 border-dashed border-gray-200 rounded-md flex flex-col items-center justify-center text-gray-300 hover:border-[#b7472a] hover:text-[#b7472a] transition-all group">
                <Plus size={24} className="group-hover:scale-125 transition-transform" />
                <span className="text-[10px] font-bold mt-2">Add New</span>
            </button>
        </div>

        {/* Main Canvas Workspace */}
        <div className="flex-1 bg-[#f3f2f1] overflow-hidden flex flex-col p-12 items-center relative custom-scrollbar overflow-y-auto">
            {/* Slide Sheet */}
            <div className="bg-white aspect-video w-full max-w-[800px] shadow-[0_20px_50px_rgba(0,0,0,0.1)] flex flex-col items-center justify-center p-16 text-center group relative border border-white flex-shrink-0 animate-in fade-in zoom-in duration-300">
                <input 
                    className="text-5xl font-black mb-8 w-full text-center outline-none border-b-4 border-transparent focus:border-[#b7472a]/10 bg-transparent text-gray-800 transition-all"
                    value={slides[activeSlide]?.title}
                    onChange={(e) => {
                        const newSlides = [...slides];
                        newSlides[activeSlide].title = e.target.value;
                        setSlides(newSlides);
                    }}
                    placeholder="Click to add Title"
                />
                <textarea 
                    className="text-xl text-gray-400 w-full text-center outline-none bg-transparent resize-none h-48 focus:text-gray-600 transition-colors font-medium leading-relaxed"
                    value={slides[activeSlide]?.content}
                    onChange={(e) => {
                        const newSlides = [...slides];
                        newSlides[activeSlide].content = e.target.value;
                        setSlides(newSlides);
                    }}
                    placeholder="Click to add Subtitle or Body text"
                />
                
                {/* Visual accents (the red dots / guides) */}
                <div className="absolute top-4 left-4 w-2 h-2 rounded-full bg-gray-100" />
                <div className="absolute top-4 right-4 w-2 h-2 rounded-full bg-gray-100" />
                <div className="absolute bottom-4 left-4 w-2 h-2 rounded-full bg-gray-100" />
                <div className="absolute bottom-4 right-4 w-2 h-2 rounded-full bg-gray-100" />
            </div>

            {/* Quick Actions Overlay */}
            <div className="mt-8 flex items-center space-x-6 bg-white/50 backdrop-blur-md px-6 py-2 rounded-full shadow-lg border border-white/20">
                <button className="p-2 hover:bg-white/50 rounded-full transition-all text-gray-400 hover:text-[#b7472a]"><ImageIcon size={18} /></button>
                <button className="p-2 hover:bg-white/50 rounded-full transition-all text-gray-400 hover:text-[#b7472a]"><Layout size={18} /></button>
                <div className="w-[1px] h-4 bg-gray-300" />
                <button className="p-2 hover:bg-white/50 rounded-full transition-all text-gray-400 hover:text-[#b7472a]"><Share2 size={18} /></button>
            </div>
        </div>
      </div>

      {/* Modern PowerPoint Status Bar */}
      <div className="bg-[#b7472a] text-white h-7 flex items-center justify-between px-6 text-[10px] font-medium flex-shrink-0 z-20">
          <div className="flex items-center space-x-6">
              <span className="hover:bg-white/10 px-2 h-full flex items-center cursor-pointer">Slide {activeSlide + 1} of {slides.length}</span>
              <div className="flex items-center space-x-1 opacity-60">
                 <Monitor size={12} />
                 <span>Primary Display</span>
              </div>
          </div>
          <div className="flex items-center space-x-8">
              <button 
                onClick={() => setIsPresenting(true)}
                className="flex items-center space-x-2 hover:bg-white/10 px-3 h-full cursor-pointer transition-colors"
                title="Start from beginning"
              >
                  <Play size={12} />
                  <span>Presenter Mode</span>
              </button>
              <span className="hover:bg-white/10 px-2 h-full flex items-center cursor-pointer uppercase tracking-widest font-bold">English (US)</span>
              <Maximize2 size={12} className="opacity-60 hover:opacity-100 cursor-pointer" />
          </div>
      </div>
    </div>
  );
};

const RibbonButton = ({ icon: Icon, onClick, active }) => {
    return (
        <button 
            onClick={onClick}
            className={`p-2 rounded transition-all ${active ? 'bg-orange-100 text-[#b7472a]' : 'hover:bg-gray-100 text-gray-500'}`}
        >
            <Icon size={18} strokeWidth={active ? 3 : 2} />
        </button>
    );
};

export default PowerPoint;
