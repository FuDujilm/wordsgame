'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Check, ChevronLeft, ChevronRight } from 'lucide-react';
import clsx from 'clsx';

interface Level {
  level: string;
  _count: {
    id: number;
  };
}

const ITEMS_PER_PAGE = 24;

export function LevelSelector({ levels }: { levels: Level[] }) {
  const [completedLevels, setCompletedLevels] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('word-game-completed-levels');
      if (saved) {
        setCompletedLevels(JSON.parse(saved));
      }
    } catch (e) {
      console.error('Failed to load completed levels', e);
    }
  }, []);

  // Sort levels numerically if they are numbers, otherwise alphabetically
  const sortedLevels = [...levels].sort((a, b) => {
    const numA = parseInt(a.level);
    const numB = parseInt(b.level);
    if (!isNaN(numA) && !isNaN(numB)) {
      return numA - numB;
    }
    return a.level.localeCompare(b.level);
  });

  const totalPages = Math.ceil(sortedLevels.length / ITEMS_PER_PAGE);
  const currentLevels = sortedLevels.slice(
    (currentPage - 1) * ITEMS_PER_PAGE, 
    currentPage * ITEMS_PER_PAGE
  );

  const handlePrevPage = () => {
    if (currentPage > 1) setCurrentPage(p => p - 1);
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) setCurrentPage(p => p + 1);
  };

  return (
    <div className="w-full max-w-4xl px-4 flex flex-col items-center">
       <div className="mb-8 flex justify-center">
        <Link href="/game?level=all" className="group">
           <div className="bg-gradient-to-r from-yellow-400 to-orange-400 text-white px-10 py-4 rounded-full font-black text-2xl shadow-lg hover:shadow-xl hover:from-yellow-500 hover:to-orange-500 transition transform hover:-translate-y-1 active:scale-95 flex items-center gap-3">
             <span className="text-3xl">🎲</span>
             <span>随机挑战</span>
           </div>
        </Link>
       </div>

       <div className="w-full grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-8 gap-2 sm:gap-4 mb-8">
         {currentLevels.map((l) => {
           const isCompleted = completedLevels.includes(l.level);
           return (
             <Link key={l.level} href={`/game?level=${l.level}`} className={clsx("block", isCompleted ? "" : "group")}>
               <div className={clsx(
                 "aspect-square rounded-xl sm:rounded-2xl flex flex-col items-center justify-center transition-all duration-300 relative border-2",
                 isCompleted 
                   ? "bg-gray-100 border-gray-200 text-gray-400 shadow-none cursor-default" 
                   : "bg-white border-yellow-100 text-gray-800 shadow-sm sm:shadow-md group-hover:scale-105 group-hover:shadow-xl group-hover:border-yellow-300 group-hover:bg-yellow-50 cursor-pointer"
               )}>
                 {isCompleted && (
                   <div className="absolute -top-1.5 -right-1.5 sm:-top-2 sm:-right-2 bg-green-500 text-white rounded-full p-0.5 sm:p-1 shadow-md animate-in zoom-in duration-300">
                     <Check size={14} className="sm:w-4 sm:h-4" strokeWidth={4} />
                   </div>
                 )}
                 <span className={clsx(
                   "font-black text-lg sm:text-2xl mb-0.5 sm:mb-1", 
                   isCompleted ? "text-gray-400" : "text-yellow-600 group-hover:text-yellow-700"
                 )}>
                   {l.level}
                 </span>
                 <span className={clsx("text-[10px] sm:text-xs font-medium", isCompleted ? "text-gray-400" : "text-gray-400 group-hover:text-gray-600")}>
                   {l._count.id} 词
                 </span>
               </div>
             </Link>
           );
         })}
       </div>

       {/* Pagination Controls */}
       {totalPages > 1 && (
         <div className="flex items-center gap-4 bg-white/50 backdrop-blur-sm p-2 rounded-full shadow-sm border border-yellow-100">
           <button 
             onClick={handlePrevPage}
             disabled={currentPage === 1}
             className="p-2 rounded-full hover:bg-white hover:shadow text-yellow-600 disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:shadow-none transition"
           >
             <ChevronLeft size={24} />
           </button>
           
           <span className="font-bold text-yellow-700 text-sm sm:text-base px-2">
             第 {currentPage} / {totalPages} 页
           </span>
           
           <button 
             onClick={handleNextPage}
             disabled={currentPage === totalPages}
             className="p-2 rounded-full hover:bg-white hover:shadow text-yellow-600 disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:shadow-none transition"
           >
             <ChevronRight size={24} />
           </button>
         </div>
       )}
    </div>
  );
}
