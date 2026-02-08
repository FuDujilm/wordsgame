'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface Student {
  name: string;
  studentId: string;
}

interface StudentContextType {
  student: Student | null;
  login: (student: Student) => void;
  logout: () => void;
  isLoading: boolean;
}

const StudentContext = createContext<StudentContextType | undefined>(undefined);

export function StudentProvider({ children }: { children: ReactNode }) {
  const [student, setStudent] = useState<Student | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Load from localStorage on mount
    try {
      const saved = localStorage.getItem('word-game-student');
      if (saved) {
        setStudent(JSON.parse(saved));
      }
    } catch (e) {
      console.error('Failed to load student session', e);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const login = (data: Student) => {
    setStudent(data);
    localStorage.setItem('word-game-student', JSON.stringify(data));
  };

  const logout = () => {
    setStudent(null);
    localStorage.removeItem('word-game-student');
  };

  return (
    <StudentContext.Provider value={{ student, login, logout, isLoading }}>
      {children}
    </StudentContext.Provider>
  );
}

export function useStudent() {
  const context = useContext(StudentContext);
  if (context === undefined) {
    throw new Error('useStudent must be used within a StudentProvider');
  }
  return context;
}
