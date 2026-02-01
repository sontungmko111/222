
import React, { useState, useRef, useEffect } from 'react';
import { editOutfit } from './services/geminiService';
import { ImageState, HistoryItem } from './types';

const App: React.FC = () => {
  const [imageState, setImageState] = useState<ImageState>({
    original: null,
    reference: null,
    modified: null,
    loading: false,
    error: null,
  });
  const [prompt, setPrompt] = useState('');
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [hasKey, setHasKey] = useState(false);
  
  const originalInputRef = useRef<HTMLInputElement>(null);
  const referenceInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    checkKeyStatus();
  }, []);

  const checkKeyStatus = async () => {
    // @ts-ignore
    const selected = await window.aistudio.hasSelectedApiKey();
    setHasKey(selected);
  };

  const handleOpenKeyDialog = async () => {
    // @ts-ignore
    await window.aistudio.openSelectKey();
    setHasKey(true);
  };

  const handleFileUpload = (type: 'original' | 'reference') => (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setImageState(prev => ({
          ...prev,
          [type]: event.target?.result as string,
          modified: null,
          error: null
        }));
      };
      reader.readAsDataURL(file);
      e.target.value = '';
    }
  };

  const generateOutfit = async () => {
    if (!hasKey) {
      handleOpenKeyDialog();
      return;
    }
    if (!imageState.original) {
      setImageState(prev => ({ ...prev, error: "Vui lòng tải lên ảnh người mẫu." }));
      return;
    }

    setImageState(prev => ({ ...prev, loading: true, error: null }));
    
    try {
      const modifiedImage = await editOutfit(imageState.original, imageState.reference, prompt);
      setImageState(prev => ({
        ...prev,
        modified: modifiedImage,
        loading: false,
      }));

      const newItem: HistoryItem = {
        id: Date.now().toString(),
        original: imageState.original,
        reference: imageState.reference,
        modified: modifiedImage,
        prompt: prompt || "Chuyển đổi trang phục chuyên sâu",
        timestamp: Date.now()
      };
      setHistory(prev => [newItem, ...prev.slice(0, 9)]);
    } catch (err: any) {
      setImageState(prev => ({
        ...prev,
        loading: false,
        error: err.message
      }));
    }
  };

  const downloadImage = () => {
    const linkSource = imageState.modified;
    if (!linkSource) return;
    const downloadLink = document.createElement("a");
    downloadLink.href = linkSource;
    downloadLink.download = `fashion-pro-ai-${Date.now()}.png`;
    downloadLink.click();
  };

  const clearApp = () => {
    setImageState({
      original: null,
      reference: null,
      modified: null,
      loading: false,
      error: null
    });
    setPrompt('');
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-12 font-sans">
      <input type="file" ref={originalInputRef} onChange={handleFileUpload('original')} className="hidden" accept="image/*" />
      <input type="file" ref={referenceInputRef} onChange={handleFileUpload('reference')} className="hidden" accept="image/*" />

      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-200">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
              </svg>
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">Fashion<span className="text-indigo-600">AI</span> <span className="text-xs bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full ml-1 font-bold">PRO</span></h1>
            </div>
          </div>
          
          <div className="flex items-center space-x-4">
            <button 
              onClick={handleOpenKeyDialog}
              className={`text-xs font-bold px-4 py-2 rounded-full border transition-all flex items-center space-x-2 ${hasKey ? 'bg-green-50 text-green-700 border-green-200' : 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'}`}
            >
              <div className={`w-2 h-2 rounded-full ${hasKey ? 'bg-green-500' : 'bg-amber-500 animate-pulse'}`}></div>
              <span>{hasKey ? 'AI Đã Sẵn Sàng' : 'Cấu hình AI (Yêu cầu)'}</span>
            </button>
            <button onClick={clearApp} className="text-sm font-semibold text-slate-400 hover:text-red-500 transition-colors">Reset</button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 mt-8">
        {!hasKey && (
          <div className="bg-indigo-600 rounded-2xl p-6 mb-8 text-white shadow-xl flex flex-col md:flex-row items-center justify-between">
            <div className="mb-4 md:mb-0">
              <h2 className="text-lg font-bold">Kích hoạt Gemini 3 Pro để thay đồ chuẩn xác hơn!</h2>
              <p className="text-indigo-100 text-sm opacity-90">Phiên bản Pro giúp AI hiểu rõ trang phục mẫu và không bị lỗi ảnh ghép.</p>
            </div>
            <button 
              onClick={handleOpenKeyDialog}
              className="bg-white text-indigo-600 px-6 py-2.5 rounded-xl font-bold hover:bg-indigo-50 transition-all shadow-lg"
            >
              Cấu hình ngay
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Main Workspace */}
          <div className="lg:col-span-9 space-y-6">
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Box 1: Original */}
              <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-200 transition-all hover:shadow-md">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xs font-black text-slate-500 uppercase tracking-widest">Bước 1: Ảnh Người Mẫu</h3>
                  {imageState.original && <span className="text-[10px] bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-bold">Đã chọn</span>}
                </div>
                <div 
                  onClick={() => originalInputRef.current?.click()}
                  className={`aspect-[3/4] rounded-2xl border-2 border-dashed flex flex-col items-center justify-center cursor-pointer transition-all overflow-hidden relative group ${imageState.original ? 'border-indigo-200 bg-slate-50' : 'border-slate-300 hover:border-indigo-400 bg-slate-50/50'}`}
                >
                  {imageState.original ? (
                    <img src={imageState.original} className="w-full h-full object-contain" alt="Original" />
                  ) : (
                    <div className="text-center p-6">
                      <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center mx-auto shadow-sm mb-4">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                      </div>
                      <p className="text-slate-900 font-bold text-sm">Tải ảnh người cần thay đồ</p>
                      <p className="text-slate-400 text-xs mt-2 italic">Ảnh rõ mặt và dáng người</p>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                    <span className="text-white text-xs font-bold bg-black/20 px-3 py-1 rounded-full backdrop-blur-md">Đổi hình ảnh</span>
                  </div>
                </div>
              </div>

              {/* Box 2: Reference */}
              <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-200 transition-all hover:shadow-md">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xs font-black text-slate-500 uppercase tracking-widest">Bước 2: Ảnh Quần Áo Mẫu</h3>
                  {imageState.reference && <span className="text-[10px] bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full font-bold">Đã chọn</span>}
                </div>
                <div 
                  onClick={() => referenceInputRef.current?.click()}
                  className={`aspect-[3/4] rounded-2xl border-2 border-dashed flex flex-col items-center justify-center cursor-pointer transition-all overflow-hidden relative group ${imageState.reference ? 'border-indigo-200 bg-slate-50' : 'border-slate-300 hover:border-indigo-400 bg-slate-50/50'}`}
                >
                  {imageState.reference ? (
                    <img src={imageState.reference} className="w-full h-full object-contain" alt="Reference" />
                  ) : (
                    <div className="text-center p-6">
                      <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center mx-auto shadow-sm mb-4">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" /></svg>
                      </div>
                      <p className="text-slate-900 font-bold text-sm">Tải bộ trang phục muốn mặc</p>
                      <p className="text-slate-400 text-xs mt-2 italic">AI sẽ lấy quần áo từ ảnh này</p>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                    <span className="text-white text-xs font-bold bg-black/20 px-3 py-1 rounded-full backdrop-blur-md">Đổi trang phục mẫu</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Prompt Area */}
            <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
              <label className="block text-sm font-black text-slate-700 mb-3 uppercase tracking-wider">Ghi chú cho AI (Tùy chọn)</label>
              <div className="flex flex-col md:flex-row gap-4">
                <input 
                  type="text"
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Ví dụ: Đổi màu áo thành xanh lá, làm quần dài hơn..."
                  className="flex-1 px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-medium text-slate-700"
                />
                <button
                  onClick={generateOutfit}
                  disabled={!imageState.original || imageState.loading}
                  className={`md:w-64 py-4 rounded-2xl font-black text-white shadow-xl transition-all flex items-center justify-center space-x-3 uppercase tracking-tighter ${(!imageState.original || imageState.loading) ? 'bg-slate-300 cursor-not-allowed' : 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:scale-[1.02] active:scale-95 shadow-indigo-200'}`}
                >
                  {imageState.loading ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                      <span>Đang may đồ...</span>
                    </>
                  ) : (
                    <>
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M11.3 1.047a1 1 0 01.897.95l1.413 9.927 3.944.3a1 1 0 01.896 1.2l-.242 1.45a1 1 0 01-1.196.82l-4.103-.312-.62 4.342a1 1 0 01-1.197.848l-1.45-.207a1 1 0 01-.847-1.197l.962-6.742-3.944-.3a1 1 0 01-.896-1.2l.242-1.45a1 1 0 011.196-.82l4.103.312.62-4.342a1 1 0 011.197-.848l1.45.207z" clipRule="evenodd" /></svg>
                      <span>Generate Kết Quả</span>
                    </>
                  )}
                </button>
              </div>
              {imageState.error && (
                <div className="mt-4 p-3 bg-red-50 border border-red-100 rounded-xl flex items-center space-x-2 text-red-600">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" /></svg>
                  <span className="text-xs font-bold uppercase">{imageState.error}</span>
                </div>
              )}
            </div>

            {/* Result Area */}
            {imageState.modified && (
              <div className="bg-slate-900 rounded-[2.5rem] p-8 shadow-2xl relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full -mr-32 -mt-32 blur-[100px]"></div>
                <div className="absolute bottom-0 left-0 w-64 h-64 bg-purple-500/10 rounded-full -ml-32 -mb-32 blur-[100px]"></div>
                
                <div className="relative z-10 flex flex-col items-center">
                  <div className="flex items-center space-x-3 mb-6 bg-white/5 px-4 py-2 rounded-full border border-white/10">
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                    <span className="text-white font-black text-xs uppercase tracking-widest">Sẵn sàng tải về</span>
                  </div>
                  
                  <div className="max-w-md w-full aspect-[3/4] bg-white/5 rounded-3xl overflow-hidden shadow-2xl ring-1 ring-white/20 transition-transform duration-500 hover:scale-[1.01]">
                    <img src={imageState.modified} className="w-full h-full object-contain" alt="Fashion AI Result" />
                  </div>
                  
                  <button 
                    onClick={downloadImage}
                    className="mt-8 flex items-center space-x-3 bg-white text-slate-900 px-10 py-4 rounded-2xl font-black uppercase tracking-tighter hover:bg-indigo-50 transition-all shadow-2xl group active:scale-95"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 group-hover:bounce" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                    <span>Lưu ảnh chất lượng cao</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Sidebar: History */}
          <div className="lg:col-span-3">
            <div className="sticky top-24">
              <h2 className="text-slate-900 font-black mb-6 flex items-center space-x-2 text-sm uppercase tracking-widest">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
                <span>Bộ sưu tập</span>
              </h2>
              
              <div className="space-y-4 max-h-[calc(100vh-200px)] overflow-y-auto pr-2 custom-scrollbar">
                {history.length === 0 ? (
                  <div className="bg-white border-2 border-dashed border-slate-200 rounded-3xl p-10 text-center flex flex-col items-center">
                    <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                    </div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Chưa có thiết kế</p>
                  </div>
                ) : (
                  history.map(item => (
                    <div 
                      key={item.id} 
                      onClick={() => setImageState(prev => ({ ...prev, original: item.original, reference: item.reference, modified: item.modified }))}
                      className="bg-white rounded-2xl p-2 border border-slate-200 hover:border-indigo-400 transition-all cursor-pointer shadow-sm group relative overflow-hidden"
                    >
                      <div className="aspect-[3/4] rounded-xl overflow-hidden bg-slate-100">
                        <img src={item.modified} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" alt="History Item" />
                      </div>
                      <div className="absolute inset-0 bg-indigo-600/0 group-hover:bg-indigo-600/10 transition-colors pointer-events-none"></div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="max-w-7xl mx-auto px-4 mt-20 text-center border-t border-slate-200 pt-10 pb-10">
        <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest">&copy; {new Date().getFullYear()} FashionAI Studio PRO. Powered by Gemini 3.</p>
        <p className="mt-4 font-black text-slate-900 tracking-tighter text-sm">Bản quyền phần mềm thuộc về Hoa Bất Tử</p>
        <div className="mt-6 flex justify-center space-x-6">
          <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noreferrer" className="text-xs font-bold text-indigo-500 hover:underline">Tài liệu thanh toán API</a>
        </div>
      </footer>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #e2e8f0; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #cbd5e1; }
        @keyframes bounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-3px); }
        }
        .group:hover .group-hover\\:bounce { animation: bounce 1s infinite; }
      `}</style>
    </div>
  );
};

export default App;
