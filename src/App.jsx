import React, { useState, useEffect, useRef } from 'react';
import { quizData } from './data';
import Logo from "./assets/img/logo.png";
import Swal from 'sweetalert2';

const App = () => {
  // --- ADMIN SOZLAMALARI ---
  const ADMIN_PASSWORD = "0412"; 

  // --- HOLATLAR (STATE) ---
  const [step, setStep] = useState(1); 
  const [isReEntry, setIsReEntry] = useState(false);
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('nt_user')) || { name: '', surname: '' });
  const [answers, setAnswers] = useState(() => JSON.parse(localStorage.getItem('nt_answers')) || {});
  const [shuffledQuestions, setShuffledQuestions] = useState(() => JSON.parse(localStorage.getItem('nt_questions')) || []);
  const [timeLeft, setTimeLeft] = useState(0);
  const [result, setResult] = useState(() => JSON.parse(localStorage.getItem('nt_result')) || { score: 0, percent: 0 });

  const canvasRef = useRef(null);
  const timerRef = useRef(null);

  // 1. TIZIMGA QAYTA KIRISHNI TEKSHIRISH
  useEffect(() => {
    const examDone = localStorage.getItem('nt_exam_done') === 'true';
    if (examDone) {
      setIsReEntry(true);
      setStep(3);
    } else {
      const savedStep = Number(localStorage.getItem('nt_step'));
      if (savedStep) setStep(savedStep);
    }
  }, []);

  // 2. LOCALSTORAGE'GA YOZIB BORISH
  useEffect(() => {
    if (step === 2 || (step === 3 && !isReEntry)) {
      localStorage.setItem('nt_step', step);
      localStorage.setItem('nt_user', JSON.stringify(user));
      localStorage.setItem('nt_answers', JSON.stringify(answers));
      localStorage.setItem('nt_questions', JSON.stringify(shuffledQuestions));
      localStorage.setItem('nt_result', JSON.stringify(result));
    }
  }, [step, user, answers, shuffledQuestions, result, isReEntry]);

  // 3. MATRIX FON (CANVAS)
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    let animationFrameId;
    const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
    resize();
    window.addEventListener('resize', resize);
    const chars = "01<>{}[]HTMLCSSJSREACT_N106";
    const fontSize = 16;
    const columns = canvas.width / fontSize;
    const drops = Array(Math.floor(columns)).fill(1);
    const draw = () => {
      ctx.fillStyle = "rgba(0, 0, 0, 0.1)"; ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "rgba(13, 177, 130, 0.2)"; ctx.font = fontSize + "px monospace";
      for (let i = 0; i < drops.length; i++) {
        const text = chars.charAt(Math.floor(Math.random() * chars.length));
        ctx.fillText(text, i * fontSize, drops[i] * fontSize);
        if (drops[i] * fontSize > canvas.height && Math.random() > 0.985) drops[i] = 0;
        drops[i]++;
      }
      animationFrameId = requestAnimationFrame(draw);
    };
    draw();
    return () => { cancelAnimationFrame(animationFrameId); window.removeEventListener('resize', resize); };
  }, []);

  // 4. TAYMER VA AVTOMATIK YAKUNLASH
  useEffect(() => {
    if (step === 2) {
      let endTime = localStorage.getItem('nt_end_time');
      if (!endTime) {
        endTime = Date.now() + (quizData.length * 30 * 1000);
        localStorage.setItem('nt_end_time', endTime);
      }
      const updateTimer = () => {
        const remaining = Math.max(0, Math.floor((endTime - Date.now()) / 1000));
        setTimeLeft(remaining);
        if (remaining <= 0) {
          clearInterval(timerRef.current);
          finishQuiz(true); 
        }
      };
      updateTimer();
      timerRef.current = setInterval(updateTimer, 1000);
    }
    return () => clearInterval(timerRef.current);
  }, [step]);

  // 5. TESTNI BOSHLASH
  const startQuiz = (e) => {
    e.preventDefault();
    if (shuffledQuestions.length === 0) {
      const shuffle = (arr) => [...arr].sort(() => Math.random() - 0.5);
      const randomized = shuffle(quizData.map(q => ({
        ...q,
        options: shuffle(q.options)
      })));
      setShuffledQuestions(randomized);
    }
    setStep(2);
  };

  // 6. TESTNI YAKUNLASH
  const finishQuiz = async (isTimeOut = false) => {
    clearInterval(timerRef.current);
    let score = 0;
    const currentQuestions = JSON.parse(localStorage.getItem('nt_questions')) || shuffledQuestions;
    const currentAnswers = JSON.parse(localStorage.getItem('nt_answers')) || answers;
    
    currentQuestions.forEach(q => {
      if (currentAnswers[q.id] === q.correctAnswer) score++;
    });

    const percent = Math.round((score / quizData.length) * 100);
    const finalResult = { score, percent };
    setResult(finalResult);
    localStorage.setItem('nt_result', JSON.stringify(finalResult));
    localStorage.setItem('nt_exam_done', 'true');
    setStep(3);

    if (isTimeOut) {
      Swal.fire({
        title: 'VAQT TUGADI!',
        text: 'Imtihon avtomatik yakunlandi.',
        icon: 'warning',
        background: '#0a0a0a', color: '#0db182', confirmButtonColor: '#0db182',
        customClass: { popup: 'border-2 border-emerald-500 rounded-none font-mono' }
      });
    }
  };

  // 7. IMTIHONNI QAYTA BOSHLASH (ADMIN RESET)
  const handleAdminReset = async () => {
    const { value: enteredPass } = await Swal.fire({
      title: 'ADMIN TASDIQLASH',
      input: 'password',
      inputLabel: 'Imtihonni qayta boshlash uchun parolni kiriting',
      background: '#0a0a0a', color: '#0db182', confirmButtonColor: '#0db182',
      showCancelButton: true, confirmButtonText: 'TASDIQLASH', cancelButtonText: 'BEKOR QILISH',
      customClass: { popup: 'border-2 border-emerald-500 rounded-none font-mono', input: 'bg-black text-emerald-500 border-emerald-500' }
    });

    if (enteredPass === ADMIN_PASSWORD) {
      const confirmResult = await Swal.fire({
        title: 'DIQQAT!',
        text: "Barcha joriy natijalar o'chiriladi va yangi urinish boshlanadi. Rozimisiz?",
        icon: 'warning',
        background: '#0a0a0a', color: '#fff', showCancelButton: true,
        confirmButtonColor: '#0db182', cancelButtonColor: '#d33', confirmButtonText: 'HA, BOSHLANSIN', cancelButtonText: 'YO\'Q'
      });

      if (confirmResult.isConfirmed) {
        localStorage.clear();
        window.location.reload();
      }
    } else if (enteredPass) {
      Swal.fire({ icon: 'error', title: 'XATO PAROL', text: 'Ruxsat berilmadi!', background: '#0a0a0a', color: '#ff4d4d', confirmButtonColor: '#ff4d4d' });
    }
  };

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div className="relative min-h-screen bg-[#050505] text-white font-mono overflow-x-hidden selection:bg-emerald-500 selection:text-black">
      <canvas ref={canvasRef} className="fixed inset-0 z-0 opacity-40" />
      <div className="fixed inset-0 bg-black/50 z-[1]" />

      <div className="relative z-10 min-h-screen flex flex-col items-center justify-center p-4 md:p-10">
        
        {/* LOGO */}
        <div className="mb-10 flex flex-col items-center">
          <img src={Logo} alt="NT Logo" className="h-24 md:h-36 brightness-0 invert opacity-90 drop-shadow-[0_0_20px_rgba(13,177,130,0.6)]" />
          <div className="h-1 w-48 bg-emerald-500 mt-4 shadow-[0_0_15px_rgb(13,177,130)]"></div>
          <p className="text-emerald-500 font-bold mt-2 tracking-[0.5em] text-[10px] md:text-xs uppercase italic">N106 Guruh Html Imtihoni</p>
        </div>

        {/* STEP 1: KIRISH */}
        {step === 1 && (
          <div className="w-full max-w-lg bg-zinc-900/95 border-t-8 border-emerald-500 p-10 shadow-2xl animate-fade-in">
            <h1 className="text-3xl font-black text-white mb-10 tracking-widest border-b border-zinc-800 pb-4 uppercase">Kirish</h1>
            <form onSubmit={startQuiz} className="space-y-8">
              <input required placeholder="ISMINGIZ" className="w-full bg-black border border-zinc-800 p-5 outline-none focus:border-emerald-500 text-white uppercase text-xl"
                value={user.name} onChange={e => setUser({...user, name: e.target.value})} />
              <input required placeholder="FAMILIYANGIZ" className="w-full bg-black border border-zinc-800 p-5 outline-none focus:border-emerald-500 text-white uppercase text-xl"
                value={user.surname} onChange={e => setUser({...user, surname: e.target.value})} />
              <button className="w-full bg-emerald-600 hover:bg-emerald-500 text-black font-black py-5 uppercase tracking-[0.4em] transition-all active:scale-95 shadow-lg">Boshlash</button>
            </form>
          </div>
        )}

        {/* STEP 2: TEST JARAYONI */}
        {step === 2 && (
          <div className="w-full max-w-5xl bg-zinc-950/95 border-x border-emerald-500/30 flex flex-col max-h-[85vh] shadow-2xl">
            <div className="p-6 border-b border-zinc-800 flex justify-between items-center bg-black sticky top-0 z-20">
              <div className="flex items-center space-x-4">
                <div className="w-4 h-4 bg-emerald-500 animate-pulse"></div>
                <p className="font-bold text-white uppercase text-xs md:text-sm">{user.name} {user.surname}</p>
              </div>
              <div className={`px-8 py-3 border-2 ${timeLeft < 20 ? 'border-red-600 text-red-500 animate-bounce' : 'border-emerald-500 text-emerald-500'} font-black text-2xl`}>
                {formatTime(timeLeft)}
              </div>
            </div>
            <div className="overflow-y-auto p-10 space-y-16 custom-scrollbar bg-black/40 text-left">
              {shuffledQuestions.map((q, idx) => (
                <div key={q.id} className="border-l-4 border-zinc-800 pl-8 group">
                  <h4 className="text-2xl font-bold text-white mb-8 tracking-tight leading-relaxed lowercase first-letter:uppercase">
                    <span className="text-emerald-500 mr-4 font-mono text-sm tracking-widest uppercase">[SAVOL {idx + 1}]</span> 
                    {q.question}
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {q.options.map((opt) => (
                      <button key={opt} onClick={() => setAnswers({...answers, [q.id]: opt})}
                        className={`p-5 border-2 text-left transition-all text-sm font-bold tracking-tight ${
                          answers[q.id] === opt ? 'border-emerald-500 bg-emerald-500 text-black shadow-lg' : 'border-zinc-800 bg-zinc-900/40 text-zinc-400 hover:border-emerald-500/50 hover:bg-zinc-800'
                        }`}>
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <div className="p-8 bg-black border-t border-zinc-800">
              <button onClick={() => finishQuiz(false)} className="w-full py-5 bg-emerald-500 hover:bg-emerald-400 text-black font-black uppercase tracking-[0.5em] transition-all">Imtihonni Yakunlash</button>
            </div>
          </div>
        )}

        {/* STEP 3: NATIJA */}
        {step === 3 && (
          <div className={`w-full max-w-4xl bg-zinc-900 border-b-8 p-12 shadow-2xl relative transition-all duration-700 ${result.percent === 100 ? 'border-emerald-400 shadow-[0_0_50px_rgba(16,185,129,0.3)]' : 'border-emerald-600'}`}>
            
            {isReEntry ? (
              <div className="text-center py-10">
                <h2 className="text-emerald-500 text-3xl font-black mb-6 uppercase tracking-tighter italic italic">Siz ushbu imtihonni avval topshirgansiz</h2>
                <div className="bg-black p-8 border-2 border-emerald-500 inline-block">
                    <p className="text-gray-400 uppercase text-xs font-bold mb-2 tracking-widest">Sizning natijangiz:</p>
                    <p className="text-5xl font-black text-white">{quizData.length} tadan {result.score} ta to'g'ri</p>
                    <p className="text-emerald-500 font-bold mt-2 text-xl tracking-widest">{result.percent}%</p>
                </div>
              </div>
            ) : (
              <>
                {result.percent === 100 && (
                  <div className="mb-12 text-center animate-bounce">
                    <h3 className="text-emerald-400 text-4xl font-black uppercase tracking-[0.2em] drop-shadow-[0_0_15px_rgb(52,211,153)]">
                      🌟 TABRIKLAYMIZ, {user.name.toUpperCase()}! 🌟
                    </h3>
                  </div>
                )}

                <h2 className="text-center text-emerald-500 font-black text-sm uppercase tracking-[0.4em] mb-10 italic">Natija Hisoboti</h2>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12 text-left">
                  <div className="bg-black p-8 border border-zinc-800 shadow-[6px_6px_0_0_rgb(13,177,130)] text-center">
                    <p className="text-[10px] text-zinc-500 uppercase font-bold mb-3 tracking-[0.2em]">Foiz</p>
                    <p className={`text-5xl font-black ${result.percent === 100 ? 'text-emerald-400' : 'text-white'}`}>{result.percent}%</p>
                  </div>
                  <div className="bg-black p-8 border border-zinc-800 shadow-[6px_6px_0_0_rgb(13,177,130)] md:col-span-2 flex flex-col justify-center px-10">
                    <p className="text-[10px] text-zinc-500 uppercase font-bold mb-3 italic tracking-widest">O'quvchi: {user.name} {user.surname}</p>
                    <div className="w-full bg-zinc-800 h-8 p-1">
                      <div className={`h-full transition-all duration-1000 ${result.percent === 100 ? 'bg-emerald-400 shadow-[0_0_20px_rgb(52,211,153)]' : 'bg-emerald-500'}`} style={{ width: `${result.percent}%` }}></div>
                    </div>
                    <div className="mt-4 flex justify-between text-[10px] font-bold text-zinc-500 uppercase italic">
                      <span>To'g'ri: {result.score}</span> / <span>Jami: {quizData.length}</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-6 max-h-[45vh] overflow-y-auto pr-6 custom-scrollbar border-t border-zinc-800 pt-8 text-left">
                  {shuffledQuestions.map((q) => {
                    const isCorrect = answers[q.id] === q.correctAnswer;
                    return (
                      <div key={q.id} className={`p-6 border-2 ${isCorrect ? 'border-emerald-500/20 bg-emerald-500/5' : 'border-red-500/20 bg-red-500/5'}`}>
                        <div className="flex justify-between items-start mb-4 uppercase tracking-tighter">
                          <p className="font-bold text-base text-gray-200 leading-snug lowercase first-letter:uppercase">{q.question}</p>
                          <span className={`text-[10px] px-3 py-1 font-black shrink-0 ${isCorrect ? 'bg-emerald-500 text-black' : 'bg-red-600 text-white'}`}>{isCorrect ? 'TO\'G\'RI' : 'XATO'}</span>
                        </div>
                        <div className="text-xs space-y-2 font-bold uppercase tracking-tight">
                          <p className={isCorrect ? 'text-emerald-500' : 'text-red-500'}>Sizning javobingiz: <span className="lowercase first-letter:uppercase">{answers[q.id] || "NULL"}</span></p>
                          {!isCorrect && <p className="text-emerald-500/70 italic underline">To'g'ri javob: <span className="lowercase first-letter:uppercase">{q.correctAnswer}</span></p>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {/* ADMIN RESET TUGMASI (O'ZGARTIRILGAN) */}
            <div className="mt-12 text-center pt-6 border-zinc-800 border-t">
               <button onClick={handleAdminReset} className="text-[10px] text-zinc-600 hover:text-emerald-500 transition-all uppercase tracking-[0.2em] font-black border border-zinc-800 px-6 py-2">
                 Imtihonni qayta boshlash (Admin)
               </button>
            </div>
          </div>
        )}
      </div>

      <style jsx>{`
        .custom-scrollbar::-webkit-scrollbar { width: 8px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: #000; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgb(13, 177, 130); border: 2px solid #000; }
        .animate-fade-in { animation: fadeIn 0.5s ease-in; }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
      `}</style>
    </div>
  );
};

export default App;