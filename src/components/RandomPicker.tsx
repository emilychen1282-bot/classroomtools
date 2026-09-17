import React, { useState, useEffect, useRef } from 'react';
import {
  Sparkles,
  RotateCcw,
  History,
  CheckCircle2,
  Users,
  Maximize2,
  Minimize2,
  Volume2,
  VolumeX,
  Shuffle,
  Trophy,
  ArrowRight,
  ListOrdered,
  Flame,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Student, DrawMode, DrawHistoryRecord } from '../types';
import { soundEffects } from '../utils/sound';
import { fireWinnerConfetti } from '../utils/confetti';

interface RandomPickerProps {
  students: Student[];
  onOpenListManager: () => void;
}

export const RandomPicker: React.FC<RandomPickerProps> = ({
  students,
  onOpenListManager,
}) => {
  // Settings
  const [drawMode, setDrawMode] = useState<DrawMode>('no_repeat');
  const [durationSec, setDurationSec] = useState<number>(2.8);

  // Pool management
  const [drawnStudentIds, setDrawnStudentIds] = useState<Set<string>>(new Set());
  const [history, setHistory] = useState<DrawHistoryRecord[]>([]);

  // Drawing state
  const [isDrawing, setIsDrawing] = useState<boolean>(false);
  const [displayName, setDisplayName] = useState<string>('等待抽籤');
  const [displaySeat, setDisplaySeat] = useState<string>('');
  const [winner, setWinner] = useState<Student | null>(null);
  const [showWinnerModal, setShowWinnerModal] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [showHistoryModal, setShowHistoryModal] = useState<boolean>(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const animationFrameRef = useRef<number | null>(null);

  // Available pool based on mode
  const candidatePool = React.useMemo(() => {
    if (drawMode === 'allow_repeat') {
      return students;
    }
    return students.filter((s) => !drawnStudentIds.has(s.id));
  }, [students, drawMode, drawnStudentIds]);

  // Keep initial display in sync
  useEffect(() => {
    if (!winner && !isDrawing) {
      if (candidatePool.length > 0) {
        setDisplayName('準備抽籤');
        setDisplaySeat('');
      } else if (students.length === 0) {
        setDisplayName('尚無學生名單');
        setDisplaySeat('');
      } else {
        setDisplayName('全體已抽完');
        setDisplaySeat('');
      }
    }
  }, [candidatePool.length, students.length, winner, isDrawing]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      soundEffects.stopDrumroll();
    };
  }, []);

  const handleStartDraw = () => {
    if (candidatePool.length === 0 || isDrawing) {
      return;
    }

    setIsDrawing(true);
    setShowWinnerModal(false);
    setWinner(null);

    // Pick the winner upfront
    const winnerIndex = Math.floor(Math.random() * candidatePool.length);
    const chosenWinner = candidatePool[winnerIndex];

    // Audio suspense
    soundEffects.startDrumroll();

    const startTime = performance.now();
    const totalDuration = durationSec * 1000;
    let lastTickTime = 0;
    let tickInterval = 60; // ms between name switches, starts fast and gradually slows down

    const step = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / totalDuration, 1);

      // Deceleration curve: easeOutCubic
      // tickInterval expands from 60ms to ~320ms as it nears completion
      const currentInterval = 60 + Math.pow(progress, 2.5) * 280;

      if (currentTime - lastTickTime >= currentInterval) {
        lastTickTime = currentTime;
        // Pick a random student to display during animation
        const randomTemp = students[Math.floor(Math.random() * students.length)];
        setDisplayName(randomTemp.name);
        setDisplaySeat(randomTemp.seatNumber || '');

        const pitchMultiplier = 0.8 + progress * 0.6;
        soundEffects.playTick(pitchMultiplier);
      }

      if (progress < 1) {
        animationFrameRef.current = requestAnimationFrame(step);
      } else {
        // Finished!
        finishDraw(chosenWinner);
      }
    };

    animationFrameRef.current = requestAnimationFrame(step);
  };

  const finishDraw = (chosenWinner: Student) => {
    setIsDrawing(false);
    setWinner(chosenWinner);
    setDisplayName(chosenWinner.name);
    setDisplaySeat(chosenWinner.seatNumber || '');

    // Stop drumroll and trigger fanfare
    soundEffects.playCelebrationFanfare();
    fireWinnerConfetti();

    // Record history
    const record: DrawHistoryRecord = {
      id: `record_${Date.now()}`,
      studentId: chosenWinner.id,
      studentName: chosenWinner.name,
      seatNumber: chosenWinner.seatNumber,
      timestamp: Date.now(),
    };
    setHistory((prev) => [record, ...prev]);

    // Update drawn pool if no_repeat
    if (drawMode === 'no_repeat') {
      setDrawnStudentIds((prev) => new Set([...prev, chosenWinner.id]));
    }

    setShowWinnerModal(true);
  };

  // Reset non-repeat pool
  const handleResetPool = () => {
    setDrawnStudentIds(new Set());
    setWinner(null);
    soundEffects.playPop();
  };

  // Remove a student from history and return to pool
  const handlePutBack = (studentId: string) => {
    setDrawnStudentIds((prev) => {
      const next = new Set(prev);
      next.delete(studentId);
      return next;
    });
    setHistory((prev) => prev.filter((h) => h.studentId !== studentId));
    soundEffects.playPop();
  };

  // Clear entire history
  const handleClearHistory = () => {
    setHistory([]);
    soundEffects.playPop();
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  return (
    <div
      ref={containerRef}
      className={`flex flex-col gap-6 ${
        isFullscreen ? 'bg-slate-900 text-white p-6 sm:p-10 min-h-screen justify-center' : ''
      }`}
    >
      {/* Configuration Bar */}
      <div
        className={`p-4 sm:p-5 rounded-2xl border transition-colors ${
          isFullscreen
            ? 'bg-slate-800/80 border-slate-700'
            : 'bg-white border-slate-200 shadow-xs'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          {/* Mode Switcher: Allow Repeat vs No Repeat */}
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`text-xs sm:text-sm font-semibold ${
                isFullscreen ? 'text-slate-300' : 'text-slate-700'
              }`}
            >
              抽籤模式：
            </span>
            <div className="inline-flex p-1 bg-slate-100 rounded-xl border border-slate-200">
              <button
                id="mode-no-repeat-btn"
                type="button"
                onClick={() => setDrawMode('no_repeat')}
                className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-all ${
                  drawMode === 'no_repeat'
                    ? 'bg-white text-blue-600 shadow-xs font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                不重複抽取 (抽過不再抽)
              </button>
              <button
                id="mode-allow-repeat-btn"
                type="button"
                onClick={() => setDrawMode('allow_repeat')}
                className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-all ${
                  drawMode === 'allow_repeat'
                    ? 'bg-white text-blue-600 shadow-xs font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                允許重複抽取 (每次皆全班)
              </button>
            </div>
          </div>

          {/* Animation Duration & Stats */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5 text-xs sm:text-sm">
              <span className={isFullscreen ? 'text-slate-300' : 'text-slate-600'}>
                動畫速度：
              </span>
              <select
                value={durationSec}
                onChange={(e) => setDurationSec(Number(e.target.value))}
                disabled={isDrawing}
                className={`px-2.5 py-1 text-xs sm:text-sm rounded-lg border font-medium focus:outline-hidden ${
                  isFullscreen
                    ? 'bg-slate-700 border-slate-600 text-white'
                    : 'bg-white border-slate-200 text-slate-800'
                }`}
              >
                <option value={1.5}>⚡ 快速 (1.5秒)</option>
                <option value={2.8}>🎯 標準 (2.8秒)</option>
                <option value={4.2}>🥁 緊張懸疑 (4.2秒)</option>
              </select>
            </div>

            {/* History Trigger */}
            <button
              type="button"
              onClick={() => setShowHistoryModal(true)}
              className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg border flex items-center gap-1.5 transition-colors ${
                isFullscreen
                  ? 'bg-slate-700 border-slate-600 text-slate-200 hover:bg-slate-600'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>抽籤紀錄 ({history.length})</span>
            </button>

            {/* Fullscreen Button */}
            <button
              type="button"
              onClick={toggleFullscreen}
              title={isFullscreen ? '結束投影全螢幕' : '投影全螢幕檢視'}
              className={`p-1.5 rounded-lg border transition-colors ${
                isFullscreen
                  ? 'bg-slate-700 border-slate-600 text-slate-200 hover:bg-slate-600'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Pool status line */}
        <div className="mt-3 pt-3 border-t border-slate-200/60 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-4">
            <span className={isFullscreen ? 'text-slate-400' : 'text-slate-500'}>
              全班總人數：<strong className={isFullscreen ? 'text-white' : 'text-slate-800'}>{students.length}</strong> 人
            </span>
            {drawMode === 'no_repeat' && (
              <>
                <span className="text-emerald-600 font-semibold">
                  待抽取：{candidatePool.length} 人
                </span>
                <span className="text-amber-600 font-semibold">
                  已抽出：{drawnStudentIds.size} 人
                </span>
              </>
            )}
          </div>

          {drawMode === 'no_repeat' && drawnStudentIds.size > 0 && (
            <button
              type="button"
              onClick={handleResetPool}
              disabled={isDrawing}
              className="text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1 hover:underline"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              重置待抽池 (所有人重新入池)
            </button>
          )}
        </div>
      </div>

      {/* Primary Stage */}
      {students.length === 0 ? (
        <div
          className={`py-16 px-6 text-center rounded-3xl border border-dashed flex flex-col items-center justify-center ${
            isFullscreen
              ? 'bg-slate-800/50 border-slate-700'
              : 'bg-white border-slate-300 shadow-xs'
          }`}
        >
          <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mb-3">
            <Users className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-800">尚未匯入學生名單</h3>
          <p className="text-sm text-slate-500 mt-1 max-w-sm">
            請先上傳 CSV 檔案、直接貼上名單，或載入示範名單即可開始抽籤。
          </p>
          <button
            type="button"
            onClick={onOpenListManager}
            className="mt-5 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-xs transition-colors flex items-center gap-2"
          >
            <ListOrdered className="w-4 h-4" />
            點此開啟名單管理
          </button>
        </div>
      ) : (
        <div
          className={`relative rounded-3xl p-8 sm:p-14 text-center border overflow-hidden flex flex-col items-center justify-center transition-all ${
            isFullscreen
              ? 'bg-slate-800/90 border-slate-700 shadow-2xl min-h-[420px]'
              : 'bg-gradient-to-b from-white to-slate-50/80 border-slate-200 shadow-md min-h-[380px]'
          }`}
        >
          {/* Subtle Stage Background Glow */}
          <div className="absolute inset-0 pointer-events-none opacity-40 bg-[radial-gradient(circle_at_50%_40%,rgba(59,130,246,0.12),transparent_70%)]" />

          {/* Mode Pill Indicator */}
          <div className="mb-6 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-slate-100/90 text-slate-700 border border-slate-200">
            {drawMode === 'no_repeat' ? (
              <>
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>不重複模式 (剩餘 {candidatePool.length} 人)</span>
              </>
            ) : (
              <>
                <span className="w-2 h-2 rounded-full bg-blue-500" />
                <span>重複模式 (候選 {candidatePool.length} 人)</span>
              </>
            )}
          </div>

          {/* Big Name Display Area */}
          <div className="w-full max-w-xl py-6 sm:py-8 flex flex-col items-center justify-center min-h-[160px]">
            <AnimatePresence mode="wait">
              <motion.div
                key={displayName + displaySeat}
                initial={{ opacity: 0.8, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0.8, scale: 1.04 }}
                transition={{ duration: 0.08 }}
                className="flex flex-col items-center"
              >
                {displaySeat && (
                  <span
                    className={`text-sm sm:text-base font-semibold px-3 py-1 rounded-full mb-3 tracking-wider ${
                      winner
                        ? 'bg-amber-100 text-amber-800'
                        : isFullscreen
                        ? 'bg-slate-700 text-slate-300'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    座號 {displaySeat}
                  </span>
                )}
                <h2
                  className={`text-4xl sm:text-6xl md:text-7xl font-extrabold tracking-tight select-none transition-colors ${
                    winner
                      ? 'text-blue-600 scale-105'
                      : isDrawing
                      ? isFullscreen
                        ? 'text-amber-400'
                        : 'text-blue-600'
                      : isFullscreen
                      ? 'text-white'
                      : 'text-slate-800'
                  }`}
                >
                  {displayName}
                </h2>
              </motion.div>
            </AnimatePresence>

            {/* Empty pool notice */}
            {drawMode === 'no_repeat' && candidatePool.length === 0 && !isDrawing && (
              <p className="text-sm font-medium text-amber-600 mt-4 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                全班學生皆已抽籤完畢！可點擊下方重置名單再次抽籤。
              </p>
            )}
          </div>

          {/* Action Trigger Buttons */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-4 z-10">
            {candidatePool.length === 0 && drawMode === 'no_repeat' ? (
              <button
                id="reset-draw-pool-btn"
                type="button"
                onClick={handleResetPool}
                className="px-8 py-4 text-base sm:text-lg font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-2xl shadow-lg hover:shadow-xl transition-all transform active:scale-95 flex items-center gap-2"
              >
                <RotateCcw className="w-5 h-5" />
                重新開始下一輪抽籤
              </button>
            ) : (
              <button
                id="start-draw-btn"
                type="button"
                onClick={handleStartDraw}
                disabled={isDrawing || candidatePool.length === 0}
                className={`px-10 py-4 sm:py-5 text-lg sm:text-xl font-extrabold rounded-2xl shadow-xl transition-all transform active:scale-95 flex items-center gap-3 ${
                  isDrawing
                    ? 'bg-slate-400 text-white cursor-not-allowed'
                    : 'bg-blue-600 hover:bg-blue-700 text-white hover:shadow-blue-500/25'
                }`}
              >
                <Sparkles className={`w-6 h-6 ${isDrawing ? 'animate-spin' : ''}`} />
                <span>{isDrawing ? '正在隨機抽出中...' : '開始抽籤！'}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Candidate Pool Chips Preview */}
      {students.length > 0 && !isFullscreen && (
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-xs sm:text-sm font-bold text-slate-800 flex items-center gap-2">
              <Users className="w-4 h-4 text-blue-600" />
              <span>
                {drawMode === 'no_repeat'
                  ? `待抽學生池 (${candidatePool.length} 人)`
                  : `全體學生 (${students.length} 人)`}
              </span>
            </h4>
            <span className="text-xs text-slate-500">點擊座號可查看名單狀態</span>
          </div>

          <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto p-1">
            {students.map((student) => {
              const isDrawn = drawnStudentIds.has(student.id);
              return (
                <div
                  key={student.id}
                  className={`text-xs px-2.5 py-1 rounded-lg border transition-all flex items-center gap-1.5 ${
                    isDrawn && drawMode === 'no_repeat'
                      ? 'bg-slate-100 border-slate-200 text-slate-400 line-through'
                      : winner?.id === student.id
                      ? 'bg-amber-100 border-amber-300 text-amber-800 font-semibold ring-2 ring-amber-400/50'
                      : 'bg-white border-slate-200 text-slate-700 hover:border-blue-300'
                  }`}
                >
                  <span className="text-[10px] opacity-70">{student.seatNumber}</span>
                  <span>{student.name}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* WINNER POPUP MODAL */}
      <AnimatePresence>
        {showWinnerModal && winner && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <motion.div
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-3xl p-8 sm:p-10 max-w-md w-full text-center shadow-2xl border border-slate-200 relative overflow-hidden"
            >
              {/* Confetti icon badge */}
              <div className="w-20 h-20 rounded-3xl bg-amber-50 text-amber-500 flex items-center justify-center mx-auto mb-4 border border-amber-200 shadow-sm animate-bounce">
                <Trophy className="w-10 h-10" />
              </div>

              <div className="inline-block px-3 py-1 bg-blue-50 text-blue-700 text-xs font-bold rounded-full mb-2">
                🎉 幸運中籤！
              </div>

              {winner.seatNumber && (
                <div className="text-sm font-semibold text-slate-500 mb-1">
                  座號 {winner.seatNumber}
                </div>
              )}

              <h2 className="text-4xl sm:text-5xl font-extrabold text-slate-900 tracking-tight mb-6">
                {winner.name}
              </h2>

              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowWinnerModal(false);
                    if (candidatePool.length > 0) {
                      setTimeout(() => handleStartDraw(), 150);
                    }
                  }}
                  className="w-full py-3 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-md transition-all flex items-center justify-center gap-2"
                >
                  <span>確定並再抽一位</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setShowWinnerModal(false)}
                  className="w-full py-2.5 text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors"
                >
                  關閉
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* DRAW HISTORY MODAL */}
      <AnimatePresence>
        {showHistoryModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl w-full max-w-lg shadow-xl border border-slate-200 flex flex-col max-h-[85vh] overflow-hidden"
            >
              <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50/60">
                <div className="flex items-center gap-2">
                  <History className="w-5 h-5 text-blue-600" />
                  <h3 className="font-bold text-slate-900">本次抽籤歷史紀錄</h3>
                </div>
                <div className="flex items-center gap-2">
                  {history.length > 0 && (
                    <button
                      type="button"
                      onClick={handleClearHistory}
                      className="text-xs text-rose-600 hover:text-rose-700 hover:underline"
                    >
                      清空紀錄
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowHistoryModal(false)}
                    className="text-slate-400 hover:text-slate-600 p-1 rounded-md"
                  >
                    ✕
                  </button>
                </div>
              </div>

              <div className="p-4 overflow-y-auto flex-1 divide-y divide-slate-100">
                {history.length === 0 ? (
                  <div className="py-12 text-center text-slate-400 text-sm">
                    目前尚未抽出任何學生
                  </div>
                ) : (
                  history.map((item, idx) => (
                    <div
                      key={item.id}
                      className="py-2.5 flex items-center justify-between text-sm hover:bg-slate-50/60 px-2 rounded-lg"
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-6 text-xs text-slate-400 font-mono">
                          #{history.length - idx}
                        </span>
                        <span className="w-10 text-xs font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-center">
                          {item.seatNumber || '--'}
                        </span>
                        <span className="font-semibold text-slate-800">{item.studentName}</span>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="text-xs text-slate-400">
                          {new Date(item.timestamp).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                            second: '2-digit',
                          })}
                        </span>
                        {drawMode === 'no_repeat' && (
                          <button
                            type="button"
                            onClick={() => handlePutBack(item.studentId)}
                            title="放回抽籤名單中"
                            className="text-xs text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 px-2 py-1 rounded"
                          >
                            放回池中
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="p-4 border-t border-slate-200 bg-slate-50/60 flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowHistoryModal(false)}
                  className="px-4 py-2 text-sm font-semibold bg-slate-900 text-white rounded-xl hover:bg-slate-800"
                >
                  關閉
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
