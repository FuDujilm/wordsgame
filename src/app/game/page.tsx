import { GameBoard } from '@/components/GameBoard';
import Link from 'next/link';

export default async function GamePage(props: { searchParams: Promise<{ level: string }> }) {
  const searchParams = await props.searchParams;
  const level = searchParams.level || 'default';

  return (
    <main className="min-h-screen bg-yellow-100 flex flex-col items-center">
      <header className="w-full p-4 flex justify-between items-center max-w-5xl">
        <Link href="/" className="bg-white px-4 py-2 rounded-full shadow font-bold text-yellow-600 hover:bg-gray-50 transition">
          ← 返回
        </Link>
        <h1 className="text-xl sm:text-3xl font-black text-yellow-600 drop-shadow-sm">
          单词消消乐
        </h1>
        <div className="w-20" />
      </header>

      <div className="flex-1 w-full flex items-center justify-center pb-10">
        <GameBoard level={level} />
      </div>
    </main>
  );
}
