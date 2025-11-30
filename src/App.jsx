import React, { useState, useEffect, useRef, useLayoutEffect } from 'react';
import { 
  FileText, Save, Printer, Undo, Redo, 
  Bold, Italic, Underline, Strikethrough, 
  AlignLeft, AlignCenter, AlignRight, AlignJustify, 
  Minus, Square, X, 
  Scissors, Copy, Clipboard, PaintBucket, 
  ChevronDown, Type, Highlighter,
  List, ListOrdered, CornerUpLeft, CornerUpRight, // 修复：使用更稳定的图标替代 Indent
  Search, MousePointer2
} from 'lucide-react';

// =====================================================================================
// 【⚠️ 关键步骤：本地打包前请取消注释 ⚠️】
// 在您的本地 VS Code 中，请务必删除下面两行开头的 "//" 符号！
// =====================================================================================
import mammoth from 'mammoth'; 
import JSZip from 'jszip';
// =====================================================================================

const PAGE_MIN_HEIGHT = 1056; 
const CHARS_PER_PAGE_ESTIMATE = 750;

export default function App() {
  const [fullText, setFullText] = useState(""); 
  const [currentIndex, setCurrentIndex] = useState(0); 
  const [pages, setPages] = useState([""]); 
  const [pageOffset, setPageOffset] = useState(0); 
  const [isLoaded, setIsLoaded] = useState(false);
  const [fileName, setFileName] = useState("Document1");
  const [statusMessage, setStatusMessage] = useState(""); 
  const [showJumpModal, setShowJumpModal] = useState(false);
  const [jumpTarget, setJumpTarget] = useState("");
  
  const fileInputRef = useRef(null);
  const pageRefs = useRef([]); 
  const bottomRef = useRef(null); 

  useLayoutEffect(() => {
    const lastPageIndex = pages.length - 1;
    const lastPageContent = pages[lastPageIndex];
    if (lastPageContent === "") return;

    const lastPageEl = pageRefs.current[lastPageIndex];
    if (lastPageEl) {
      const contentHeight = lastPageEl.scrollHeight;
      if (contentHeight > PAGE_MIN_HEIGHT + 5) {
        setPages(prev => [...prev, ""]);
      }
    }
    if (bottomRef.current) bottomRef.current.scrollIntoView({ behavior: "smooth" });
  }, [pages]);

  const processLoadedText = (text, name, fileSize) => {
    setFullText(text);
    const storageKey = `loaf_progress_${name}_${fileSize}`;
    const savedIndexStr = localStorage.getItem(storageKey);
    let initialIndex = 0;
    let initialOffset = 0;
    
    if (savedIndexStr) {
      const index = parseInt(savedIndexStr, 10);
      if (!isNaN(index) && index < text.length) {
        initialIndex = index;
        initialOffset = Math.floor(index / CHARS_PER_PAGE_ESTIMATE);
        setStatusMessage("已恢复进度");
        setTimeout(() => setStatusMessage(""), 3000);
      }
    }
    
    setCurrentIndex(initialIndex);
    setPageOffset(initialOffset);
    setPages([""]); 
    pageRefs.current = [];
    setIsLoaded(true);
  };

  const parseEpub = async (file) => {
     try {
       // 检查是否取消了注释 (为本地打包准备)
       if (typeof JSZip === 'undefined') {
         throw new Error("请在代码顶部取消 import JSZip 的注释！");
       }

       const zip = await new JSZip().loadAsync(file);
       const containerXml = await zip.file("META-INF/container.xml").async("string");
       const parser = new DOMParser();
       const rootPath = parser.parseFromString(containerXml, "application/xml").querySelector("rootfile").getAttribute("full-path");
       const opfXml = await zip.file(rootPath).async("string");
       const opfDoc = parser.parseFromString(opfXml, "application/xml");
       const manifest = {};
       opfDoc.querySelectorAll("manifest > item").forEach(item => manifest[item.getAttribute("id")] = item.getAttribute("href"));
       const spine = [];
       opfDoc.querySelectorAll("spine > itemref").forEach(item => spine.push(item.getAttribute("idref")));
       let extractedText = "";
       const rootDir = rootPath.indexOf('/') !== -1 ? rootPath.substring(0, rootPath.lastIndexOf("/") + 1) : "";
       for (const id of spine) {
         const href = manifest[id];
         if (href) {
             const fileData = zip.file(rootDir + href);
             if (fileData) {
                 const htmlContent = await fileData.async("string");
                 const doc = parser.parseFromString(htmlContent, "text/html");
                 extractedText += doc.body.textContent + "\n\n";
             }
         }
       }
       return extractedText;
     } catch(e) { console.error(e); alert("EPUB解析失败: " + e.message); return ""; }
  };

  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    const name = file.name.split('.')[0];
    const extension = file.name.split('.').pop().toLowerCase();
    setFileName(name);
    try {
      if (extension === 'docx') {
        const arrayBuffer = await file.arrayBuffer();
        
        // 检查是否取消了注释 (为本地打包准备)
        if (typeof mammoth === 'undefined') {
          alert("错误：请在代码顶部取消 import mammoth 的注释！");
          return;
        }

        const result = await mammoth.extractRawText({ arrayBuffer });
        processLoadedText(result.value, name, file.size);
      } else if (extension === 'epub') {
        const text = await parseEpub(file);
        processLoadedText(text, name, file.size);
      } else {
        const reader = new FileReader();
        reader.onload = (e) => processLoadedText(e.target.result, name, file.size);
        reader.readAsText(file, 'UTF-8');
      }
    } catch (err) { alert("文件错误: " + err.message); }
  };

  const saveProgress = () => {
    if (!isLoaded) return;
    const storageKey = `loaf_progress_${fileName}_${fullText.length}`; 
    localStorage.setItem(storageKey, currentIndex.toString());
    setStatusMessage("进度已保存");
    setTimeout(() => setStatusMessage(""), 2000);
  };

  const jumpToPage = () => {
    const target = parseInt(jumpTarget, 10);
    if (isNaN(target) || target < 1) {
        setShowJumpModal(false);
        return;
    }
    let newIndex = (target - 1) * CHARS_PER_PAGE_ESTIMATE;
    if (newIndex >= fullText.length) newIndex = fullText.length - 1;
    if (newIndex < 0) newIndex = 0;

    setCurrentIndex(newIndex);
    setPageOffset(target - 1); 
    setPages([""]); 
    pageRefs.current = [];
    setShowJumpModal(false);
    setJumpTarget("");
    setStatusMessage(`已跳转至第 ${target} 页`);
    setTimeout(() => setStatusMessage(""), 2000);
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'S')) {
        e.preventDefault(); saveProgress(); return;
      }
      if (['Control', 'Alt', 'Shift', 'Meta', 'CapsLock', 'Tab', 'Escape'].includes(e.key)) return;

      if (e.key === 'Backspace') {
        setPages(prev => {
            const newPages = [...prev];
            const lastIdx = newPages.length - 1;
            if (newPages[lastIdx].length > 0) newPages[lastIdx] = newPages[lastIdx].slice(0, -1);
            else if (newPages.length > 1) newPages.pop();
            return newPages;
        });
        setCurrentIndex(prev => Math.max(0, prev - 1));
        return;
      }

      if (!isLoaded || currentIndex >= fullText.length) return;

      let chunk = "";
      let newIndex = currentIndex;
      if (e.key === 'Enter') {
        let nextNewLine = fullText.indexOf('\n', currentIndex);
        if (nextNewLine === -1) nextNewLine = fullText.length;
        else nextNewLine += 1;
        chunk = fullText.slice(currentIndex, nextNewLine);
        newIndex = nextNewLine;
      } else {
        chunk = fullText.slice(currentIndex, currentIndex + 1);
        newIndex += 1;
      }
      setPages(prev => {
          const newPages = [...prev];
          newPages[newPages.length - 1] += chunk;
          return newPages;
      });
      setCurrentIndex(newIndex);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isLoaded, currentIndex, fullText, fileName]);

  const triggerFileSelect = () => fileInputRef.current && fileInputRef.current.click();

  const estimatedTotalPages = Math.ceil(fullText.length / CHARS_PER_PAGE_ESTIMATE) || 1;
  const currentPageDisplay = pageOffset + pages.length;

  return (
    <div className="flex flex-col h-screen bg-gray-100 overflow-hidden font-sans select-none text-gray-800">
      <input type="file" accept=".txt, .docx, .epub" ref={fileInputRef} onChange={handleFileUpload} className="hidden" />

      <div className="bg-[#2b579a] text-white flex justify-between items-center px-4 h-8 text-[12px] shrink-0 z-50">
        <div className="flex items-center space-x-3">
          <div className="flex space-x-2 opacity-90">
            <Save size={14} className="cursor-pointer hover:bg-white/20 p-0.5 rounded" onClick={saveProgress} title="Save (Ctrl+S)" />
            <Undo size={14} className="cursor-pointer hover:bg-white/20 p-0.5 rounded" />
            <Redo size={14} className="cursor-pointer hover:bg-white/20 p-0.5 rounded" />
            <Printer size={14} className="cursor-pointer hover:bg-white/20 p-0.5 rounded" />
            <span className="opacity-50">|</span>
            <ChevronDown size={14} className="cursor-pointer hover:bg-white/20 p-0.5 rounded" />
          </div>
          <span className="mx-auto font-medium transform translate-x-4 tracking-wide">{fileName} - Word</span>
        </div>
        <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2 mr-4">
                <span className="hover:bg-white/20 px-2 py-0.5 rounded cursor-pointer">Sign in</span>
            </div>
            <div className="flex items-center space-x-4">
                <Minus size={16} className="cursor-pointer hover:bg-white/20 p-0.5" />
                <Square size={12} className="cursor-pointer hover:bg-white/20 p-0.5" />
                <X size={16} className="cursor-pointer hover:bg-red-500 p-0.5" />
            </div>
        </div>
      </div>

      <div className="bg-white pt-1 px-2 border-b border-gray-200 shrink-0 flex text-[13px] text-[#2b579a]">
        <button onClick={triggerFileSelect} className="px-4 py-1.5 text-white bg-[#2b579a] hover:bg-[#19478a] rounded-t-sm mr-1">File</button>
        {["Home", "Insert", "Design", "Layout", "References", "Mailings", "Review", "View", "Help"].map(item => (
            <button key={item} className={`px-4 py-1.5 hover:bg-gray-100 transition-colors ${item === 'Home' ? 'font-semibold text-[#2b579a] border border-b-0 border-gray-200 bg-[#f3f3f3]' : 'text-gray-600'}`}>{item}</button>
        ))}
        <button className="px-4 py-1.5 text-gray-600 hover:bg-gray-100 ml-auto flex items-center">Share</button>
      </div>

      <div className="bg-[#f3f3f3] h-28 flex px-2 py-1 space-x-1 overflow-x-hidden border-b border-gray-300 shadow-sm shrink-0 whitespace-nowrap">
        
        <div className="flex flex-col px-2 border-r border-gray-300 min-w-[70px]">
            <div className="flex-1 flex flex-col items-center justify-center cursor-pointer hover:bg-gray-200 rounded p-1 mb-1">
                <Clipboard size={24} className="text-gray-700" />
                <span className="text-[11px] mt-1">Paste</span>
            </div>
            <div className="flex flex-row justify-between w-full space-x-1 text-gray-600">
                <div className="flex flex-col space-y-1">
                    <div className="flex items-center space-x-1 hover:bg-gray-200 p-0.5 rounded cursor-pointer"><Scissors size={12} /><span className="text-[10px]">Cut</span></div>
                    <div className="flex items-center space-x-1 hover:bg-gray-200 p-0.5 rounded cursor-pointer"><Copy size={12} /><span className="text-[10px]">Copy</span></div>
                    <div className="flex items-center space-x-1 hover:bg-gray-200 p-0.5 rounded cursor-pointer"><PaintBucket size={12} /><span className="text-[10px]">Format</span></div>
                </div>
            </div>
            <div className="text-[11px] text-gray-500 text-center mt-auto">Clipboard</div>
        </div>

        <div className="flex flex-col px-2 border-r border-gray-300 min-w-[200px]">
            <div className="flex space-x-2 mb-1 mt-1">
                <div className="bg-white border border-gray-300 flex items-center justify-between px-2 w-36 h-6 text-xs hover:border-blue-400 cursor-pointer">Calibri (Body)<ChevronDown size={10}/></div>
                <div className="bg-white border border-gray-300 flex items-center justify-between px-2 w-12 h-6 text-xs hover:border-blue-400 cursor-pointer">11<ChevronDown size={10}/></div>
                <div className="flex space-x-0.5">
                    <button className="w-6 h-6 flex items-center justify-center hover:bg-gray-200 rounded border border-transparent hover:border-gray-300 text-blue-600 text-xs font-bold">A<span className="text-[8px] align-top">▲</span></button>
                    <button className="w-6 h-6 flex items-center justify-center hover:bg-gray-200 rounded border border-transparent hover:border-gray-300 text-xs">A<span className="text-[8px] align-top">▼</span></button>
                    <button className="w-6 h-6 flex items-center justify-center hover:bg-gray-200 rounded border border-transparent hover:border-gray-300 text-xs font-bold font-serif">Aa</button>
                </div>
            </div>
            <div className="flex space-x-1 mt-1">
                <div className="flex space-x-0.5 border-r border-gray-300 pr-2 mr-1">
                    <button className="p-1 hover:bg-gray-200 rounded"><Bold size={14}/></button>
                    <button className="p-1 hover:bg-gray-200 rounded"><Italic size={14}/></button>
                    <button className="p-1 hover:bg-gray-200 rounded"><Underline size={14}/></button>
                    <button className="p-1 hover:bg-gray-200 rounded"><Strikethrough size={14}/></button>
                    <button className="p-1 hover:bg-gray-200 rounded text-xs font-bold">x<span className="text-[8px] align-bottom">2</span></button>
                    <button className="p-1 hover:bg-gray-200 rounded text-xs font-bold">x<span className="text-[8px] align-top">2</span></button>
                </div>
                <button className="p-1 hover:bg-gray-200 rounded"><Type size={14} className="text-blue-500 shadow-sm"/></button>
                <button className="p-1 hover:bg-gray-200 rounded"><Highlighter size={14} className="text-yellow-500"/></button>
                <button className="p-1 hover:bg-gray-200 rounded text-red-600 font-bold border-b-[3px] border-red-600 h-6 flex items-center">A</button>
            </div>
            <div className="text-[11px] text-gray-500 text-center mt-auto">Font</div>
        </div>

        <div className="flex flex-col px-2 border-r border-gray-300 min-w-[200px]">
            <div className="flex space-x-3 mb-1 mt-1">
                <div className="flex space-x-0.5">
                    <button className="p-1 hover:bg-gray-200 rounded"><List size={14}/></button>
                    <button className="p-1 hover:bg-gray-200 rounded"><ListOrdered size={14}/></button>
                    {/* 修复后的缩进图标 */}
                    <button className="p-1 hover:bg-gray-200 rounded"><CornerUpLeft size={14}/></button>
                    <button className="p-1 hover:bg-gray-200 rounded"><CornerUpRight size={14}/></button>
                </div>
                <div className="flex space-x-0.5 border-l border-gray-300 pl-2">
                    <button className="p-1 hover:bg-gray-200 rounded"><div className="font-bold text-xs">¶</div></button>
                </div>
            </div>
            <div className="flex space-x-3 mt-1">
                <div className="flex space-x-0.5">
                    <button className="p-1 bg-gray-300 rounded border border-gray-400"><AlignLeft size={14}/></button>
                    <button className="p-1 hover:bg-gray-200 rounded"><AlignCenter size={14}/></button>
                    <button className="p-1 hover:bg-gray-200 rounded"><AlignRight size={14}/></button>
                    <button className="p-1 hover:bg-gray-200 rounded"><AlignJustify size={14}/></button>
                </div>
                <div className="flex space-x-0.5">
                     <button className="p-1 hover:bg-gray-200 rounded"><div className="h-4 w-4 bg-gray-100 border border-gray-400 flex flex-col justify-evenly items-center"><div className="h-[1px] w-3 bg-black"></div><div className="h-[1px] w-3 bg-black"></div></div></button>
                     <button className="p-1 hover:bg-gray-200 rounded"><PaintBucket size={14}/></button>
                     <button className="p-1 hover:bg-gray-200 rounded"><div className="h-3 w-3 border border-black"></div></button>
                </div>
            </div>
            <div className="text-[11px] text-gray-500 text-center mt-auto">Paragraph</div>
        </div>

        <div className="flex flex-col px-2 border-r border-gray-300 flex-1 min-w-[200px] overflow-hidden">
             <div className="flex h-[52px] items-center space-x-1 mt-1 overflow-hidden">
                <div className="flex flex-col justify-center items-center border border-gray-300 bg-white h-full min-w-[70px] cursor-pointer hover:bg-gray-50 px-1">
                    <span className="text-xl leading-none mb-1">AaBbCc</span>
                    <span className="text-[10px]">Normal</span>
                </div>
                <div className="flex flex-col justify-center items-center h-full min-w-[70px] cursor-pointer hover:bg-gray-200 px-1">
                    <span className="text-xl leading-none mb-1">AaBbCc</span>
                    <span className="text-[10px]">No Spac...</span>
                </div>
                <div className="flex flex-col justify-center items-center h-full min-w-[70px] cursor-pointer hover:bg-gray-200 px-1 text-blue-600">
                    <span className="text-xl leading-none mb-1">AaBbCc</span>
                    <span className="text-[10px]">Heading 1</span>
                </div>
                <div className="flex flex-col justify-center items-center h-full min-w-[70px] cursor-pointer hover:bg-gray-200 px-1 text-gray-500">
                    <span className="text-xl leading-none mb-1">AaBbCc</span>
                    <span className="text-[10px]">Title</span>
                </div>
             </div>
             <div className="text-[11px] text-gray-500 text-center mt-auto">Styles</div>
        </div>

        <div className="flex flex-col px-2 min-w-[80px]">
             <div className="flex flex-col space-y-1 mt-1 text-gray-700">
                 <div className="flex items-center space-x-2 cursor-pointer hover:bg-gray-200 px-1 rounded"><Search size={14} /><span className="text-[11px]">Find</span></div>
                 <div className="flex items-center space-x-2 cursor-pointer hover:bg-gray-200 px-1 rounded"><span className="text-[11px] font-bold ml-0.5">ab</span><span className="text-[11px]">Replace</span></div>
                 <div className="flex items-center space-x-2 cursor-pointer hover:bg-gray-200 px-1 rounded"><MousePointer2 size={14} /><span className="text-[11px]">Select</span></div>
             </div>
             <div className="text-[11px] text-gray-500 text-center mt-auto">Editing</div>
        </div>

      </div>

      <div className="flex-1 overflow-y-auto bg-[#e3e3e3] p-8 flex flex-col items-center cursor-text" onClick={() => document.body.focus()}>
        {pages.map((pageContent, index) => (
            <div 
                key={index}
                ref={el => pageRefs.current[index] = el}
                className="bg-white shadow-lg w-[816px] min-h-[1056px] px-24 py-24 mb-8 text-black relative shrink-0 transition-all duration-200"
            >
                <div className="whitespace-pre-wrap font-[Calibri] text-[15px] leading-relaxed text-gray-900 break-words" style={{minHeight: '800px'}}>
                    {pageContent}
                    {index === pages.length - 1 && (
                        <span className="animate-pulse border-r-2 border-black ml-0.5 h-4 inline-block align-middle">&nbsp;</span>
                    )}
                </div>
                <div className="absolute bottom-10 left-0 right-0 text-center text-xs text-gray-400">
                    {pageOffset + index + 1}
                </div>
                {!isLoaded && index === 0 && (
                    <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-gray-400 text-center select-none">
                        <p className="mb-2 text-lg font-semibold text-gray-500">点击左上角 "File" 加载文件</p>
                        <p className="text-sm">按键打字，Enter快进，右下角可跳转页码</p>
                    </div>
                )}
            </div>
        ))}
        <div ref={bottomRef}></div>
      </div>

      <div className="bg-[#f3f3f3] border-t border-gray-300 h-6 flex items-center justify-between px-2 text-[11px] text-gray-600 select-none shrink-0 relative">
        <div className="flex space-x-4 h-full items-center">
          <button 
             onClick={() => setShowJumpModal(true)}
             className="hover:bg-gray-300 px-1 rounded h-5 flex items-center transition-colors cursor-pointer"
             title="Click to jump to page"
          >
             Page {currentPageDisplay} of {Math.max(estimatedTotalPages, currentPageDisplay)}
          </button>
          
          <span className="hover:bg-gray-300 px-1 rounded h-5 flex items-center cursor-pointer">{currentIndex} words</span>
          <span className="hover:bg-gray-300 px-1 rounded h-5 flex items-center cursor-pointer"><FileText size={10} className="mr-1"/> English (U.S.)</span>
          
          <button onClick={saveProgress} className="hover:bg-gray-300 px-1 rounded h-5 flex items-center font-medium text-blue-700 cursor-pointer">
              <Save size={10} className="mr-1"/> Save Progress
          </button>
        </div>

        {statusMessage && <div className="absolute left-1/2 transform -translate-x-1/2 text-black font-semibold bg-white/80 px-2 rounded border border-gray-300 shadow-sm">{statusMessage}</div>}

        <div className="flex items-center space-x-4 h-full">
           <span className="text-[10px] text-gray-400 mr-2">Copyright, Yang Su, École Normale Supérieure - PSL</span>
           <span className="hover:bg-gray-300 px-1 rounded h-5 flex items-center cursor-pointer">Focus</span>
           <div className="flex items-center space-x-2">
             <span className="cursor-pointer">-</span>
             <div className="w-24 h-1 bg-gray-300 rounded-full relative cursor-pointer">
                <div className="absolute right-1/2 w-2 h-2 bg-gray-500 rounded-full top-1/2 transform -translate-y-1/2 hover:bg-gray-700 hover:w-3 hover:h-3 transition-all"></div>
             </div>
             <span className="cursor-pointer">+</span>
           </div>
           <span className="hover:bg-gray-300 px-1 rounded h-5 flex items-center cursor-pointer">100%</span>
        </div>
      </div>

      {showJumpModal && (
        <div className="fixed inset-0 bg-black/10 flex items-center justify-center z-50">
            <div className="bg-white p-4 shadow-xl border border-gray-300 rounded w-64">
                <h3 className="text-sm font-bold mb-3 text-[#2b579a] flex justify-between items-center">
                    Go To Page
                    <X size={14} className="cursor-pointer text-gray-500" onClick={() => setShowJumpModal(false)}/>
                </h3>
                <div className="text-xs text-gray-600 mb-2">Enter page number:</div>
                <input 
                    type="number" 
                    className="w-full border border-gray-300 p-1 text-sm mb-3 outline-none focus:border-blue-500"
                    value={jumpTarget}
                    onChange={(e) => setJumpTarget(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && jumpToPage()}
                    autoFocus
                />
                <div className="flex justify-end space-x-2">
                    <button onClick={() => setShowJumpModal(false)} className="px-3 py-1 text-xs border border-gray-300 rounded hover:bg-gray-100">Cancel</button>
                    <button onClick={jumpToPage} className="px-3 py-1 text-xs bg-[#2b579a] text-white rounded hover:bg-[#1a3a6a]">Go</button>
                </div>
            </div>
        </div>
      )}
    </div>
  );
}