import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { cookies } from 'next/headers';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const { playerName, studentId, levelPlayed, timeTaken } = await request.json();
    
    // Check if student exists
    const studentCount = await prisma.student.count();
    if (studentCount > 0) {
      if (!studentId || !playerName) {
        return NextResponse.json({ error: 'Name and Student ID are required' }, { status: 400 });
      }

      const student = await prisma.student.findUnique({
        where: { studentId: String(studentId) } // Ensure string comparison
      });
      
      if (!student) {
        return NextResponse.json({ error: 'Student ID not found' }, { status: 400 });
      }

      if (student.name !== playerName) {
        return NextResponse.json({ error: 'Student Name does not match Student ID' }, { status: 400 });
      }
    }

    const record = await prisma.gameRecord.create({
      data: {
        playerName, // We still store just the name for display, or could append ID like "Name (ID)"
        levelPlayed: String(levelPlayed),
        timeTaken: Number(timeTaken)
      }
    });

    return NextResponse.json(record);
  } catch (error) {
    console.error('Error saving record:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function GET(request: Request) {
  try {
    const cookieStore = await cookies();
    const isAdmin = cookieStore.get('admin_session')?.value === 'true';
    
    if (!isAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const records = await prisma.gameRecord.findMany({
      orderBy: { completedAt: 'desc' }
    });

    return NextResponse.json(records);
  } catch (error) {
    console.error('Error fetching records:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
