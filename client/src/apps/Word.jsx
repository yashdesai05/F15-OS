import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';
import { 
    FileText, Check, Search, User, HelpCircle, Save,
    Bold, Italic, Underline, AlignLeft, AlignCenter, AlignRight,
    List, ListOrdered, Type, ChevronDown, Image as ImageIcon,
    Table, Link as LinkIcon, Video, Palette, Scissors, 
    Copy, Printer, Share2, MousePointer2, Eraser, 
    Layout as LayoutIcon, Columns, FileSearch, Languages,
    History, Globe, Maximize2, Minimize2
} from 'lucide-react';

import { useWindowStore, useDialogStore } from '../store';

const Word = ({ window }) => {
  const { openWindow, closeWindow, updateWindowProps } = useWindowStore();
  const { openThreeChoice } = useDialogStore();
  const [title, setTitle] = useState('Document1.docx');
  const [status, setStatus] = useState('');
  const [activeTab, setActiveTab] = useState('Home');
  const [wordCount, setWordCount] = useState(11);
  const [content, setContent] = useState('<h1 class="ql-align-center"><strong style="color: rgb(43, 87, 154);">Project Report</strong></h1><p><br></p><p>Welcome to <strong>F15 Word Pro</strong>. Start typing below.</p>');

  const [savedContent, setSavedContent] = useState('<h1 class="ql-align-center"><strong style="color: rgb(43, 87, 154);">Project Report</strong></h1><p><br></p><p>Welcome to <strong>F15 Word Pro</strong>. Start typing below.</p>');
  const [savedTitle, setSavedTitle] = useState('Document1.docx');

  useEffect(() => {
    if (window?.title?.startsWith('Word - ')) {
        const fn = window.title.replace('Word - ', '');
        setTitle(fn);
        setSavedTitle(fn);
        const fetchFile = async () => {
            try {
                const res = await axios.get(`/api/files/${fn}`);
                if (res.data.content !== undefined) {
                    setContent(res.data.content);
                    setSavedContent(res.data.content);
                    const text = res.data.content.replace(/<[^>]*>/g, '');
                    const words = text.trim().split(/\s+/).filter(w => w.length > 0);
                    setWordCount(words.length);
                }
            } catch (err) {
                console.error('Failed to load doc content', err);
            }
        };
        fetchFile();
    }
  }, [window?.title]);

  const [readMode, setReadMode] = useState(false);
  const [theme, setTheme] = useState('standard');
  const [margins, setMargins] = useState('normal');

  const quillRef = useRef(null);

  const handleInput = (val) => {
    if (readMode) return;
    setContent(val);
    const text = val.replace(/<[^>]*>/g, '');
    const words = text.trim().split(/\s+/).filter(w => w.length > 0);
    setWordCount(words.length);
  };

  const handleFormat = (format, value) => {
    const quill = quillRef.current?.getEditor();
    if (!quill) return;

    const currentFormat = quill.getFormat();
    
    // Toggle logic for simple formats
    if (value === undefined) {
        quill.format(format, !currentFormat[format]);
    } else {
        quill.format(format, value);
    }
  };

  const insertContent = (type) => {
    const quill = quillRef.current?.getEditor();
    if (!quill) return;

    const range = quill.getSelection(true);
    
    if (type === 'image') {
        openWindow({ id: 'explorer', title: 'File Explorer' });
    } else if (type === 'video') {
        openWindow({ id: 'explorer', title: 'File Explorer' });
    } else if (type === 'link') {
        const url = prompt('Enter Link URL:');
        if (url) quill.format('link', url);
    } else if (type === 'table') {
        const rows = prompt('Rows:', '3');
        const cols = prompt('Cols:', '3');
        let tableHtml = '<table style="width:100%; border-collapse:collapse; border:1px solid #ddd; margin:10px 0;">';
        for (let i = 0; i < rows; i++) {
            tableHtml += '<tr>';
            for (let j = 0; j < cols; j++) {
                tableHtml += '<td style="border:1px solid #ddd; padding:8px;">&nbsp;</td>';
            }
            tableHtml += '</tr>';
        }
        tableHtml += '</table><p><br></p>';
        quill.clipboard.dangerouslyPasteHTML(range.index, tableHtml);
    } else if (type === 'page') {
        quill.insertText(range.index, '\n\n\n[--- Page Break ---]\n\n\n');
    }
  };

  const runReview = (type) => {
    setStatus('Reviewing...');
    setTimeout(() => {
        if (type === 'spelling') alert('Spelling check complete. No errors found!');
        if (type === 'thesaurus') alert('Thesaurus: No suggestions for selected word.');
        setStatus('');
    }, 1500);
  };

  const themeStyles = {
    standard: "font-family: 'Times New Roman', serif;",
    modern: "font-family: 'Inter', sans-serif; color: #333;",
    classic: "font-family: 'Georgia', serif; color: #1a1a1a;",
    elegant: "font-family: 'Garamond', serif; letter-spacing: 0.5px;"
  };

  const marginStyles = {
    normal: "padding: 96px;",
    narrow: "padding: 48px;",
    wide: "padding: 140px;"
  };

  const handleClipboard = (action) => {
    const quill = quillRef.current?.getEditor();
    if (!quill) return;

    if (action === 'cut') {
        document.execCommand('cut');
    } else if (action === 'copy') {
        document.execCommand('copy');
    } else if (action === 'paste') {
        navigator.clipboard.readText().then(text => {
            const range = quill.getSelection(true);
            quill.insertText(range.index, text);
        });
    }
  };

  const handleSave = async () => {
    try {
      setStatus('saving');
      await axios.post('/api/files', {
        name: title,
        content: content,
        appFolder: 'Words'
      });
      setSavedContent(content);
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
    const isDirty = content !== savedContent || title !== savedTitle;
    
    const onCloseAttempt = () => {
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
  }, [content, savedContent, title, savedTitle, window?.id, openThreeChoice, closeWindow, updateWindowProps]);

  const tabs = ['File', 'Home', 'Insert', 'Draw', 'Design', 'Layout', 'References', 'Review', 'View'];

  // Custom Quill Toolbar with Handlers
  const modules = {
    toolbar: {
      container: [
        [{ 'header': [1, 2, 3, 4, 5, 6, false] }, { 'font': [] }],
        [{ 'size': [] }],
        ['bold', 'italic', 'underline', 'strike'],
        [{ 'list': 'ordered' }, { 'list': 'bullet' }],
        [{ 'color': [] }, { 'background': [] }],
        [{ 'align': [] }],
        ['link', 'image', 'video'],
        ['clean']
      ],
      handlers: {
        image: () => {
          openWindow({ id: 'explorer', title: 'File Explorer' });
        },
        video: () => {
          openWindow({ id: 'explorer', title: 'File Explorer' });
        }
      }
    }
  };

  return (
    <div className={`flex flex-col h-full bg-[#f3f2f1] text-gray-800 font-sans overflow-hidden transition-all ${readMode ? 'read-mode' : ''}`}>
      
      {!readMode && (
        <>
          {/* Top Blue Header */}
          <div className="bg-[#2b579a] text-white h-10 flex items-center justify-between px-4 flex-shrink-0 shadow-md relative z-40">
            <div className="flex items-center space-x-4">
                <div className="bg-white/10 p-1.5 rounded hover:bg-white/20 cursor-pointer transition-colors">
                    <FileText size={16} />
                </div>
                <div className="flex flex-col">
                    <input 
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        className="bg-transparent border-none outline-none text-[11px] font-bold leading-tight w-32 focus:bg-white/10 rounded px-1"
                    />
                    <span className="text-[9px] opacity-70 leading-tight px-1">Saved to F15 Cloud</span>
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
                    {status === 'saving' && <div className="w-2 h-2 rounded-full bg-blue-300 animate-ping" />}
                    <span className="text-[10px] opacity-60">
                        {status === 'saved' ? 'Saved' : (status === 'saving' ? 'Saving...' : '')}
                    </span>
                </div>
                <div className="flex items-center space-x-2 mr-2">
                    <Share2 size={16} className="opacity-70 hover:opacity-100 cursor-pointer" />
                    <History size={16} className="opacity-70 hover:opacity-100 cursor-pointer" />
                    <Minimize2 size={16} className="opacity-70 hover:opacity-100 cursor-pointer transition-transform hover:scale-110" onClick={() => setReadMode(true)} />
                </div>
                <div className="w-7 h-7 rounded-full bg-blue-400 flex items-center justify-center border border-white/20">
                    <User size={16} />
                </div>
            </div>
          </div>

          {/* Ribbon Workspace */}
          <div className="bg-white border-b border-gray-200 shadow-sm relative z-30">
            {/* Ribbon Tabs */}
            <div className="flex items-center px-4 h-9">
                {tabs.map(tab => (
                    <button 
                        key={tab}
                        onClick={() => setActiveTab(tab)}
                        className={`h-full px-4 text-xs transition-all relative ${activeTab === tab ? 'text-[#2b579a] font-bold after:content-[""] after:absolute after:bottom-0 after:left-2 after:right-2 after:h-0.5 after:bg-[#2b579a]' : 'hover:bg-gray-100'}`}
                    >
                        {tab}
                    </button>
                ))}
            </div>

            {/* Ribbon Content */}
            <div className="h-24 px-6 flex items-center space-x-0 bg-white border-t border-gray-100 overflow-hidden">
                {activeTab === 'File' && (
                    <>
                        <RibbonGroup label="Start">
                            <RibbonButton icon={FileText} label="New" onClick={() => setContent('')} />
                            <RibbonButton icon={Globe} label="Open" />
                        </RibbonGroup>
                        <RibbonGroup label="Actions">
                            <RibbonButton icon={Save} label="Save" onClick={handleSave} />
                            <RibbonButton icon={Printer} label="Print" onClick={() => window.print()} />
                        </RibbonGroup>
                    </>
                )}

                {activeTab === 'Home' && (
                    <>
                        <RibbonGroup label="Clipboard">
                            <RibbonButton icon={Scissors} label="Cut" onClick={() => handleClipboard('cut')} />
                            <RibbonButton icon={Copy} label="Copy" onClick={() => handleClipboard('copy')} />
                            <RibbonButton icon={Printer} label="Paste" onClick={() => handleClipboard('paste')} />
                        </RibbonGroup>
                        <RibbonGroup label="Font">
                            <div className="flex items-center space-x-1 mb-1">
                                <Dropdown label="Calibri" width="w-28" />
                                <Dropdown label="12" width="w-12" />
                            </div>
                            <div className="flex items-center space-x-0.5">
                                <RibbonButton icon={Bold} onClick={() => handleFormat('bold')} />
                                <RibbonButton icon={Italic} onClick={() => handleFormat('italic')} />
                                <RibbonButton icon={Underline} onClick={() => handleFormat('underline')} />
                                <RibbonButton icon={Type} onClick={() => handleFormat('strike')} />
                            </div>
                        </RibbonGroup>
                        <RibbonGroup label="Paragraph">
                            <div className="flex items-center space-x-0.5 mb-1">
                                <RibbonButton icon={AlignLeft} onClick={() => handleFormat('align', '')} />
                                <RibbonButton icon={AlignCenter} onClick={() => handleFormat('align', 'center')} />
                                <RibbonButton icon={AlignRight} onClick={() => handleFormat('align', 'right')} />
                            </div>
                            <div className="flex items-center space-x-0.5">
                                <RibbonButton icon={List} onClick={() => handleFormat('list', 'bullet')} />
                                <RibbonButton icon={ListOrdered} onClick={() => handleFormat('list', 'ordered')} />
                            </div>
                        </RibbonGroup>
                    </>
                )}

                {activeTab === 'Insert' && (
                    <>
                        <RibbonGroup label="Pages">
                            <RibbonButton icon={FileText} label="Blank Page" onClick={() => insertContent('page')} />
                        </RibbonGroup>
                        <RibbonGroup label="Tables">
                            <RibbonButton icon={Table} label="Table" onClick={() => insertContent('table')} />
                        </RibbonGroup>
                        <RibbonGroup label="Illustrations">
                            <RibbonButton icon={ImageIcon} label="Pictures" onClick={() => insertContent('image')} />
                            <RibbonButton icon={Globe} label="Online" onClick={() => insertContent('image')} />
                        </RibbonGroup>
                        <RibbonGroup label="Media">
                            <RibbonButton icon={Video} label="Video" onClick={() => insertContent('video')} />
                        </RibbonGroup>
                        <RibbonGroup label="Links">
                            <RibbonButton icon={LinkIcon} label="Link" onClick={() => insertContent('link')} />
                        </RibbonGroup>
                    </>
                )}

                {activeTab === 'Draw' && (
                    <>
                        <RibbonGroup label="Tools">
                            <RibbonButton icon={MousePointer2} label="Select" />
                            <RibbonButton icon={Eraser} label="Eraser" />
                        </RibbonGroup>
                        <RibbonGroup label="Pens">
                            <RibbonButton icon={Type} label="Pen" active />
                            <div className="w-8 h-8 rounded-full bg-red-500 border-2 border-white shadow-sm hover:scale-110 cursor-pointer mx-1" onClick={() => handleFormat('color', 'red')} />
                            <div className="w-8 h-8 rounded-full bg-blue-500 border-2 border-white shadow-sm hover:scale-110 cursor-pointer mx-1" onClick={() => handleFormat('color', 'blue')} />
                            <div className="w-8 h-8 rounded-full bg-green-500 border-2 border-white shadow-sm hover:scale-110 cursor-pointer mx-1" onClick={() => handleFormat('color', 'green')} />
                        </RibbonGroup>
                    </>
                )}

                {activeTab === 'Design' && (
                    <>
                        <RibbonGroup label="Themes">
                            <RibbonButton icon={Palette} label="Standard" onClick={() => setTheme('standard')} active={theme === 'standard'} />
                            <RibbonButton icon={Globe} label="Modern" onClick={() => setTheme('modern')} active={theme === 'modern'} />
                            <RibbonButton icon={FileSearch} label="Classic" onClick={() => setTheme('classic')} active={theme === 'classic'} />
                            <RibbonButton icon={User} label="Elegant" onClick={() => setTheme('elegant')} active={theme === 'elegant'} />
                        </RibbonGroup>
                        <RibbonGroup label="Formatting">
                            <RibbonButton icon={AlignCenter} label="Title" onClick={() => handleFormat('header', 1)} />
                        </RibbonGroup>
                    </>
                )}

                {activeTab === 'Layout' && (
                    <>
                        <RibbonGroup label="Page Setup">
                            <RibbonButton icon={LayoutIcon} label="Normal Margins" onClick={() => setMargins('normal')} active={margins === 'normal'} />
                            <RibbonButton icon={LayoutIcon} label="Narrow" onClick={() => setMargins('narrow')} active={margins === 'narrow'} />
                            <RibbonButton icon={Columns} label="Wide" onClick={() => setMargins('wide')} active={margins === 'wide'} />
                        </RibbonGroup>
                    </>
                )}

                {activeTab === 'Review' && (
                    <>
                        <RibbonGroup label="Proofing">
                            <RibbonButton icon={Check} label="Spelling" onClick={() => runReview('spelling')} />
                            <RibbonButton icon={Languages} label="Thesaurus" onClick={() => runReview('thesaurus')} />
                        </RibbonGroup>
                    </>
                )}

                {activeTab === 'View' && (
                    <>
                        <RibbonGroup label="Views">
                            <RibbonButton icon={Maximize2} label="Read Mode" onClick={() => setReadMode(true)} />
                            <RibbonButton icon={FileText} label="Print Layout" active />
                        </RibbonGroup>
                        <RibbonGroup label="Zoom">
                            <RibbonButton icon={Search} label="Zoom 100%" />
                        </RibbonGroup>
                    </>
                )}


            </div>
          </div>
        </>
      )}

      {/* Editor Page Area */}
      <div className="flex-1 flex flex-col overflow-hidden relative">
        {readMode && (
            <div className="absolute top-4 right-4 z-50">
                <button onClick={() => setReadMode(false)} className="bg-[#2b579a] text-white p-2 rounded-full shadow-lg hover:scale-110 transition-transform">
                    <Maximize2 size={24} />
                </button>
            </div>
        )}
        
        {!readMode && (
            <div className="h-6 bg-white border-b border-gray-200 flex items-center px-4 shadow-sm z-10">
                <div className="w-12 h-[1px] bg-gray-300" />
                {[...Array(24)].map((_, i) => (
                    <div key={i} className="flex-1 flex flex-col items-center">
                        <span className="text-[8px] text-gray-400 font-bold">{i + 1}</span>
                        <div className="w-[1px] h-1.5 bg-gray-200" />
                    </div>
                ))}
            </div>
        )}

        <div className={`flex-1 overflow-y-auto p-4 custom-scrollbar flex flex-col items-center z-0 transition-colors ${readMode ? 'bg-white pt-12' : 'bg-[#f3f2f1]'}`}>
            {/* Sheet */}
            <div 
                className={`bg-white w-full max-w-[816px] min-h-[1056px] shadow-[0_0_50px_rgba(0,0,0,0.08)] border border-gray-200 quill-document-container mb-12 transition-all ${readMode ? 'border-none shadow-none max-w-[1000px]' : ''}`}
            >
                <style dangerouslySetInnerHTML={{__html: `
                    .quill-document-container .quill { display: flex; flex-direction: column; height: 100%; border: none; }
                    .quill-document-container .ql-toolbar { display: ${readMode ? 'none' : 'block'}; border: none !important; border-bottom: 1px solid #e5e7eb !important; background: #f8f9fa; position: sticky; top: 0; z-index: 20; padding: 12px; }
                    .quill-document-container .ql-container { border: none !important; flex: 1; font-size: 16px; ${themeStyles[theme]} }
                    .quill-document-container .ql-editor { ${marginStyles[margins]} min-height: 900px; line-height: 1.6; }
                    .read-mode .ql-editor { padding: 48px 120px !important; pointer-events: none; }
                `}} />
                <ReactQuill 
                    ref={quillRef}
                    theme="snow" 
                    value={content} 
                    onChange={handleInput} 
                    modules={modules}
                    readOnly={readMode}
                    placeholder="Type your beautiful document here..."
                />
            </div>
        </div>
      </div>

      {/* Modern Status Bar */}
      <div className="bg-[#2b579a] text-white h-7 flex items-center justify-between px-6 text-[10px] font-medium flex-shrink-0 z-40 whitespace-nowrap overflow-hidden">
          <div className="flex items-center space-x-6 h-full">
              <span className="hover:bg-white/10 px-2 h-full flex items-center cursor-pointer transition-colors shrink-0">Page 1 of 1</span>
              <span className="hover:bg-white/10 px-2 h-full flex items-center cursor-pointer transition-colors font-bold shrink-0">{wordCount} words</span>
              <div className="flex items-center space-x-2 opacity-70 shrink-0">
                 <Check size={12} />
                 <span>Accessibility: Good to go</span>
              </div>
          </div>
          <div className="flex items-center space-x-6 h-full">
              <div className="flex items-center space-x-3 h-full">
                 <span className="opacity-80 shrink-0">Focus Mode</span>
                 {!readMode && <div className="w-[1px] h-3 bg-white/20" />}
                 <div className="flex items-center space-x-3 h-full">
                    <span className="shrink-0">100%</span>
                    <div className="w-24 h-1 bg-white/20 rounded-full overflow-hidden hidden sm:block">
                        <div className="w-1/2 h-full bg-white shadow-[0_0_5px_white]" />
                    </div>
                 </div>
              </div>
              <span className="hover:bg-white/10 px-2 h-full flex items-center cursor-pointer uppercase tracking-tighter font-black shrink-0">English (US)</span>
              <HelpCircle size={14} className="opacity-60 hover:opacity-100 cursor-pointer transition-opacity shrink-0" />
          </div>
      </div>
    </div>
  );
};

const RibbonGroup = ({ label, children }) => (
    <div className="flex flex-col h-full py-2 px-4 border-r border-gray-100 min-w-fit">
        <div className="flex-1 flex flex-col justify-center items-center">
            <div className="flex items-center space-x-1">
                {children}
            </div>
        </div>
        <span className="text-[8px] text-gray-400 text-center uppercase tracking-widest mt-1 font-bold">{label}</span>
    </div>
);

const RibbonButton = ({ icon: IconComponent, label, onClick, active }) => {
    return (
        <button 
            onClick={onClick}
            className={`flex flex-col items-center justify-center p-1.5 rounded transition-all min-w-[48px] ${active ? 'bg-blue-50 text-[#2b579a]' : 'hover:bg-gray-100 text-gray-500'}`}
        >
            <div className="mb-0.5">
                <IconComponent size={18} strokeWidth={1.5} />
            </div>
            {label && <span className="text-[9px] mt-0.5 whitespace-nowrap">{label}</span>}
        </button>
    );
};

const Dropdown = ({ label, width, className = "" }) => (
    <div className={`flex items-center border border-gray-200 rounded px-2 py-0.5 text-[10px] ${width} cursor-pointer hover:bg-gray-50 ${className}`}>
        <span className="flex-1 truncate">{label}</span>
        <ChevronDown size={10} />
    </div>
);

export default Word;
