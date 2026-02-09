import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { cookies } from 'next/headers';

export const dynamic = 'force-dynamic';

// POST: Add new student(s)
export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const isAdmin = cookieStore.get('admin_session')?.value === 'true';
    
    if (!isAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();

    // Check if it's a single student creation or bulk
    if (body.studentId && body.name) {
      // Single create
      try {
        const student = await prisma.student.create({
          data: {
            studentId: String(body.studentId),
            name: body.name,
            className: body.className
          }
        });
        return NextResponse.json(student);
      } catch (e: any) {
        if (e.code === 'P2002') {
          return NextResponse.json({ error: 'Student ID already exists' }, { status: 409 });
        }
        throw e;
      }
    } 
    else if (Array.isArray(body.students)) {
      // Bulk upload
      const students = body.students;
      
      // Filter out duplicates in the input by studentId
      const uniqueStudents = students.filter((s: any, i: number, self: any[]) => 
        s.studentId && i === self.findIndex((t) => t.studentId === s.studentId)
      );

      // Execute upserts sequentially (or in small parallel batches) WITHOUT a transaction wrapper
      // to avoid "Transaction already closed" errors on slow connections or long operations.
      // We accept that some might succeed and some might fail, but since we have frontend batching,
      // and this is an admin tool, robustness is preferred over strict atomicity for bulk uploads.
      
      let count = 0;
      for (const s of uniqueStudents) {
        if (!s.name || !s.studentId) continue;
        
        try {
          await prisma.student.upsert({
            where: { studentId: String(s.studentId) },
            update: { 
              name: s.name, 
              className: s.className || undefined 
            },
            create: { 
              studentId: String(s.studentId), 
              name: s.name, 
              className: s.className 
            }
          });
          count++;
        } catch (e) {
          console.error(`Failed to upsert student ${s.studentId}:`, e);
          // Continue to next student even if one fails
        }
      }

      return NextResponse.json({ success: true, count });
    }

    return NextResponse.json({ error: 'Invalid data' }, { status: 400 });
  } catch (error: any) {
    console.error('Error handling students:', error);
    const errorMessage = error?.message || 'Internal Server Error';
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}

// PUT: Update a student
export async function PUT(request: Request) {
  try {
    const cookieStore = await cookies();
    const isAdmin = cookieStore.get('admin_session')?.value === 'true';
    
    if (!isAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id, studentId, name, className } = await request.json();
    
    if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 });

    const student = await prisma.student.update({
      where: { id: Number(id) },
      data: {
        studentId: studentId ? String(studentId) : undefined,
        name,
        className
      }
    });

    return NextResponse.json(student);
  } catch (error) {
    console.error('Error updating student:', error);
    return NextResponse.json({ error: 'Update failed' }, { status: 500 });
  }
}

// GET: List students
export async function GET(request: Request) {
  try {
    const cookieStore = await cookies();
    const isAdmin = cookieStore.get('admin_session')?.value === 'true';
    
    if (!isAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const students = await prisma.student.findMany({
      orderBy: { studentId: 'asc' }
    });

    return NextResponse.json(students);
  } catch (error) {
    console.error('Error fetching students:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

// DELETE: Remove student(s)
export async function DELETE(request: Request) {
  const cookieStore = await cookies();
  const isAdmin = cookieStore.get('admin_session')?.value === 'true';

  if (!isAdmin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  
  const { searchParams } = new URL(request.url);
  
  try {
    if (searchParams.get('action') === 'clear') {
      await prisma.student.deleteMany({});
      return NextResponse.json({ success: true });
    }
    
    const id = searchParams.get('id');
    const ids = searchParams.get('ids');

    if (id) {
      await prisma.student.delete({
        where: { id: Number(id) }
      });
      return NextResponse.json({ success: true });
    }

    if (ids) {
      const idArray = ids.split(',').map(id => Number(id)).filter(id => !isNaN(id));
      if (idArray.length > 0) {
        await prisma.student.deleteMany({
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
