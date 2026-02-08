'use client';
import { useState, useEffect } from 'react';
import Papa from 'papaparse';
import { useRouter } from 'next/navigation';
import { Trash2, Edit2, Upload, Plus, Save, X, CheckSquare, Square } from 'lucide-react';

export default function Dashboard() {
  const [stats, setStats] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [words, setWords] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'students' | 'words' | 'records'>('students');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  // Upload States
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  // Edit States
  const [editingStudent, setEditingStudent] = useState<any>(null);
  const [editingWord, setEditingWord] = useState<any>(null);
  const [isAddingNew, setIsAddingNew] = useState(false);

  // Selection States
  const [selectedStudentIds, setSelectedStudentIds] = useState<Set<number>>(new Set());
  const [selectedWordIds, setSelectedWordIds] = useState<Set<number>>(new Set());

  // Form States
  const [studentForm, setStudentForm] = useState({ name: '', studentId: '', className: '' });
  const [wordForm, setWordForm] = useState({ english: '', chinese: '', level: '1' });

  useEffect(() => {
    fetch('/api/records').then(res => {
      if (res.status === 401) router.push('/admin/login');
      else res.json().then(setStats);
    });
    fetchStudents();
    fetchWords();
  }, []);

  const fetchStudents = () => {
    fetch('/api/admin/students').then(res => {
      if (res.ok) res.json().then(data => {
        setStudents(data);
        setSelectedStudentIds(new Set()); // Reset selection on refresh
      });
    });
  };

  const fetchWords = () => {
    fetch('/api/admin/words').then(res => {
      if (res.ok) res.json().then(data => {
        setWords(data);
        setSelectedWordIds(new Set()); // Reset selection on refresh
      });
    });
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/admin/login');
  };

  // --- Bulk Selection Helpers ---
  const toggleSelection = (id: number, type: 'student' | 'word') => {
    if (type === 'student') {
      const newSet = new Set(selectedStudentIds);
      if (newSet.has(id)) newSet.delete(id);
      else newSet.add(id);
      setSelectedStudentIds(newSet);
    } else {
      const newSet = new Set(selectedWordIds);
      if (newSet.has(id)) newSet.delete(id);
      else newSet.add(id);
      setSelectedWordIds(newSet);
    }
  };

  const toggleAll = (type: 'student' | 'word') => {
    if (type === 'student') {
      if (selectedStudentIds.size === students.length) {
        setSelectedStudentIds(new Set());
      } else {
        setSelectedStudentIds(new Set(students.map(s => s.id)));
      }
    } else {
      if (selectedWordIds.size === words.length) {
        setSelectedWordIds(new Set());
      } else {
        setSelectedWordIds(new Set(words.map(w => w.id)));
      }
    }
  };

  // --- Student Management ---
  const handleStudentUpload = async () => {
    if (!file) return;
    setUploading(true);
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        // Expected headers: studentId, name, className
        // Try to handle optional headers or different cases if needed, but stick to requirement for now
        const newStudents = results.data
          .filter((d: any) => d.studentId && d.name)
          .map((d: any) => ({
            studentId: d.studentId.trim(),
            name: d.name.trim(),
            className: d.className ? d.className.trim() : ''
          }));

        if (newStudents.length === 0) {
          alert('CSV 无效或为空。请确保包含表头: studentId, name, className');
          setUploading(false);
          return;
        }

        // Batch upload to prevent timeouts (500 students per batch)
        const BATCH_SIZE = 500;
        let successCount = 0;
        let failCount = 0;
        let errorMsg = '';

        try {
          for (let i = 0; i < newStudents.length; i += BATCH_SIZE) {
            const batch = newStudents.slice(i, i + BATCH_SIZE);
            try {
              const res = await fetch('/api/admin/students', {
                method: 'POST',
                body: JSON.stringify({ students: batch })
              });
              
              if (res.ok) {
                const data = await res.json();
                successCount += (data.count || 0);
              } else {
                failCount += batch.length;
                const errData = await res.json();
                errorMsg = errData.error || '未知错误';
                console.error('Batch upload failed:', errData);
              }
            } catch (err) {
              console.error('Network error during batch upload:', err);
              failCount += batch.length;
              errorMsg = '网络错误';
            }
          }

          if (failCount > 0) {
             alert(`导入部分完成。成功: ${successCount}，失败: ${failCount}。\n最近一次错误: ${errorMsg}`);
          } else {
             alert(`成功导入/更新 ${successCount} 名学生！`);
          }
          
          setFile(null);
          fetchStudents();

        } catch (e) {
          console.error(e);
          alert('导入过程发生严重错误');
        } finally {
          setUploading(false);
        }
      }
    });
  };

  const saveStudent = async () => {
    if (!studentForm.name || !studentForm.studentId) {
      alert('姓名和学号必填');
      return;
    }
    try {
      const method = editingStudent ? 'PUT' : 'POST';
      const body = editingStudent 
        ? { ...studentForm, id: editingStudent.id } 
        : studentForm;

      const res = await fetch('/api/admin/students', {
        method,
        body: JSON.stringify(body)
      });

      if (res.ok) {
        setEditingStudent(null);
        setIsAddingNew(false);
        setStudentForm({ name: '', studentId: '', className: '' });
        fetchStudents();
      } else {
        const err = await res.json();
        alert(err.error || '保存失败');
      }
    } catch (e) {
      alert('保存错误');
    }
  };

  const deleteStudent = async (id: number) => {
    if (!confirm('确定删除该学生吗？')) return;
    await fetch(`/api/admin/students?id=${id}`, { method: 'DELETE' });
    fetchStudents();
  };

  const bulkDeleteStudents = async () => {
    if (selectedStudentIds.size === 0) return;
    if (!confirm(`确定删除选中的 ${selectedStudentIds.size} 名学生吗？`)) return;
    
    const ids = Array.from(selectedStudentIds).join(',');
    const res = await fetch(`/api/admin/students?ids=${ids}`, { method: 'DELETE' });
    
    if (res.ok) {
      fetchStudents();
    } else {
      alert('批量删除失败');
    }
  };

  // --- Word Management ---
  const handleWordUpload = async () => {
    if (!file) return;
    setUploading(true);
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        const newWords = results.data
          .filter((d: any) => d.english && d.chinese)
          .map((d: any) => ({
            english: d.english.trim(),
            chinese: d.chinese.trim(),
            id: d.id ? d.id.trim() : undefined,
          }));

        if (newWords.length === 0) {
          alert('CSV 无效。请包含表头: english, chinese');
          setUploading(false);
          return;
        }

        // Batch upload to prevent timeouts (500 words per batch)
        const BATCH_SIZE = 500;
        let successCount = 0;
        let failCount = 0;
        let errorMsg = '';

        try {
          for (let i = 0; i < newWords.length; i += BATCH_SIZE) {
            const batch = newWords.slice(i, i + BATCH_SIZE);
            try {
              const res = await fetch('/api/admin/words', {
                method: 'POST',
                body: JSON.stringify({ words: batch })
              });
              if (res.ok) {
                const data = await res.json();
                successCount += (data.count || 0);
              } else {
                failCount += batch.length;
                const errData = await res.json();
                errorMsg = errData.error || '未知错误';
                console.error('Batch upload failed:', errData);
              }
            } catch (err) {
              console.error(err);
              failCount += batch.length;
              errorMsg = '网络错误';
            }
          }

          if (failCount > 0) {
             alert(`导入部分完成。成功: ${successCount}，失败: ${failCount}。\n最近一次错误: ${errorMsg}`);
          } else {
             alert(`成功导入 ${successCount} 个单词，并自动分组！`);
          }
          
          setFile(null);
          fetchWords();

        } catch (e) {
          console.error(e);
          alert('导入过程发生严重错误');
        } finally {
          setUploading(false);
        }
      }
    });
  };

  const saveWord = async () => {
    if (!wordForm.english || !wordForm.chinese) {
      alert('英文和中文必填');
      return;
    }
    try {
      const method = editingWord ? 'PUT' : 'POST';
      const body = editingWord 
        ? { ...wordForm, id: editingWord.id } 
        : wordForm;

      const res = await fetch('/api/admin/words', {
        method,
        body: JSON.stringify(body)
      });

      if (res.ok) {
        setEditingWord(null);
        setIsAddingNew(false);
        setWordForm({ english: '', chinese: '', level: '1' });
        fetchWords();
      } else {
        alert('保存失败');
      }
    } catch (e) {
      alert('保存错误');
    }
  };

  const deleteWord = async (id: number) => {
    if (!confirm('确定删除该单词吗？')) return;
    await fetch(`/api/admin/words?id=${id}`, { method: 'DELETE' });
    fetchWords();
  };

  const bulkDeleteWords = async () => {
    if (selectedWordIds.size === 0) return;
    if (!confirm(`确定删除选中的 ${selectedWordIds.size} 个单词吗？`)) return;
    
    const ids = Array.from(selectedWordIds).join(',');
    const res = await fetch(`/api/admin/words?ids=${ids}`, { method: 'DELETE' });
    
    if (res.ok) {
      fetchWords();
    } else {
      alert('批量删除失败');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow px-6 py-4 flex justify-between items-center sticky top-0 z-20">
        <h1 className="text-2xl font-bold text-gray-800">Admin Dashboard</h1>
        <div className="flex gap-4 items-center">
          <span className="text-sm text-gray-500">管理员</span>
          <button onClick={handleLogout} className="text-red-500 hover:text-red-700 font-semibold px-3 py-1 border border-red-200 rounded">
            退出
          </button>
        </div>
      </header>

      {/* Tabs */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        <div className="flex space-x-1 bg-white p-1 rounded-xl shadow-sm mb-6 w-fit">
          {['students', 'words', 'records'].map((tab: any) => (
            <button
              key={tab}
              onClick={() => {
                setActiveTab(tab);
                setFile(null);
                setIsAddingNew(false);
                setEditingStudent(null);
                setEditingWord(null);
              }}
              className={`px-6 py-2 rounded-lg text-sm font-bold transition-all ${
                activeTab === tab 
                  ? 'bg-blue-500 text-white shadow' 
                  : 'text-gray-500 hover:bg-gray-100'
              }`}
            >
              {tab === 'students' ? '学生管理' : tab === 'words' ? '单词库' : '游戏记录'}
            </button>
          ))}
        </div>

        {/* --- Students Tab --- */}
        {activeTab === 'students' && (
          <div className="bg-white rounded-2xl shadow p-6">
            <div className="flex justify-between items-center mb-6">
              <div className="flex gap-4 items-center">
                <h2 className="text-xl font-bold text-gray-800">学生名单 ({students.length})</h2>
                <button 
                  onClick={() => {
                    setIsAddingNew(true);
                    setStudentForm({ name: '', studentId: '', className: '' });
                  }}
                  className="flex items-center gap-1 bg-green-500 text-white px-3 py-1.5 rounded-lg hover:bg-green-600 text-sm font-bold"
                >
                  <Plus size={16} /> 新增学生
                </button>
                {selectedStudentIds.size > 0 && (
                  <button 
                    onClick={bulkDeleteStudents}
                    className="flex items-center gap-1 bg-red-500 text-white px-3 py-1.5 rounded-lg hover:bg-red-600 text-sm font-bold animate-pulse"
                  >
                    <Trash2 size={16} /> 删除选中 ({selectedStudentIds.size})
                  </button>
                )}
              </div>
              
              <div className="flex gap-2 items-center">
                <input 
                  type="file" 
                  accept=".csv"
                  onChange={e => setFile(e.target.files?.[0] || null)}
                  className="text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                />
                <button 
                  onClick={handleStudentUpload}
                  disabled={!file || uploading}
                  className="flex items-center gap-2 bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 disabled:opacity-50 font-bold text-sm"
                >
                  <Upload size={16} /> 导入 CSV
                </button>
              </div>
            </div>

            {/* Add/Edit Form */}
            {(isAddingNew || editingStudent) && (
              <div className="mb-6 p-4 bg-gray-50 rounded-xl border border-gray-200 animate-fade-in">
                <div className="flex gap-4 items-end">
                  <div>
                    <label className="block text-xs font-bold text-gray-500 mb-1">学号 (Unique)</label>
                    <input 
                      value={studentForm.studentId}
                      onChange={e => setStudentForm({...studentForm, studentId: e.target.value})}
                      className="p-2 border rounded w-40 text-sm"
                      placeholder="例如: 2023001"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 mb-1">姓名</label>
                    <input 
                      value={studentForm.name}
                      onChange={e => setStudentForm({...studentForm, name: e.target.value})}
                      className="p-2 border rounded w-32 text-sm"
                      placeholder="张三"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 mb-1">班级</label>
                    <input 
                      value={studentForm.className}
                      onChange={e => setStudentForm({...studentForm, className: e.target.value})}
                      className="p-2 border rounded w-32 text-sm"
                      placeholder="三年二班"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button onClick={saveStudent} className="bg-blue-500 text-white p-2 rounded hover:bg-blue-600">
                      <Save size={18} />
                    </button>
                    <button onClick={() => { setIsAddingNew(false); setEditingStudent(null); }} className="bg-gray-300 text-gray-600 p-2 rounded hover:bg-gray-400">
                      <X size={18} />
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-gray-50 text-gray-600 text-sm uppercase">
                  <tr>
                    <th className="p-4 border-b w-10">
                      <button onClick={() => toggleAll('student')} className="text-gray-500 hover:text-blue-500">
                        {students.length > 0 && selectedStudentIds.size === students.length ? <CheckSquare size={20} /> : <Square size={20} />}
                      </button>
                    </th>
                    <th className="p-4 border-b">学号</th>
                    <th className="p-4 border-b">姓名</th>
                    <th className="p-4 border-b">班级</th>
                    <th className="p-4 border-b text-right">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {students.map(s => (
                    <tr key={s.id} className={`hover:bg-gray-50 transition ${selectedStudentIds.has(s.id) ? 'bg-blue-50' : ''}`}>
                      <td className="p-4">
                        <button onClick={() => toggleSelection(s.id, 'student')} className="text-gray-400 hover:text-blue-500">
                          {selectedStudentIds.has(s.id) ? <CheckSquare size={20} className="text-blue-500" /> : <Square size={20} />}
                        </button>
                      </td>
                      <td className="p-4 font-mono text-blue-600 font-bold">{s.studentId}</td>
                      <td className="p-4 font-bold text-gray-800">{s.name}</td>
                      <td className="p-4 text-gray-500">{s.className || '-'}</td>
                      <td className="p-4 text-right flex justify-end gap-3">
                        <button 
                          onClick={() => {
                            setEditingStudent(s);
                            setStudentForm({ name: s.name, studentId: s.studentId, className: s.className || '' });
                            setIsAddingNew(false);
                          }}
                          className="text-blue-500 hover:text-blue-700"
                        >
                          <Edit2 size={18} />
                        </button>
                        <button 
                          onClick={() => deleteStudent(s.id)}
                          className="text-red-400 hover:text-red-600"
                        >
                          <Trash2 size={18} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* --- Words Tab --- */}
        {activeTab === 'words' && (
          <div className="bg-white rounded-2xl shadow p-6">
            <div className="flex justify-between items-center mb-6">
              <div className="flex gap-4 items-center">
                <h2 className="text-xl font-bold text-gray-800">单词库 ({words.length})</h2>
                <button 
                  onClick={() => {
                    setIsAddingNew(true);
                    setWordForm({ english: '', chinese: '', level: '1' });
                  }}
                  className="flex items-center gap-1 bg-green-500 text-white px-3 py-1.5 rounded-lg hover:bg-green-600 text-sm font-bold"
                >
                  <Plus size={16} /> 新增单词
                </button>
                {selectedWordIds.size > 0 && (
                  <button 
                    onClick={bulkDeleteWords}
                    className="flex items-center gap-1 bg-red-500 text-white px-3 py-1.5 rounded-lg hover:bg-red-600 text-sm font-bold animate-pulse"
                  >
                    <Trash2 size={16} /> 删除选中 ({selectedWordIds.size})
                  </button>
                )}
              </div>
              
              <div className="flex gap-2 items-center">
                <input 
                  type="file" 
                  accept=".csv"
                  onChange={e => setFile(e.target.files?.[0] || null)}
                  className="text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-purple-50 file:text-purple-700 hover:file:bg-purple-100"
                />
                <button 
                  onClick={handleWordUpload}
                  disabled={!file || uploading}
                  className="flex items-center gap-2 bg-purple-500 text-white px-4 py-2 rounded-lg hover:bg-purple-600 disabled:opacity-50 font-bold text-sm"
                >
                  <Upload size={16} /> 导入 CSV
                </button>
              </div>
            </div>

            <div className="mb-4 text-sm text-gray-500">
              <p>Upload a CSV file with headers:</p>
              <code className="bg-gray-100 p-1 rounded block mt-1">english,chinese,id(optional)</code>
              <p className="text-xs mt-1 text-gray-400">系统将自动每10个单词分为一组 (自动关卡)</p>
            </div>

            {/* Add/Edit Form */}
            {(isAddingNew || editingWord) && (
              <div className="mb-6 p-4 bg-gray-50 rounded-xl border border-gray-200 animate-fade-in">
                <div className="flex gap-4 items-end flex-wrap">
                  <div>
                    <label className="block text-xs font-bold text-gray-500 mb-1">English</label>
                    <input 
                      value={wordForm.english}
                      onChange={e => setWordForm({...wordForm, english: e.target.value})}
                      className="p-2 border rounded w-40 text-sm"
                      placeholder="Apple"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 mb-1">中文</label>
                    <input 
                      value={wordForm.chinese}
                      onChange={e => setWordForm({...wordForm, chinese: e.target.value})}
                      className="p-2 border rounded w-32 text-sm"
                      placeholder="苹果"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 mb-1">关卡</label>
                    <input 
                      value={wordForm.level}
                      onChange={e => setWordForm({...wordForm, level: e.target.value})}
                      className="p-2 border rounded w-20 text-sm"
                      placeholder="1"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button onClick={saveWord} className="bg-blue-500 text-white p-2 rounded hover:bg-blue-600">
                      <Save size={18} />
                    </button>
                    <button onClick={() => { setIsAddingNew(false); setEditingWord(null); }} className="bg-gray-300 text-gray-600 p-2 rounded hover:bg-gray-400">
                      <X size={18} />
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="overflow-x-auto max-h-[70vh]">
              <table className="w-full text-left border-collapse">
                <thead className="bg-gray-50 text-gray-600 text-sm uppercase sticky top-0 z-10">
                  <tr>
                    <th className="p-4 border-b w-10">
                      <button onClick={() => toggleAll('word')} className="text-gray-500 hover:text-blue-500">
                        {words.length > 0 && selectedWordIds.size === words.length ? <CheckSquare size={20} /> : <Square size={20} />}
                      </button>
                    </th>
                    <th className="p-4 border-b">English</th>
                    <th className="p-4 border-b">Chinese</th>
                    <th className="p-4 border-b">Level</th>
                    <th className="p-4 border-b text-right">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {words.map(w => (
                    <tr key={w.id} className={`hover:bg-gray-50 transition ${selectedWordIds.has(w.id) ? 'bg-purple-50' : ''}`}>
                      <td className="p-4">
                        <button onClick={() => toggleSelection(w.id, 'word')} className="text-gray-400 hover:text-blue-500">
                          {selectedWordIds.has(w.id) ? <CheckSquare size={20} className="text-blue-500" /> : <Square size={20} />}
                        </button>
                      </td>
                      <td className="p-4 font-bold text-gray-800">{w.english}</td>
                      <td className="p-4 text-gray-600">{w.chinese}</td>
                      <td className="p-4">
                        <span className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded text-xs font-bold">
                          {w.level}
                        </span>
                      </td>
                      <td className="p-4 text-right flex justify-end gap-3">
                        <button 
                          onClick={() => {
                            setEditingWord(w);
                            setWordForm({ english: w.english, chinese: w.chinese, level: w.level });
                            setIsAddingNew(false);
                          }}
                          className="text-blue-500 hover:text-blue-700"
                        >
                          <Edit2 size={18} />
                        </button>
                        <button 
                          onClick={() => deleteWord(w.id)}
                          className="text-red-400 hover:text-red-600"
                        >
                          <Trash2 size={18} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* --- Records Tab --- */}
        {activeTab === 'records' && (
          <div className="bg-white rounded-2xl shadow p-6">
            <h2 className="text-xl font-bold mb-4 text-gray-800">游戏记录</h2>
            <div className="overflow-x-auto max-h-[70vh]">
              <table className="w-full text-left border-collapse">
                <thead className="bg-gray-50 sticky top-0 z-10">
                  <tr>
                    <th className="p-3 border-b font-bold text-gray-700">Player</th>
                    <th className="p-3 border-b font-bold text-gray-700">Level</th>
                    <th className="p-3 border-b font-bold text-gray-700">Time</th>
                    <th className="p-3 border-b font-bold text-gray-700">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {stats.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="p-4 text-center text-gray-400">No records found</td>
                    </tr>
                  ) : (
                    stats.map(s => (
                      <tr key={s.id} className="hover:bg-gray-50 transition">
                        <td className="p-3 text-gray-900 font-bold">{s.playerName}</td>
                        <td className="p-3">
                          <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs font-bold">
                            {s.levelPlayed}
                          </span>
                        </td>
                        <td className="p-3 font-mono text-gray-800">{s.timeTaken}s</td>
                        <td className="p-3 text-sm text-gray-500">{new Date(s.completedAt).toLocaleString()}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
