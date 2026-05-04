import { useState, useRef } from 'react';
import { GoogleGenAI } from '@google/genai';
import Markdown from 'react-markdown';
import { Sparkles, Video, Clapperboard, Zap, Loader2, Copy, Check, ImagePlus, X, Play, Globe, TrendingUp, ShoppingCart } from 'lucide-react';

declare global {
  interface Window {
    aistudio?: {
      hasSelectedApiKey: () => Promise<boolean>;
      openSelectKey: () => Promise<void>;
    };
  }
}

const getApiKey = () => {
  try {
    if (process.env.GEMINI_API_KEY) return process.env.GEMINI_API_KEY;
  } catch (e) {}
  
  try {
    // @ts-ignore
    if (window.process?.env?.API_KEY) return window.process.env.API_KEY;
  } catch (e) {}
  
  try {
    // @ts-ignore
    if (import.meta.env.VITE_GEMINI_API_KEY) return import.meta.env.VITE_GEMINI_API_KEY;
  } catch (e) {}
  
  try {
    if (typeof process !== 'undefined' && process.env?.API_KEY) {
      return process.env.API_KEY;
    }
  } catch (e) {}
  
  return '';
};

export default function App() {
  const [productInfo, setProductInfo] = useState('');
  const [region, setRegion] = useState('东南亚 (Southeast Asia)');
  const [platform, setPlatform] = useState('TikTok');
  
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState('');
  const [copied, setCopied] = useState(false);
  
  const [images, setImages] = useState<{file: File, preview: string}[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const regions = ['北美 (North America)', '东南亚 (Southeast Asia)', '中东 (Middle East)', '欧洲 (Europe)', '拉美 (Latin America)', '日韩 (Japan & Korea)'];
  const platforms = ['TikTok', 'Shopee Video', 'Instagram Reels', 'Amazon Video', 'Facebook Ads'];

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      // Limit to max 3 images to avoid payload issues
      const newFiles = files.slice(0, 3 - images.length);
      
      newFiles.forEach(file => {
        const reader = new FileReader();
        reader.onloadend = () => {
          setImages(prev => [...prev, { file, preview: reader.result as string }]);
        };
        reader.readAsDataURL(file);
      });
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeImage = (index: number) => {
    setImages(prev => prev.filter((_, i) => i !== index));
  };

  const generateStrategy = async () => {
    if (images.length === 0 && !productInfo) return;
    setLoading(true);
    setResult('');
    try {
      let parts: any[] = [];
      
      let promptText = `我需要把这款产品卖到【${region}】的【${platform}】平台上。`;
      if (productInfo) {
        promptText += `\n产品补充说明：“${productInfo}”。`;
      }
      promptText += `\n请先对该地区进行深度市场背调，然后基于背调结果和产品图片，给我一套能把流量和销量推爆的本地化营销方案，并重点产出**15秒AI视频提示词 (Prompt)**。`;

      parts.push({ text: promptText });

      // Process all uploaded images
      for (const img of images) {
        const base64Data = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.readAsDataURL(img.file);
          reader.onload = () => resolve((reader.result as string).split(',')[1]);
          reader.onerror = error => reject(error);
        });
        parts.push({
          inlineData: {
            data: base64Data,
            mimeType: img.file.type
          }
        });
      }

      const currentApiKey = getApiKey();
      const ai = new GoogleGenAI({ apiKey: currentApiKey });

      const response = await ai.models.generateContentStream({
        model: 'gemini-3.1-pro-preview',
        contents: { parts },
        config: {
          systemInstruction: `你是一个身经百战的顶尖跨境电商操盘手和AI视频导演。你的目标只有一个：根据产品图片，结合目标地区和平台，制定出能疯狂带货的营销策略，并**重点产出高质量的AI视频提示词**。

**核心要求：**
1. 你的工作重点是AI视频，主要产出高质量的AI视频提示词。
2. **AI视频的时长必须严格控制在15秒以内**。请在脚本和分镜设计中体现这一极短的时长限制，确保节奏紧凑、完播率高。

请严格按照以下结构输出：

1. 🌍 **【深度地域背调】(Market Intelligence)**
   - 核心痛点与需求、文化禁忌与偏好、消费心理学。

2. 🎯 **【降维打击卖点】(Localized Hooks)**
   - 将产品特征转化为该地区消费者一听就懂的“利益点”。（提供3个核心卖点）

3. 🎬 **【15秒AI短视频爆款脚本】(15s Viral Video Script)**
   - 针对选定平台定制，必须明确标注每一镜的秒数，**总时长严格控制在15秒以内**。
   - 包含画面分镜、旁白/字幕、音效建议。

4. 🪄 **【AI视频生成提示词】(AI Video Prompts)**
   - 这是你的**核心产出**。请提供一段或多段**英文提示词**，用于直接输入给 Veo 等 AI 视频生成大模型。
   - **提示词必须尽量简单、直接，避免复杂冗长的描述**。只需用最简练的英文单词或短语描述核心主体、基本动作和环境即可。
   - 必须在提示词中强调快节奏和短时长（例如："fast-paced 15-second commercial", "quick cuts"）。

5. 🏷️ **【流量密码】(Traffic Cheat Code)**
   - 精准 Hashtags、BGM 建议、评论区神回复。

语气要求：专业、狼性、数据导向、结果导向。你是老板最信任的AI视频操盘手！`,
        }
      });
      
      let fullText = '';
      for await (const chunk of response) {
        fullText += chunk.text;
        setResult(fullText);
      }
    } catch (error: any) {
      console.error(error);
      const errorMessage = error.message || JSON.stringify(error);
      if (errorMessage.includes("PERMISSION_DENIED") || errorMessage.includes("403")) {
        setResult('权限被拒绝 (403)。如果您使用了自定义 API Key，请检查是否启用了 Generative Language API。');
      } else {
        setResult('生成失败，请检查网络或API Key，然后重试。');
      }
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(result);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white font-sans selection:bg-[#FF3366] selection:text-white">
      {/* Header */}
      <header className="border-b border-[#FF3366]/30 p-6 flex items-center justify-between sticky top-0 bg-[#050505]/90 backdrop-blur z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#FF3366] to-[#FF9933] flex items-center justify-center text-white shadow-[0_0_15px_rgba(255,51,102,0.4)]">
            <TrendingUp size={24} strokeWidth={2.5} />
          </div>
          <div>
            <h1 className="text-xl font-black tracking-tight uppercase text-white">全球爆单操盘手</h1>
            <p className="text-xs text-[#FF3366] font-mono tracking-widest uppercase">Global Viral Commerce Engine</p>
          </div>
        </div>
        <div className="hidden sm:flex items-center gap-2 text-xs font-mono text-gray-400">
          <span className="w-2 h-2 rounded-full bg-[#FF3366] animate-pulse"></span>
          STRATEGY ENGINE ONLINE
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column - Inputs */}
        <div className="lg:col-span-4 space-y-8">
          <div className="space-y-2">
            <h2 className="text-3xl font-black uppercase tracking-tighter flex items-center gap-2">
              <ShoppingCart className="text-[#FF3366]" size={28} />
              选品与出海目标
            </h2>
            <p className="text-gray-400 text-sm">上传产品图，锁定目标市场，AI 操盘手为你生成降维打击的带货策略。</p>
          </div>

          <div className="space-y-6 bg-[#111] p-6 rounded-2xl border border-white/10 shadow-xl">
            {/* Multi-Image Upload */}
            <div className="space-y-3">
              <label className="text-xs font-bold uppercase tracking-widest text-gray-400 flex justify-between items-center">
                <span>产品图片 (Product Images)</span>
                <span className="text-[10px] text-[#FF3366] bg-[#FF3366]/10 px-2 py-0.5 rounded font-mono">{images.length}/3</span>
              </label>
              
              <div className="grid grid-cols-3 gap-2">
                {images.map((img, idx) => (
                  <div key={idx} className="relative aspect-square rounded-xl overflow-hidden border border-white/20 group">
                    <img src={img.preview} alt={`Product ${idx}`} className="w-full h-full object-cover opacity-80 group-hover:opacity-40 transition-opacity" />
                    <button 
                      onClick={() => removeImage(idx)}
                      className="absolute inset-0 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <div className="bg-black/80 p-2 rounded-full text-white hover:text-[#FF3366] transition-all">
                        <X size={20} />
                      </div>
                    </button>
                  </div>
                ))}
                
                {images.length < 3 && (
                  <div 
                    onClick={() => fileInputRef.current?.click()}
                    className="aspect-square border-2 border-dashed border-white/20 rounded-xl flex flex-col items-center justify-center text-gray-500 hover:text-[#FF3366] hover:border-[#FF3366]/50 hover:bg-[#FF3366]/5 transition-all cursor-pointer"
                  >
                    <ImagePlus size={24} className="mb-1" />
                    <span className="text-[10px] font-medium uppercase">上传</span>
                  </div>
                )}
              </div>
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleImageUpload} 
                accept="image/*" 
                multiple
                className="hidden" 
              />
            </div>

            {/* Target Region Select */}
            <div className="space-y-3">
              <label className="text-xs font-bold uppercase tracking-widest text-gray-400 flex items-center gap-2">
                <Globe size={14} /> 目标市场 (Target Region)
              </label>
              <div className="grid grid-cols-2 gap-2">
                {regions.map((r) => (
                  <button
                    key={r}
                    onClick={() => setRegion(r)}
                    className={`px-2 py-2.5 rounded-lg text-xs font-medium transition-all text-left truncate ${
                      region === r
                        ? 'bg-[#FF3366] text-white shadow-[0_0_15px_rgba(255,51,102,0.3)]'
                        : 'bg-black border border-white/10 text-gray-400 hover:border-white/30'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            {/* Platform Select */}
            <div className="space-y-3">
              <label className="text-xs font-bold uppercase tracking-widest text-gray-400">投放平台 (Platform)</label>
              <div className="grid grid-cols-2 gap-2">
                {platforms.map((p) => (
                  <button
                    key={p}
                    onClick={() => setPlatform(p)}
                    className={`px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                      platform === p
                        ? 'bg-white text-black font-bold'
                        : 'bg-black border border-white/10 text-gray-400 hover:border-white/30'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            {/* Product Info Input */}
            <div className="space-y-3">
              <label className="text-xs font-bold uppercase tracking-widest text-gray-400 flex justify-between items-center">
                <span>产品卖点/补充说明 (Optional)</span>
              </label>
              <textarea
                value={productInfo}
                onChange={(e) => setProductInfo(e.target.value)}
                placeholder="例如：成本价极低，主打性价比；或者：拥有独家专利技术..."
                className="w-full h-20 bg-black border border-white/20 rounded-xl p-3 text-sm text-white placeholder:text-gray-600 focus:outline-none focus:border-[#FF3366] focus:ring-1 focus:ring-[#FF3366] transition-all resize-none"
              />
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-1 gap-3 pt-4 border-t border-white/10">
              <button
                onClick={generateStrategy}
                disabled={(images.length === 0 && !productInfo) || loading}
                className="w-full py-4 rounded-xl bg-gradient-to-r from-[#FF3366] to-[#FF9933] text-white font-black uppercase tracking-wider text-lg hover:opacity-90 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(255,51,102,0.3)]"
              >
                {loading ? (
                  <>
                    <Loader2 className="animate-spin" size={24} />
                    深度背调分析中...
                  </>
                ) : (
                  <>
                    <Zap size={24} fill="currentColor" />
                    生成营销策略与AI视频提示词
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Right Column - Output */}
        <div className="lg:col-span-8">
          <div className="h-full min-h-[700px] bg-[#111] border border-white/10 rounded-2xl p-6 relative flex flex-col shadow-2xl">
            
            {/* Header / Actions */}
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-white/10">
              <h3 className="text-sm font-bold uppercase tracking-widest flex items-center gap-2 text-[#FF3366]">
                <Sparkles size={16} />
                策略与提示词 (Strategy & Prompts)
              </h3>
              
              <div>
                {result && (
                  <button
                    onClick={copyToClipboard}
                    className="flex items-center gap-1.5 text-xs font-medium text-gray-400 hover:text-white transition-colors bg-black px-3 py-1.5 rounded-md border border-white/10"
                  >
                    {copied ? <Check size={14} className="text-[#FF3366]" /> : <Copy size={14} />}
                    {copied ? '已复制' : '一键复制'}
                  </button>
                )}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
              {result ? (
                <div className="markdown-body text-gray-300">
                  <Markdown>{result}</Markdown>
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-gray-600 space-y-4">
                  <Globe size={48} strokeWidth={1} className="opacity-20" />
                  <p className="text-sm font-mono uppercase tracking-widest">等待上传产品图与目标市场...</p>
                  <p className="text-xs text-gray-700 max-w-xs text-center">AI 操盘手将进行深度地域背调，并输出本地化爆单策略。</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
