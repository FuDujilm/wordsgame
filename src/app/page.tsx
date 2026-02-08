import { prisma } from '@/lib/prisma';
import { LevelSelector } from '@/components/LevelSelector';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

export default async function Home() {
  let levels: any[] = [];
  try {
    // @ts-expect-error Prisma types might be conflicting during build
    levels = await prisma.word.groupBy({
      by: ['level'],
      _count: {
        id: true
      }
    });
  } catch (e) {
    console.error("DB Error", e);
  }

  return (
    <main className="min-h-screen bg-yellow-100 flex flex-col items-center py-10 px-4">
      <h1 className="text-4xl sm:text-6xl font-black text-yellow-600 mb-8 drop-shadow-md tracking-wider text-center">
        单词消消乐
      </h1>

      <LevelSelector levels={levels} />
      
      <div className="mt-12">
        <Link href="/admin/login" className="text-gray-400 hover:text-gray-600 text-sm underline">
          管理员登录
        </Link>
      </div>
    </main>
  );
}
