import React from 'react';
import { Sparkles, Users, UserCheck, Volume2, VolumeX, ListOrdered } from 'lucide-react';
import { ActiveTab } from '../types';

interface NavbarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  studentCount: number;
  isMuted: boolean;
  onToggleMute: () => void;
  onOpenListManager: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  studentCount,
  isMuted,
  onToggleMute,
  onOpenListManager,
}) => {
  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-xs">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold shadow-xs">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-bold text-slate-900 leading-tight">
              班級抽籤與分組
            </h1>
            <p className="text-xs text-slate-500 hidden sm:block">
              課堂隨機抽點與自動分組教學工具
            </p>
          </div>
        </div>

        {/* Tab Navigation */}
        <nav className="flex items-center p-1 bg-slate-100 rounded-xl">
          <button
            id="tab-picker-btn"
            type="button"
            onClick={() => setActiveTab('picker')}
            className={`flex items-center gap-1.5 px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-all ${
              activeTab === 'picker'
                ? 'bg-white text-blue-600 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>隨機抽籤</span>
          </button>

          <button
            id="tab-grouping-btn"
            type="button"
            onClick={() => setActiveTab('grouping')}
            className={`flex items-center gap-1.5 px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-all ${
              activeTab === 'grouping'
                ? 'bg-white text-blue-600 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>自動分組</span>
          </button>
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2">
          {/* Sound Toggle */}
          <button
            id="sound-toggle-btn"
            type="button"
            onClick={onToggleMute}
            title={isMuted ? '開啟音效' : '靜音'}
            className={`p-2 rounded-lg border transition-colors ${
              isMuted
                ? 'bg-amber-50 border-amber-200 text-amber-700'
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          {/* Student List Manager Trigger */}
          <button
            id="open-roster-btn"
            type="button"
            onClick={onOpenListManager}
            className="flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-medium rounded-lg bg-slate-900 text-white hover:bg-slate-800 transition-colors"
          >
            <ListOrdered className="w-4 h-4" />
            <span className="hidden sm:inline">名單管理</span>
            <span className="px-1.5 py-0.5 text-xs font-semibold bg-slate-700 text-slate-200 rounded-md">
              {studentCount}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
};
