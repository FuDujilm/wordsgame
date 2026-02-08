import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const level = searchParams.get('level');
  
  const where = level && level !== 'all' ? { level } : {};
  
  try {
    // Get all IDs
    const allIds = await prisma.word.findMany({
      where,
      select: { id: true }
    });

    if (allIds.length === 0) {
      return NextResponse.json({ words: [] });
    }

    // Shuffle IDs
    const shuffled = allIds.sort(() => 0.5 - Math.random());
    const selectedIds = shuffled.slice(0, 9).map(item => item.id);

    const words = await prisma.word.findMany({
      where: { id: { in: selectedIds } }
    });

    return NextResponse.json({ words });
  } catch (error) {
    console.error('Error fetching words:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
