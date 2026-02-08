'use client';

import { useState } from 'react';
import { useStudent } from '@/providers/StudentProvider';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { X } from 'lucide-react';

export function StudentLoginModal() {
  const { student, login } = useStudent();
  const pathname = usePathname();
  const [name, setName] = useState('');
  const [studentId, setStudentId] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [isVisible, setIsVisible] = useState(true);

  // If already logged in OR on admin page OR closed manually, don't show modal
  if (student || pathname?.startsWith('/admin') || !isVisible) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !studentId.trim()) {
      setError('请输入姓名和学号');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/student/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), studentId: studentId.trim() })
      });

      const data = await res.json();

      if (res.ok) {
        login(data.student);
      } else {
        setError(data.error || '验证失败');
      }
    } catch (err) {
      setError('网络错误，请重试');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-300">
      <div className="bg-white p-8 rounded-3xl shadow-2xl w-full max-w-md relative">
        <button 
          onClick={() => setIsVisible(false)}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition"
        >
          <X size={24} />
        </button>

        <h2 className="text-2xl font-black text-center text-yellow-600 mb-6">欢迎挑战！</h2>
        <p className="text-center text-gray-500 mb-8">请先验证身份以开始游戏</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1">姓名</label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              className="w-full p-3 border-2 border-yellow-100 rounded-xl focus:border-yellow-400 focus:ring-2 focus:ring-yellow-200 outline-none transition bg-yellow-50/30 text-gray-900"
              placeholder="请输入姓名"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1">学号</label>
            <input
              type="text"
              value={studentId}
              onChange={e => setStudentId(e.target.value)}
              className="w-full p-3 border-2 border-yellow-100 rounded-xl focus:border-yellow-400 focus:ring-2 focus:ring-yellow-200 outline-none transition bg-yellow-50/30 text-gray-900"
              placeholder="请输入学号"
            />
          </div>

          {error && (
            <div className="bg-red-50 text-red-500 text-sm font-bold p-3 rounded-xl text-center animate-shake">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-yellow-400 to-orange-500 text-white font-black py-4 rounded-xl text-lg shadow-lg hover:shadow-xl transition transform hover:-translate-y-1 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed mt-4"
          >
            {loading ? '验证中...' : '开始挑战'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <Link href="/admin/login" className="text-sm text-gray-400 hover:text-blue-500 underline transition">
            管理员登录
          </Link>
        </div>
      </div>
    </div>
  );
}
