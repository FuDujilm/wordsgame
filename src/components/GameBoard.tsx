'use client';

import { useState, useEffect } from 'react';
import { Bubble } from './Bubble';
import { useStudent } from '@/providers/StudentProvider';

interface Word {
  id: number;
  english: string;
  chinese: string;
}

interface GameCard {
  id: string;
  wordId: number;
  text: string;
  type: 'en' | 'cn';
  color: string;
  isMatched: boolean;
}

export function GameBoard({ level }: { level: string }) {
  const { student } = useStudent();
  const [cards, setCards] = useState<GameCard[]>([]);
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [startTime, setStartTime] = useState<number>(0);
  const [endTime, setEndTime] = useState<number | null>(null);
  const [showWin, setShowWin] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Manual input state for non-logged-in users
  const [manualName, setManualName] = useState('');
  const [manualStudentId, setManualStudentId] = useState('');

  const fetchGame = async () => {
    setLoading(true);
    setEndTime(null);
    setShowWin(false);
    setSelectedCardId(null);
    setSubmitted(false);
    setErrorMsg('');
    setManualName('');
    setManualStudentId('');
    
    try {
      const res = await fetch(`/api/words?level=${level}`);
      const data = await res.json();
      
      if (data.words && data.words.length > 0) {
        const newCards: GameCard[] = [];
        data.words.forEach((w: Word) => {
           newCards.push({
             id: `${w.id}-en`,
             wordId: w.id,
             text: w.english,
             type: 'en',
             color: getRandomColor(),
             isMatched: false
           });
           newCards.push({
             id: `${w.id}-cn`,
             wordId: w.id,
             text: w.chinese,
             type: 'cn',
             color: getRandomColor(),
             isMatched: false
           });
        });
        
        // Shuffle
        setCards(newCards.sort(() => 0.5 - Math.random()));
        setStartTime(Date.now());
      } else {
        // Handle no words
        setCards([]);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGame();
  }, [level]);

  const getRandomColor = () => {
    // Generate colors with better contrast for white text
    // Lower lightness to ~45-50% to make white text pop
    const hue = Math.floor(Math.random() * 360);
    return `hsl(${hue}, 85%, 45%)`;
  };

  const handleCardClick = (card: GameCard) => {
    if (card.isMatched || selectedCardId === card.id) return;

    // TTS
    try {
      const u = new SpeechSynthesisUtterance(card.text);
      if (card.type === 'en') u.lang = 'en-US';
      else u.lang = 'zh-CN';
      window.speechSynthesis.speak(u);
    } catch (e) {
      console.error("TTS error", e);
    }

    if (!selectedCardId) {
      playSound('pop');
      setSelectedCardId(card.id);
    } else {
      const prev = cards.find(c => c.id === selectedCardId);
      if (!prev) return;

      if (prev.wordId === card.wordId) {
        // Match
        playSound('match');
        
        const newCards = cards.map(c => 
          (c.id === card.id || c.id === prev.id) ? { ...c, isMatched: true } : c
        );
        setCards(newCards);
        setSelectedCardId(null);
        
        // Check win
        const remaining = newCards.filter(c => !c.isMatched);
        if (remaining.length === 0) {
          handleWin();
        }
      } else {
        // No match
        playSound('error');
        setSelectedCardId(card.id); 
      }
    }
  };

  const handleWin = () => {
    const end = Date.now();
    setEndTime(end);
    
    // Save completion status to localStorage
    try {
      const saved = localStorage.getItem('word-game-completed-levels');
      const completedLevels = saved ? JSON.parse(saved) : [];
      if (!completedLevels.includes(level)) {
        completedLevels.push(level);
        localStorage.setItem('word-game-completed-levels', JSON.stringify(completedLevels));
      }
    } catch (e) {
      console.error('Failed to save progress', e);
    }

    setTimeout(() => setShowWin(true), 500);
    playSound('win');
  };

  const submitRecord = async () => {
    // If logged in, use student info. If not, use manual input.
    const finalName = student ? student.name : manualName.trim();
    const finalId = student ? student.studentId : manualStudentId.trim();

    if (!finalName || !finalId) return;
    
    setIsSubmitting(true);
    setErrorMsg('');

    try {
      const res = await fetch('/api/records', {
        method: 'POST',
        body: JSON.stringify({
          playerName: finalName,
          studentId: finalId,
          levelPlayed: level,
          timeTaken: Math.floor((endTime! - startTime) / 1000)
        })
      });

      const data = await res.json();

      if (res.ok) {
        setSubmitted(true);
        alert('打卡成功！');
      } else {
        // Show specific error message from server (e.g., "Name not found")
        setErrorMsg(data.error || '提交失败');
      }
    } catch (e) {
      setErrorMsg('网络错误，请重试');
    } finally {
      setIsSubmitting(false);
    }
  };

  const playSound = (type: 'pop' | 'match' | 'error' | 'win') => {
    try {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      const now = ctx.currentTime;

      if (type === 'pop') {
        // "Pop" sound: Sine wave, pitch drop, short decay
        osc.type = 'sine';
        osc.frequency.setValueAtTime(400, now);
        osc.frequency.exponentialRampToValueAtTime(100, now + 0.1);
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.1);
      } 
      else if (type === 'match') {
        // "Ding": High sine, slight decay
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, now); // A5
        osc.frequency.exponentialRampToValueAtTime(1760, now + 0.1); // A6
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.5);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.5);
      }
      else if (type === 'error') {
        // "Thud": Sawtooth, low pitch
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.linearRampToValueAtTime(100, now + 0.2);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.2);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.2);
      }
      else if (type === 'win') {
        // Win Melody
        const playNote = (f: number, t: number, d: number) => {
          const o = ctx.createOscillator();
          const g = ctx.createGain();
          o.type = 'sine';
          o.frequency.value = f;
          g.gain.setValueAtTime(0.2, t);
          g.gain.exponentialRampToValueAtTime(0.01, t + d);
          o.connect(g);
          g.connect(ctx.destination);
          o.start(t);
          o.stop(t + d);
        };
        playNote(523.25, now, 0.2); // C5
        playNote(659.25, now + 0.1, 0.2); // E5
        playNote(783.99, now + 0.2, 0.2); // G5
        playNote(1046.50, now + 0.3, 0.6); // C6
      }
      
    } catch (e) {
      // Ignore
    }
  };

  if (loading) return <div className="text-center p-10 text-xl text-yellow-800">加载单词中...</div>;

  if (cards.length === 0) return <div className="text-center p-10 text-xl text-red-500">本关卡暂无单词，请联系管理员添加。</div>;

  return (
    <div className="relative w-full h-[calc(100dvh-4rem)] sm:h-auto max-w-5xl mx-auto p-1 sm:p-4 flex flex-col justify-center">
      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2 sm:gap-4 select-none w-full h-full sm:h-auto content-center">
        {cards.map(card => (
          <div key={card.id} className="aspect-square flex justify-center items-center">
            <Bubble
              text={card.text}
              color={card.color}
              isSelected={selectedCardId === card.id}
              isMatched={card.isMatched}
              onClick={() => handleCardClick(card)}
            />
          </div>
        ))}
      </div>

      {showWin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-2xl text-center max-w-md w-full animate-bounce-in">
            <h2 className="text-3xl font-black text-yellow-500 mb-4 drop-shadow-sm">恭喜你挑战成功！</h2>
            <p className="text-xl mb-6 text-gray-700">
              耗时: <span className="font-bold text-yellow-600">{Math.floor((endTime! - startTime) / 1000)}</span> 秒
            </p>
            
            {!submitted ? (
              <div className="mb-6 space-y-3 bg-yellow-50 p-4 rounded-xl">
                {student ? (
                  <>
                    <div className="text-gray-700 font-bold mb-2">
                      确认提交成绩?
                    </div>
                    <div className="text-sm text-gray-500 mb-4">
                      姓名: {student.name} <br/>
                      学号: {student.studentId}
                    </div>
                  </>
                ) : (
                  <>
                    <label className="block text-left text-gray-700 font-bold">输入信息打卡:</label>
                    <input 
                      type="text" 
                      value={manualName}
                      onChange={e => {
                        setManualName(e.target.value);
                        setErrorMsg('');
                      }}
                      className="w-full p-3 border-2 border-yellow-200 rounded-lg focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 outline-none transition text-gray-900 placeholder-gray-500 bg-white"
                      placeholder="姓名"
                    />
                    <input 
                      type="text" 
                      value={manualStudentId}
                      onChange={e => {
                        setManualStudentId(e.target.value);
                        setErrorMsg('');
                      }}
                      className="w-full p-3 border-2 border-yellow-200 rounded-lg focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 outline-none transition text-gray-900 placeholder-gray-500 bg-white"
                      placeholder="学号"
                    />
                  </>
                )}
                
                {errorMsg && (
                  <div className="text-red-500 text-sm font-bold bg-red-50 p-2 rounded">
                    {errorMsg}
                  </div>
                )}

                <button 
                  onClick={submitRecord}
                  disabled={isSubmitting || (!student && (!manualName.trim() || !manualStudentId.trim()))}
                  className="w-full bg-green-500 text-white font-bold py-2 rounded-lg hover:bg-green-600 transition disabled:opacity-50 disabled:cursor-not-allowed flex justify-center items-center"
                >
                  {isSubmitting ? (
                    <span className="animate-spin mr-2 h-4 w-4 border-2 border-white border-t-transparent rounded-full"></span>
                  ) : null}
                  {isSubmitting ? '提交中...' : '提交成绩'}
                </button>
              </div>
            ) : (
              <div className="mb-6 p-4 bg-green-100 text-green-700 rounded-xl font-bold">
                已打卡！
              </div>
            )}

            <button 
              onClick={fetchGame}
              className="w-full bg-gradient-to-r from-yellow-400 to-orange-500 text-white font-black py-4 rounded-full text-xl shadow-lg hover:shadow-xl transition transform hover:-translate-y-1 active:scale-95"
            >
              继续挑战
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
