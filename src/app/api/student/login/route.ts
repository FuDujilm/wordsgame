import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(request: Request) {
  try {
    const { name, studentId } = await request.json();

    if (!name || !studentId) {
      return NextResponse.json({ error: '姓名和学号必填' }, { status: 400 });
    }

    const student = await prisma.student.findUnique({
      where: { studentId: String(studentId) }
    });

    if (!student) {
      return NextResponse.json({ error: '学号不存在' }, { status: 404 });
    }

    if (student.name !== name) {
      return NextResponse.json({ error: '姓名与学号不匹配' }, { status: 401 });
    }

    return NextResponse.json({ success: true, student: { name: student.name, studentId: student.studentId } });
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json({ error: '验证失败' }, { status: 500 });
  }
}
