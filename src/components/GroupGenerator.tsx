import React, { useState } from 'react';
import {
  Users,
  Shuffle,
  Copy,
  Download,
  Check,
  Crown,
  Sparkles,
  ArrowRightLeft,
  Printer,
  ChevronDown,
} from 'lucide-react';
import { motion } from 'motion/react';
import { Student, StudentGroup, GroupingStrategy } from '../types';
import { soundEffects } from '../utils/sound';
import { fireGroupingConfetti } from '../utils/confetti';

interface GroupGeneratorProps {
  students: Student[];
  onOpenListManager: () => void;
}

// Visual color themes for distinct group cards
const GROUP_PALETTES = [
  {
    name: '海洋藍',
    badge: 'bg-blue-100 text-blue-800 border-blue-200',
    card: 'border-blue-200/90 bg-white hover:border-blue-300',
    header: 'bg-blue-50/80 text-blue-900 border-b border-blue-100',
    avatar: 'bg-blue-600 text-white',
    memberTag: 'bg-blue-50 text-blue-900 border-blue-200/60',
  },
  {
    name: '翡翠綠',
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    card: 'border-emerald-200/90 bg-white hover:border-emerald-300',
    header: 'bg-emerald-50/80 text-emerald-900 border-b border-emerald-100',
    avatar: 'bg-emerald-600 text-white',
    memberTag: 'bg-emerald-50 text-emerald-900 border-emerald-200/60',
  },
  {
    name: '活力橙',
    badge: 'bg-amber-100 text-amber-800 border-amber-200',
    card: 'border-amber-200/90 bg-white hover:border-amber-300',
    header: 'bg-amber-50/80 text-amber-900 border-b border-amber-100',
    avatar: 'bg-amber-600 text-white',
    memberTag: 'bg-amber-50 text-amber-900 border-amber-200/60',
  },
  {
    name: '紫羅蘭',
    badge: 'bg-purple-100 text-purple-800 border-purple-200',
    card: 'border-purple-200/90 bg-white hover:border-purple-300',
    header: 'bg-purple-50/80 text-purple-900 border-b border-purple-100',
    avatar: 'bg-purple-600 text-white',
    memberTag: 'bg-purple-50 text-purple-900 border-purple-200/60',
  },
  {
    name: '玫瑰粉',
    badge: 'bg-rose-100 text-rose-800 border-rose-200',
    card: 'border-rose-200/90 bg-white hover:border-rose-300',
    header: 'bg-rose-50/80 text-rose-900 border-b border-rose-100',
    avatar: 'bg-rose-600 text-white',
    memberTag: 'bg-rose-50 text-rose-900 border-rose-200/60',
  },
  {
    name: '青碧色',
    badge: 'bg-teal-100 text-teal-800 border-teal-200',
    card: 'border-teal-200/90 bg-white hover:border-teal-300',
    header: 'bg-teal-50/80 text-teal-900 border-b border-teal-100',
    avatar: 'bg-teal-600 text-white',
    memberTag: 'bg-teal-50 text-teal-900 border-teal-200/60',
  },
  {
    name: '靛藍色',
    badge: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    card: 'border-indigo-200/90 bg-white hover:border-indigo-300',
    header: 'bg-indigo-50/80 text-indigo-900 border-b border-indigo-100',
    avatar: 'bg-indigo-600 text-white',
    memberTag: 'bg-indigo-50 text-indigo-900 border-indigo-200/60',
  },
  {
    name: '暖珊瑚',
    badge: 'bg-orange-100 text-orange-800 border-orange-200',
    card: 'border-orange-200/90 bg-white hover:border-orange-300',
    header: 'bg-orange-50/80 text-orange-900 border-b border-orange-100',
    avatar: 'bg-orange-600 text-white',
    memberTag: 'bg-orange-50 text-orange-900 border-orange-200/60',
  },
];

