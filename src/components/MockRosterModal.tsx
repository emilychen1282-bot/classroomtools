import React from 'react';
import { Sparkles, Users, X, Check, ArrowRight, AlertTriangle } from 'lucide-react';
import { Student, MockRoster } from '../types';
import { MOCK_ROSTERS } from '../utils/mockRosters';
import { soundEffects } from '../utils/sound';

interface MockRosterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectRoster: (students: Student[], rosterTitle: string) => void;
}

export const MockRosterModal: React.FC<MockRosterModalProps> = ({
  isOpen,
  onClose,
  onSelectRoster,
}) => {
  if (!isOpen) return null;

  const handleChoose = (roster: MockRoster) => {
    const studentEntities: Student[] = roster.students.map((s, idx) => ({
      id: `stu_sim_${Date.now()}_${idx}_${Math.random().toString(36).substring(2, 6)}`,
      name: s.name,
      seatNumber: s.seatNumber,
    }));

    soundEffects.playPop();
    onSelectRoster(studentEntities, roster.title);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-gradient-to-r from-amber-50/80 via-white to-blue-50/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shadow-xs">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-slate-900">載入模擬名單</h2>
                <span className="px-2 py-0.5 text-[11px] font-semibold bg-amber-100 text-amber-800 rounded-full">
                  示範體驗
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                選擇以下情境名單，快速體驗隨機抽籤、視覺化分組與名單除重功能
              </p>
            </div>
          </div>
          <button
            type="button"
            id="close-mock-roster-modal-btn"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* List of Mock Rosters */}
        <div className="p-6 overflow-y-auto space-y-4 flex-1 bg-slate-50/40">
          {MOCK_ROSTERS.map((roster) => {
            const isTestDup = roster.highlightDuplicates;
            return (
              <div
                key={roster.id}
                className={`p-4 rounded-xl border bg-white shadow-2xs hover:shadow-md transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 group ${
                  isTestDup
                    ? 'border-amber-300 hover:border-amber-400 bg-gradient-to-r from-amber-50/40 via-white to-white'
                    : 'border-slate-200 hover:border-blue-300'
                }`}
              >
                <div className="space-y-2 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm sm:text-base font-bold text-slate-900">
                      {roster.title}
                    </span>
                    <span
                      className={`px-2 py-0.5 text-xs font-semibold rounded-md ${
                        isTestDup
                          ? 'bg-amber-100 text-amber-800 border border-amber-200'
                          : 'bg-blue-100 text-blue-700 border border-blue-200'
                      }`}
                    >
                      {roster.badge}
                    </span>
                    <span className="text-xs text-slate-500 font-medium flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" />
                      {roster.students.length} 人
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed">
                    {roster.description}
                  </p>

                  {/* Student chips snippet */}
                  <div className="flex flex-wrap gap-1 pt-1">
                    {roster.students.slice(0, 8).map((s, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 text-[11px] font-medium bg-slate-100 text-slate-700 rounded-md"
                      >
                        {s.name}
                      </span>
                    ))}
                    {roster.students.length > 8 && (
                      <span className="px-1.5 py-0.5 text-[11px] text-slate-400">
                        +還有 {roster.students.length - 8} 人...
                      </span>
                    )}
                  </div>

                  {isTestDup && (
                    <div className="flex items-center gap-1.5 text-[11px] text-amber-700 font-medium pt-0.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      <span>載入後可在名單中立即看見標記與「一鍵移除重複姓名」按鈕</span>
                    </div>
                  )}
                </div>

                <div className="sm:self-center shrink-0">
                  <button
                    type="button"
                    onClick={() => handleChoose(roster)}
                    className={`w-full sm:w-auto px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-xl flex items-center justify-center gap-1.5 transition-all shadow-xs ${
                      isTestDup
                        ? 'bg-amber-600 hover:bg-amber-700 text-white'
                        : 'bg-blue-600 hover:bg-blue-700 text-white'
                    }`}
                  >
                    <span>載入此名單</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-200 bg-white flex items-center justify-between text-xs text-slate-500">
          <span>提示：載入後仍可隨時上傳您自己的真實名單 CSV 替換</span>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
          >
            取消
          </button>
        </div>
      </div>
    </div>
  );
};
