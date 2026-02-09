import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { cookies } from 'next/headers';

export const dynamic = 'force-dynamic';

// POST: Add words (bulk or single)
export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const isAdmin = cookieStore.get('admin_session')?.value === 'true';
    
    if (!isAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();

    if (body.english && body.chinese) {
      // Single create
      const word = await prisma.word.create({
        data: {
          english: body.english,
          chinese: body.chinese,
          level: body.level || '1' // Default to 1 if not specified
        }
      });
      return NextResponse.json(word);
    }
    else if (Array.isArray(body.words)) {
      // Bulk create with auto-leveling
      // Requirements:
      // 1. "Default 10 per word group"
      // 2. "System automatically splits words"
      // 3. "Allow words to repeat"
      // 4. Input CSV has no level info (level difficulty: none)
      
      const newWords = body.words;
      
      // Determine starting level
      // We should check the current highest level in the DB to append new levels?
      // Or if the user wants to start from 1, they should probably clear the DB first.
      // Let's find the max level currently.
      
      // Since 'level' is String, we need to be careful. Ideally it should be Int.
      // But based on schema it is String. Let's try to find max numeric level.
      const allLevels = await prisma.word.findMany({
        select: { level: true },
        distinct: ['level']
      });
      
      let maxLevel = 0;
      for (const l of allLevels) {
        const num = parseInt(l.level);
        if (!isNaN(num) && num > maxLevel) {
          maxLevel = num;
        }
      }
      
      // Chunk words into groups of 10
      const CHUNK_SIZE = 10;
      const wordsToCreate = [];
      
      for (let i = 0; i < newWords.length; i += CHUNK_SIZE) {
        const currentLevel = maxLevel + 1 + Math.floor(i / CHUNK_SIZE);
        const chunk = newWords.slice(i, i + CHUNK_SIZE);
        
        for (const w of chunk) {
          wordsToCreate.push({
            english: w.english,
            chinese: w.chinese,
            level: String(currentLevel)
          });
        }
      }

      await prisma.word.createMany({
        data: wordsToCreate
      });
      
      return NextResponse.json({ success: true, count: wordsToCreate.length });
    }
    
    return NextResponse.json({ error: 'Invalid data' }, { status: 400 });
  } catch (error: any) {
    console.error('Error uploading words:', error);
    const errorMessage = error?.message || 'Internal Server Error';
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}

// GET: List all words
export async function GET(request: Request) {
  try {
    const cookieStore = await cookies();
    const isAdmin = cookieStore.get('admin_session')?.value === 'true';
    
    if (!isAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const words = await prisma.word.findMany({
      orderBy: [{ id: 'asc' }] // Changed to ID asc to show insertion order usually
    });
    
    // Sort by level numerically in JS if needed, but DB sort is string based.
    // Let's sort by level string then id
    // Ideally we sort by numeric level
    
    const sortedWords = words.sort((a, b) => {
      const levA = parseInt(a.level);
      const levB = parseInt(b.level);
      if (!isNaN(levA) && !isNaN(levB)) {
        if (levA !== levB) return levA - levB;
      }
      if (a.level !== b.level) return a.level.localeCompare(b.level);
      return a.id - b.id;
    });

    return NextResponse.json(sortedWords);
  } catch (error) {
    console.error('Error fetching words:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

// PUT: Update word
export async function PUT(request: Request) {
  try {
    const cookieStore = await cookies();
    const isAdmin = cookieStore.get('admin_session')?.value === 'true';
    
    if (!isAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id, english, chinese, level } = await request.json();
    if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 });

    const word = await prisma.word.update({
      where: { id: Number(id) },
      data: { english, chinese, level }
    });

    return NextResponse.json(word);
  } catch (error) {
    console.error('Error updating word:', error);
    return NextResponse.json({ error: 'Update failed' }, { status: 500 });
  }
}

// DELETE: Remove word(s)
export async function DELETE(request: Request) {
  const cookieStore = await cookies();
  const isAdmin = cookieStore.get('admin_session')?.value === 'true';

  if (!isAdmin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  
  const { searchParams } = new URL(request.url);
  try {
    if (searchParams.get('action') === 'clear') {
      await prisma.word.deleteMany({});
      return NextResponse.json({ success: true });
    }
    
    const id = searchParams.get('id');
    const ids = searchParams.get('ids');

    if (id) {
      await prisma.word.delete({
        where: { id: Number(id) }
      });
      return NextResponse.json({ success: true });
    }

    if (ids) {
      const idArray = ids.split(',').map(id => Number(id)).filter(id => !isNaN(id));
      if (idArray.length > 0) {
        await prisma.word.deleteMany({
          where: {
            id: { in: idArray }
          }
        });
        return NextResponse.json({ success: true, count: idArray.length });
      }
    }
    
    return NextResponse.json({ error: 'Action or ID(s) not specified' }, { status: 400 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'Delete failed' }, { status: 500 });
  }
}
