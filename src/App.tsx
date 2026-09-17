import React, { useState, useEffect } from 'react';
import { Student, ActiveTab } from './types';
import { getSampleStudents } from './utils/parser';
import { soundEffects } from './utils/sound';
import { Navbar } from './components/Navbar';
import { RandomPicker } from './components/RandomPicker';
import { GroupGenerator } from './components/GroupGenerator';
import { StudentListManager } from './components/StudentListManager';
import { MockRosterModal } from './components/MockRosterModal';
import { Sparkles, Users, ListOrdered, FileSpreadsheet, Info } from 'lucide-react';

const STORAGE_KEY = 'classroom_student_roster_v1';

export default function App() {
  const [students, setStudents] = useState<Student[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) {
            return parsed;
          }
        }
      } catch {
        // Ignore parse error
      }
    }
    // Default to sample students for instant usability out-of-the-box
    return getSampleStudents();
  });

  const [activeTab, setActiveTab] = useState<ActiveTab>('picker');
  const [isListManagerOpen, setIsListManagerOpen] = useState<boolean>(false);
  const [isMockModalOpen, setIsMockModalOpen] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(() => soundEffects.getMuted());

  // Save to localStorage when students change
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(students));
    } catch {
      // Storage quota or restriction
    }
  }, [students]);

  const handleToggleMute = () => {
    const nextMuted = !isMuted;
    soundEffects.setMuted(nextMuted);
    setIsMuted(nextMuted);
  };

  const handleSaveStudents = (newStudents: Student[]) => {
    setStudents(newStudents);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans selection:bg-blue-100 selection:text-blue-900">
      {/* App Header & Navigation */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        studentCount={students.length}
        isMuted={isMuted}
        onToggleMute={handleToggleMute}
        onOpenListManager={() => setIsListManagerOpen(true)}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 flex flex-col gap-6">
        {/* Quick Teacher Banner / Roster Quick Info */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-2xs flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs sm:text-sm font-bold text-slate-800">
                  當前班級名單：
                </span>
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700">
                  共 {students.length} 位學生
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                支援 CSV 匯入、文字整欄貼上，名單自動保存在此瀏覽器中。
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              id="header-mock-roster-btn"
              type="button"
              onClick={() => setIsMockModalOpen(true)}
              className="px-3.5 py-1.5 text-xs sm:text-sm font-semibold rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 transition-colors flex items-center gap-1.5"
              title="體驗 4 種不同情境的模擬示範名單"
            >
              <Sparkles className="w-4 h-4 text-amber-600" />
              <span>載入模擬名單</span>
            </button>

            <button
              id="header-manage-list-btn"
              type="button"
              onClick={() => setIsListManagerOpen(true)}
              className="px-3.5 py-1.5 text-xs sm:text-sm font-semibold rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors flex items-center gap-1.5"
            >
              <ListOrdered className="w-4 h-4" />
              <span>編輯名單 / 上傳 CSV</span>
            </button>
          </div>
        </div>

        {/* Tab View Contents */}
        {activeTab === 'picker' && (
          <RandomPicker
            students={students}
            onOpenListManager={() => setIsListManagerOpen(true)}
          />
        )}

        {activeTab === 'grouping' && (
          <GroupGenerator
            students={students}
            onOpenListManager={() => setIsListManagerOpen(true)}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="py-6 border-t border-slate-200 bg-white text-center text-xs text-slate-500">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>班級隨機抽籤與自動分組小幫手 · 專為課堂互動與教學設計</span>
          <span className="text-slate-400">
            具備動畫與音效模擬 · 支援不重複點名與客製化組別設定
          </span>
        </div>
      </footer>

      {/* Student List Manager Modal */}
      <StudentListManager
        isOpen={isListManagerOpen}
        onClose={() => setIsListManagerOpen(false)}
        students={students}
        onSaveStudents={handleSaveStudents}
      />

      {/* Mock Roster Selection Modal */}
      <MockRosterModal
        isOpen={isMockModalOpen}
        onClose={() => setIsMockModalOpen(false)}
        onSelectRoster={(newStudents) => {
          handleSaveStudents(newStudents);
        }}
      />
    </div>
  );
}