export const GroupGenerator: React.FC<GroupGeneratorProps> = ({
  students,
  onOpenListManager,
}) => {
  // Strategy: By members per group (幾個人一組) or by group count
  const [strategy, setStrategy] = useState<GroupingStrategy>('members_per_group');
  const [membersPerGroup, setMembersPerGroup] = useState<number>(4);
  const [numberOfGroups, setNumberOfGroups] = useState<number>(4);
  const [remainderPolicy, setRemainderPolicy] = useState<'distribute' | 'isolate'>('distribute');
  const [assignLeader, setAssignLeader] = useState<boolean>(false);

  // Group result state
  const [groups, setGroups] = useState<StudentGroup[]>([]);
  const [leaderIds, setLeaderIds] = useState<Set<string>>(new Set());
  const [copied, setCopied] = useState<boolean>(false);
  const [downloadSuccess, setDownloadSuccess] = useState<boolean>(false);
  const [movingStudent, setMovingStudent] = useState<{ student: Student; fromGroupId: string } | null>(null);

  // Helper to shuffle array (Fisher-Yates)
  const shuffle = <T,>(array: T[]): T[] => {
    const arr = [...array];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  };

  const handleGenerateGroups = () => {
    if (students.length === 0) return;

    soundEffects.playShuffleSound();

    const shuffled = shuffle(students);
    const result: StudentGroup[] = [];

    if (strategy === 'members_per_group') {
      const targetSize = Math.max(1, membersPerGroup);
      const total = shuffled.length;
      
      if (remainderPolicy === 'distribute') {
        // e.g. 25 students, 4 per group -> base 6 groups. 25 % 6 = 1 remainder student distributed to first group
        const groupCount = Math.max(1, Math.floor(total / targetSize));
        for (let i = 0; i < groupCount; i++) {
          result.push({
            id: `grp_${i + 1}`,
            name: `第 ${i + 1} 組`,
            colorIndex: i % GROUP_PALETTES.length,
            members: [],
          });
        }
        // Distribute round-robin
        shuffled.forEach((stu, index) => {
          const grpIndex = index % groupCount;
          result[grpIndex].members.push(stu);
        });
      } else {
        // Remainder forms its own group
        let cur = 0;
        let groupIdx = 0;
        while (cur < total) {
          const slice = shuffled.slice(cur, cur + targetSize);
          result.push({
            id: `grp_${groupIdx + 1}`,
            name: `第 ${groupIdx + 1} 組`,
            colorIndex: groupIdx % GROUP_PALETTES.length,
            members: slice,
          });
          cur += targetSize;
          groupIdx++;
        }
      }
    } else {
      // By number of groups
      const count = Math.min(Math.max(1, numberOfGroups), shuffled.length);
      for (let i = 0; i < count; i++) {
        result.push({
          id: `grp_${i + 1}`,
          name: `第 ${i + 1} 組`,
          colorIndex: i % GROUP_PALETTES.length,
          members: [],
        });
      }
      shuffled.forEach((stu, index) => {
        result[index % count].members.push(stu);
      });
    }

    // Assign leaders if checked
    const newLeaders = new Set<string>();
    if (assignLeader) {
      result.forEach((grp) => {
        if (grp.members.length > 0) {
          // Pick first or random
          const leaderIdx = Math.floor(Math.random() * grp.members.length);
          newLeaders.add(grp.members[leaderIdx].id);
        }
      });
    }
    setLeaderIds(newLeaders);

    setGroups(result);
    setMovingStudent(null);
    fireGroupingConfetti();
  };

  const handleToggleLeader = (studentId: string) => {
    setLeaderIds((prev) => {
      const next = new Set(prev);
      if (next.has(studentId)) {
        next.delete(studentId);
      } else {
        next.add(studentId);
      }
      return next;
    });
    soundEffects.playPop();
  };

  const handleMoveStudentToGroup = (targetGroupId: string) => {
    if (!movingStudent) return;
    if (movingStudent.fromGroupId === targetGroupId) {
      setMovingStudent(null);
      return;
    }

    setGroups((prev) =>
      prev.map((g) => {
        if (g.id === movingStudent.fromGroupId) {
          return {
            ...g,
            members: g.members.filter((m) => m.id !== movingStudent.student.id),
          };
        }
        if (g.id === targetGroupId) {
          return {
            ...g,
            members: [...g.members, movingStudent.student],
          };
        }
        return g;
      })
    );

    soundEffects.playPop();
    setMovingStudent(null);
  };

  const handleCopyGroupsText = () => {
    if (groups.length === 0) return;

    let text = `【班級分組名單】共 ${groups.length} 組 (全班 ${students.length} 人)\n`;
    text += `分組日期：${new Date().toLocaleDateString()}\n\n`;

    groups.forEach((g) => {
      const leader = g.members.find((m) => leaderIds.has(m.id));
      text += `📌 ${g.name} (${g.members.length} 人)${leader ? ` 【組長：${leader.name}】` : ''}\n`;
      text +=
        g.members
          .map((m) => `${m.seatNumber ? `${m.seatNumber}號 ` : ''}${m.name}${leaderIds.has(m.id) ? '(組長)' : ''}`)
          .join('、 ') + '\n\n';
    });

    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    });
  };

  const handleExportCSV = () => {
    if (groups.length === 0) return;

    let csv = '\uFEFF組別,組名,座號,姓名,是否為組長\n';
    groups.forEach((g, gIdx) => {
      g.members.forEach((m) => {
        const isLdr = leaderIds.has(m.id) ? '是' : '否';
        csv += `"${gIdx + 1}","${g.name}","${m.seatNumber || ''}","${m.name}","${isLdr}"\n`;
      });
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `班級分組名單_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);

    soundEffects.playPop();
    setDownloadSuccess(true);
    setTimeout(() => setDownloadSuccess(false), 3000);
  };

  // Live calculation preview
  const estimatedGroupCount =
    strategy === 'members_per_group'
      ? Math.ceil(students.length / Math.max(1, membersPerGroup))
      : Math.min(students.length, Math.max(1, numberOfGroups));

  return (
    <div className="flex flex-col gap-6">
      {/* Controls Card */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          {/* Strategy & Inputs */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs sm:text-sm font-bold text-slate-700">分組依據：</span>
              <div className="inline-flex p-1 bg-slate-100 rounded-xl border border-slate-200">
                <button
                  id="strategy-by-size-btn"
                  type="button"
                  onClick={() => setStrategy('members_per_group')}
                  className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-all ${
                    strategy === 'members_per_group'
                      ? 'bg-white text-blue-600 shadow-xs font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  幾個人一組 (每組人數)
                </button>
                <button
                  id="strategy-by-count-btn"
                  type="button"
                  onClick={() => setStrategy('number_of_groups')}
                  className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-all ${
                    strategy === 'number_of_groups'
                      ? 'bg-white text-blue-600 shadow-xs font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  分成幾組 (總組數)
                </button>
              </div>
            </div>

            {/* Input Slider / Counter */}
            <div className="flex flex-wrap items-center gap-4">
              {strategy === 'members_per_group' ? (
                <div className="flex items-center gap-3">
                  <span className="text-xs sm:text-sm text-slate-700 font-medium">每組設定：</span>
                  <div className="flex items-center">
                    <button
                      type="button"
                      onClick={() => setMembersPerGroup((prev) => Math.max(2, prev - 1))}
                      className="w-8 h-8 rounded-l-lg bg-slate-100 border border-slate-300 text-slate-700 hover:bg-slate-200 flex items-center justify-center font-bold"
                    >
                      -
                    </button>
                    <input
                      type="number"
                      min={2}
                      max={students.length || 50}
                      value={membersPerGroup}
                      onChange={(e) => setMembersPerGroup(Math.max(1, Number(e.target.value)))}
                      className="w-16 h-8 text-center border-y border-slate-300 font-bold text-slate-800 text-sm focus:outline-hidden"
                    />
                    <button
                      type="button"
                      onClick={() => setMembersPerGroup((prev) => Math.min(students.length || 50, prev + 1))}
                      className="w-8 h-8 rounded-r-lg bg-slate-100 border border-slate-300 text-slate-700 hover:bg-slate-200 flex items-center justify-center font-bold"
                    >
                      +
                    </button>
                  </div>
                  <span className="text-xs sm:text-sm text-slate-600 font-medium">人 / 組</span>

                  {/* Remainder option */}
                  <div className="hidden sm:flex items-center gap-2 ml-3 pl-3 border-l border-slate-200 text-xs text-slate-600">
                    <span>餘數處理：</span>
                    <select
                      value={remainderPolicy}
                      onChange={(e) => setRemainderPolicy(e.target.value as 'distribute' | 'isolate')}
                      className="px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                    >
                      <option value="distribute">平均分散至各組 (推薦)</option>
                      <option value="isolate">餘數獨立成一組</option>
                    </select>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <span className="text-xs sm:text-sm text-slate-700 font-medium">總組數設定：</span>
                  <div className="flex items-center">
                    <button
                      type="button"
                      onClick={() => setNumberOfGroups((prev) => Math.max(2, prev - 1))}
                      className="w-8 h-8 rounded-l-lg bg-slate-100 border border-slate-300 text-slate-700 hover:bg-slate-200 flex items-center justify-center font-bold"
                    >
                      -
                    </button>
                    <input
                      type="number"
                      min={2}
                      max={students.length || 20}
                      value={numberOfGroups}
                      onChange={(e) => setNumberOfGroups(Math.max(1, Number(e.target.value)))}
                      className="w-16 h-8 text-center border-y border-slate-300 font-bold text-slate-800 text-sm focus:outline-hidden"
                    />
                    <button
                      type="button"
                      onClick={() => setNumberOfGroups((prev) => Math.min(students.length || 20, prev + 1))}
                      className="w-8 h-8 rounded-r-lg bg-slate-100 border border-slate-300 text-slate-700 hover:bg-slate-200 flex items-center justify-center font-bold"
                    >
                      +
                    </button>
                  </div>
                  <span className="text-xs sm:text-sm text-slate-600 font-medium">組</span>
                </div>
              )}

              {/* Leader check */}
              <label className="flex items-center gap-2 text-xs sm:text-sm text-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={assignLeader}
                  onChange={(e) => setAssignLeader(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="flex items-center gap-1">
                  <Crown className="w-3.5 h-3.5 text-amber-500" />
                  每組隨機指派一位組長
                </span>
              </label>
            </div>

            {/* Quick Preview Info */}
            <div className="text-xs text-slate-500 flex items-center gap-2">
              <span>
                全班共 <strong className="text-slate-800 font-semibold">{students.length}</strong> 人，預計分約{' '}
                <strong className="text-blue-600 font-bold">{estimatedGroupCount}</strong> 組
              </span>
            </div>
          </div>

          {/* Big Action Button */}
          <div className="flex items-center shrink-0">
            <button
              id="generate-groups-btn"
              type="button"
              onClick={handleGenerateGroups}
              disabled={students.length === 0}
              className="w-full sm:w-auto px-8 py-4 text-base sm:text-lg font-extrabold text-white bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 rounded-2xl shadow-lg hover:shadow-blue-500/25 transition-all flex items-center justify-center gap-2 active:scale-95"
            >
              <Shuffle className="w-5 h-5" />
              <span>{groups.length > 0 ? '重新隨機分組' : '開始自動分組'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Manual Move Helper Notice */}
      {movingStudent && (
        <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-center justify-between text-xs sm:text-sm text-amber-900 animate-pulse">
          <div className="flex items-center gap-2">
            <ArrowRightLeft className="w-4 h-4 text-amber-600" />
            <span>
              正在調整學生「<strong>{movingStudent.student.name}</strong>」，請點擊目標小組以移動。
            </span>
          </div>
          <button
            type="button"
            onClick={() => setMovingStudent(null)}
            className="px-2.5 py-1 text-xs bg-white border border-amber-300 rounded-md font-semibold text-amber-800"
          >
            取消調整
          </button>
        </div>
      )}

      {/* Visualized Results Header */}
      {groups.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-1">
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-600" />
              分組成果視覺化 (共 {groups.length} 組)
            </h3>
            <span className="text-xs text-slate-500">點擊學生姓名旁的皇冠可指派組長</span>
          </div>

          {/* Action Toolbar */}
          <div className="flex items-center gap-2">
            <button
              id="copy-groups-btn"
              type="button"
              onClick={handleCopyGroupsText}
              className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg flex items-center gap-1.5 transition-colors shadow-2xs"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? '已複製名單！' : '一鍵複製文字'}</span>
            </button>

            <button
              id="download-groups-csv-btn"
              type="button"
              onClick={handleExportCSV}
              className={`px-3.5 py-1.5 text-xs font-bold rounded-lg flex items-center gap-1.5 transition-all shadow-xs ${
                downloadSuccess
                  ? 'bg-emerald-700 text-white ring-2 ring-emerald-400'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white'
              }`}
              title="下載包含組別、組名、座號、姓名及組長的完整 CSV 試算表檔案"
            >
              {downloadSuccess ? (
                <Check className="w-3.5 h-3.5 text-white" />
              ) : (
                <Download className="w-3.5 h-3.5 text-white" />
              )}
              <span>{downloadSuccess ? '已下載 CSV 檔案！' : '下載分組名單 (CSV)'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Visualized Group Cards Grid */}
      {groups.length === 0 ? (
        <div className="py-16 text-center rounded-3xl border border-dashed border-slate-300 bg-white p-8">
          <Users className="w-12 h-12 text-slate-400 mx-auto mb-3" />
          <h3 className="text-base sm:text-lg font-bold text-slate-800">尚未產生分組</h3>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-md mx-auto">
            {students.length === 0
              ? '請先在上方點擊「名單管理」建立或匯入學生名單。'
              : '設定每組人數或組數後，點擊上方「開始自動分組」按鈕立即分組！'}
          </p>
          {students.length === 0 ? (
            <button
              type="button"
              onClick={onOpenListManager}
              className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
            >
              開啟名單管理
            </button>
          ) : (
            <button
              type="button"
              onClick={handleGenerateGroups}
              className="mt-4 px-6 py-2.5 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl inline-flex items-center gap-2 shadow-xs"
            >
              <Shuffle className="w-4 h-4" />
              立即自動分組
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {groups.map((group, gIdx) => {
            const palette = GROUP_PALETTES[group.colorIndex];
            const isTarget = movingStudent && movingStudent.fromGroupId !== group.id;

            return (
              <motion.div
                key={group.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: gIdx * 0.04 }}
                onClick={() => {
                  if (movingStudent) {
                    handleMoveStudentToGroup(group.id);
                  }
                }}
                className={`rounded-2xl border transition-all overflow-hidden flex flex-col ${palette.card} ${
                  isTarget
                    ? 'ring-2 ring-blue-500 cursor-pointer shadow-md'
                    : 'shadow-2xs'
                }`}
              >
                {/* Group Card Header */}
                <div className={`px-4 py-3 flex items-center justify-between ${palette.header}`}>
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-6 h-6 rounded-md text-xs font-bold flex items-center justify-center ${palette.avatar}`}
                    >
                      {gIdx + 1}
                    </span>
                    <h4 className="font-bold text-sm sm:text-base">{group.name}</h4>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-semibold border ${palette.badge}`}>
                    {group.members.length} 人
                  </span>
                </div>

                {/* Member List */}
                <div className="p-3.5 flex-1 flex flex-col gap-2">
                  {group.members.length === 0 ? (
                    <div className="py-6 text-center text-xs text-slate-400">目前暫無成員</div>
                  ) : (
                    group.members.map((member) => {
                      const isLeader = leaderIds.has(member.id);
                      const isBeingMoved = movingStudent?.student.id === member.id;

                      return (
                        <div
                          key={member.id}
                          className={`flex items-center justify-between p-2 rounded-xl border text-sm transition-all ${
                            isBeingMoved
                              ? 'bg-amber-100 border-amber-300'
                              : isLeader
                              ? 'bg-amber-50/80 border-amber-200 font-semibold'
                              : 'bg-slate-50/70 border-slate-200/80 hover:bg-slate-100'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="w-6 text-xs text-slate-500 font-mono font-medium shrink-0">
                              {member.seatNumber || '--'}
                            </span>
                            <span className="text-slate-900 truncate">{member.name}</span>
                            {isLeader && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-200/80 text-amber-900 font-bold shrink-0 flex items-center gap-0.5">
                                <Crown className="w-3 h-3 text-amber-600" />
                                組長
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            {/* Toggle leader button */}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleToggleLeader(member.id);
                              }}
                              title={isLeader ? '取消組長' : '設為組長'}
                              className={`p-1 rounded-md transition-colors ${
                                isLeader
                                  ? 'text-amber-600 hover:bg-amber-100'
                                  : 'text-slate-400 hover:text-amber-500 hover:bg-slate-200'
                              }`}
                            >
                              <Crown className="w-3.5 h-3.5" />
                            </button>

                            {/* Move student */}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setMovingStudent({
                                  student: member,
                                  fromGroupId: group.id,
                                });
                              }}
                              title="移動至其他組"
                              className="p-1 text-slate-400 hover:text-blue-600 hover:bg-slate-200 rounded-md transition-colors"
                            >
                              <ArrowRightLeft className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {isTarget && (
                  <div className="p-2 bg-blue-50 text-center text-xs font-bold text-blue-600 border-t border-blue-100">
                    點擊此處將學生移至本組
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Bottom Export Bar for easy access on long pages */}
      {groups.length > 0 && (
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-2xs flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <span className="font-semibold text-slate-800">分組摘要：</span>
            <span>
              全班共 {students.length} 人，已分成 {groups.length} 組
              {leaderIds.size > 0 && `，已指派 ${leaderIds.size} 位組長`}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyGroupsText}
              className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg flex items-center gap-1.5 transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? '已複製名單！' : '一鍵複製文字'}</span>
            </button>

            <button
              type="button"
              onClick={handleExportCSV}
              className={`px-4 py-2 text-xs sm:text-sm font-bold rounded-xl flex items-center gap-1.5 transition-all shadow-xs ${
                downloadSuccess
                  ? 'bg-emerald-700 text-white ring-2 ring-emerald-400'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white'
              }`}
            >
              {downloadSuccess ? (
                <Check className="w-4 h-4 text-white" />
              ) : (
                <Download className="w-4 h-4 text-white" />
              )}
              <span>{downloadSuccess ? '已下載 CSV！' : '下載分組結果 (CSV)'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
