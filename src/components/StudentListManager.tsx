import React, { useState, useRef } from 'react';
import {
  Upload,
  FileText,
  Trash2,
  Plus,
  X,
  Check,
  AlertCircle,
  AlertTriangle,
  Download,
  Users,
  Sparkles,
  Search,
  CheckCheck,
  RefreshCw,
} from 'lucide-react';
import { Student } from '../types';
import { parseStudentListText } from '../utils/parser';
import { soundEffects } from '../utils/sound';
import { analyzeDuplicates, deduplicateStudents } from '../utils/duplicateHelper';
import { MockRosterModal } from './MockRosterModal';

interface StudentListManagerProps {
  students: Student[];
  onSaveStudents: (newStudents: Student[]) => void;
  isOpen: boolean;
  onClose: () => void;
}

export const StudentListManager: React.FC<StudentListManagerProps> = ({
  students,
  onSaveStudents,
  isOpen,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'upload' | 'paste' | 'manage'>('manage');
  const [pasteText, setPasteText] = useState('');
  const [newStudentName, setNewStudentName] = useState('');
  const [newStudentSeat, setNewStudentSeat] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [isMockModalOpen, setIsMockModalOpen] = useState(false);

  // Staged CSV preview state before confirming import
  const [csvPreview, setCsvPreview] = useState<{
    fileName: string;
    students: Student[];
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const showStatus = (text: string, type: 'success' | 'error') => {
    setStatusMessage({ text, type });
    setTimeout(() => setStatusMessage(null), 4000);
  };

  // Analyze duplicates in current roster
  const currentDuplicates = analyzeDuplicates(students);

  // Analyze duplicates in staged CSV
  const csvDuplicates = csvPreview ? analyzeDuplicates(csvPreview.students) : null;

  // Real-time analysis for pasted text
  const parsedPaste = pasteText.trim() ? parseStudentListText(pasteText).students : [];
  const pasteDuplicates = parsedPaste.length > 0 ? analyzeDuplicates(parsedPaste) : null;

  // Handle file reading and stage for preview
  const handleFileProcess = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      if (!content) {
        showStatus('檔案讀取失敗或內容為空', 'error');
        return;
      }
      const { students: parsed } = parseStudentListText(content);
      if (parsed.length === 0) {
        showStatus('未能解析出學生姓名，請確認檔案格式', 'error');
        return;
      }

      // Stage for preview
      setCsvPreview({
        fileName: file.name,
        students: parsed,
      });

      const analysis = analyzeDuplicates(parsed);
      soundEffects.playPop();
      if (analysis.hasDuplicates) {
        showStatus(
          `檔案解析成功！共 ${parsed.length} 人，發現 ${analysis.redundantCount} 筆重複姓名，請在預覽區檢視。`,
          'success'
        );
      } else {
        showStatus(`檔案解析成功！共 ${parsed.length} 位學生，無重複姓名。`, 'success');
      }
    };
    reader.onerror = () => {
      showStatus('檔案讀取發生錯誤', 'error');
    };
    reader.readAsText(file, 'utf-8');
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) {
      handleFileProcess(file);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileProcess(file);
      e.target.value = '';
    }
  };

  // Deduplicate staged CSV preview
  const handleDeduplicateCsvPreview = () => {
    if (!csvPreview) return;
    const { deduplicated, removedCount, removedNames } = deduplicateStudents(csvPreview.students);
    setCsvPreview({
      ...csvPreview,
      students: deduplicated,
    });
    soundEffects.playPop();
    showStatus(
      `已一鍵移除 ${removedCount} 筆重複姓名（${Array.from(new Set(removedNames)).join('、')}），現有名單共 ${deduplicated.length} 人！`,
      'success'
    );
  };

  // Confirm CSV import
  const handleConfirmCsvImport = (mode: 'replace' | 'append') => {
    if (!csvPreview || csvPreview.students.length === 0) return;

    if (mode === 'replace') {
      onSaveStudents(csvPreview.students);
      showStatus(`已成功匯入新名單，共 ${csvPreview.students.length} 位學生`, 'success');
    } else {
      const existingNames = new Set(students.map((s) => s.name.trim()));
      const combined = [...students];
      csvPreview.students.forEach((p) => {
        if (!existingNames.has(p.name.trim())) {
          combined.push(p);
        }
      });
      onSaveStudents(combined);
      showStatus(`已追加至現有名單，目前共有 ${combined.length} 位學生`, 'success');
    }

    soundEffects.playPop();
    setCsvPreview(null);
    setActiveTab('manage');
  };

  // Deduplicate pasted text
  const handleDeduplicatePasted = () => {
    if (parsedPaste.length === 0) return;
    const { deduplicated, removedCount, removedNames } = deduplicateStudents(parsedPaste);
    // Regenerate formatted text without duplicates
    const cleanedText = deduplicated
      .map((s) => (s.seatNumber ? `${s.seatNumber} ${s.name}` : s.name))
      .join('\n');
    setPasteText(cleanedText);
    soundEffects.playPop();
    showStatus(
      `已為您移除 ${removedCount} 筆重複姓名（${Array.from(new Set(removedNames)).join('、')}）！`,
      'success'
    );
  };

  // Apply pasted list
  const handleApplyPaste = (mode: 'replace' | 'append') => {
    if (!pasteText.trim()) {
      showStatus('請先輸入或貼上學生名單文字', 'error');
      return;
    }
    const { students: parsed } = parseStudentListText(pasteText);
    if (parsed.length === 0) {
      showStatus('未偵測到有效學生姓名', 'error');
      return;
    }

    if (mode === 'replace') {
      onSaveStudents(parsed);
      showStatus(`已替換為新名單，共 ${parsed.length} 位學生`, 'success');
    } else {
      const existingNames = new Set(students.map((s) => s.name.trim()));
      const combined = [...students];
      parsed.forEach((p) => {
        if (!existingNames.has(p.name.trim())) {
          combined.push(p);
        }
      });
      onSaveStudents(combined);
      showStatus(`已追加名單，現有名單共 ${combined.length} 位學生`, 'success');
    }

    setPasteText('');
    soundEffects.playPop();
    setActiveTab('manage');
  };

  // Deduplicate current active list in Manage tab
  const handleDeduplicateCurrentList = () => {
    if (students.length === 0) return;
    const { deduplicated, removedCount, removedNames } = deduplicateStudents(students);
    if (removedCount === 0) {
      showStatus('名單中無重複姓名', 'success');
      return;
    }
    onSaveStudents(deduplicated);
    soundEffects.playPop();
    showStatus(
      `已一鍵移除 ${removedCount} 筆重複姓名（${Array.from(new Set(removedNames)).join('、')}），現有名單共 ${deduplicated.length} 位學生！`,
      'success'
    );
  };

  const handleAddSingleStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStudentName.trim()) return;

    const nextSeat =
      newStudentSeat.trim() ||
      String(students.length + 1).padStart(2, '0');

    const newStudent: Student = {
      id: `stu_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      name: newStudentName.trim(),
      seatNumber: nextSeat,
    };

    onSaveStudents([...students, newStudent]);
    setNewStudentName('');
    setNewStudentSeat('');
    soundEffects.playPop();
    showStatus(`已新增學生：${newStudent.name}`, 'success');
  };

  const handleDeleteStudent = (id: string) => {
    const updated = students.filter((s) => s.id !== id);
    onSaveStudents(updated);
    soundEffects.playPop();
  };

  const handleClearAll = () => {
    if (students.length === 0) return;
    if (window.confirm('確定要清空所有學生名單嗎？')) {
      onSaveStudents([]);
      soundEffects.playPop();
      showStatus('已清空學生名單', 'success');
    }
  };

  const handleExportCSV = () => {
    if (students.length === 0) {
      showStatus('目前名單中沒有學生可以匯出', 'error');
      return;
    }
    const csvContent =
      '\uFEFF座號,姓名\n' +
      students.map((s) => `"${s.seatNumber || ''}","${s.name}"`).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `班級學生名單_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showStatus('已成功下載 CSV 檔案', 'success');
  };

  const filteredStudents = students.filter(
    (s) =>
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (s.seatNumber && s.seatNumber.includes(searchQuery))
  );

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50 backdrop-blur-xs">
        <div className="bg-white rounded-2xl shadow-xl w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
          {/* Header */}
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/70">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-slate-900">班級學生名單管理</h2>
                <p className="text-xs text-slate-500">
                  目前共 <span className="font-semibold text-blue-600">{students.length}</span> 位學生
                  {currentDuplicates.hasDuplicates && (
                    <span className="ml-2 text-amber-600 font-semibold inline-flex items-center gap-0.5">
                      <AlertTriangle className="w-3 h-3" />
                      含 {currentDuplicates.redundantCount} 筆重複
                    </span>
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                id="open-mock-roster-modal-btn"
                type="button"
                onClick={() => setIsMockModalOpen(true)}
                className="text-xs px-2.5 py-1.5 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-900 flex items-center gap-1.5 transition-colors font-medium"
                title="開啟模擬名單選擇器"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                <span>模擬名單</span>
              </button>

              <button
                id="close-roster-btn"
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Status Toast */}
          {statusMessage && (
            <div
              className={`mx-6 mt-3 px-4 py-2.5 rounded-xl text-xs sm:text-sm flex items-center gap-2 ${
                statusMessage.type === 'success'
                  ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border border-rose-200 text-rose-800'
              }`}
            >
              {statusMessage.type === 'success' ? (
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span className="leading-snug">{statusMessage.text}</span>
            </div>
          )}

          {/* Tab switcher */}
          <div className="px-6 pt-3 flex gap-2 border-b border-slate-100">
            <button
              type="button"
              onClick={() => setActiveTab('manage')}
              className={`pb-2.5 px-3 text-xs sm:text-sm font-medium border-b-2 transition-colors flex items-center gap-1.5 ${
                activeTab === 'manage'
                  ? 'border-blue-600 text-blue-600 font-semibold'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <span>名單檢視與編輯 ({students.length})</span>
              {currentDuplicates.hasDuplicates && (
                <span className="w-2 h-2 rounded-full bg-amber-500" title="有名單重複" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('upload')}
              className={`pb-2.5 px-3 text-xs sm:text-sm font-medium border-b-2 transition-colors flex items-center gap-1.5 ${
                activeTab === 'upload'
                  ? 'border-blue-600 text-blue-600 font-semibold'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <span>上傳 CSV 檔案</span>
              {csvPreview && (
                <span className="px-1.5 py-0.2 bg-blue-100 text-blue-700 text-[10px] rounded-full font-bold">
                  預覽中
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('paste')}
              className={`pb-2.5 px-3 text-xs sm:text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'paste'
                  ? 'border-blue-600 text-blue-600 font-semibold'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              文字直接貼上
            </button>
          </div>

          {/* Modal Body */}
          <div className="p-6 overflow-y-auto flex-1">
            {/* TAB 1: MANAGE LIST */}
            {activeTab === 'manage' && (
              <div className="space-y-4">
                {/* Duplicate Names Alert Banner in Manage List */}
                {currentDuplicates.hasDuplicates && (
                  <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-amber-900">
                    <div className="flex items-start gap-2.5">
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      <div className="text-xs sm:text-sm">
                        <span className="font-bold">名單重複警示：</span>
                        <span>
                          發現 <strong>{currentDuplicates.redundantCount}</strong> 筆重複學生姓名（
                          {Array.from(currentDuplicates.duplicateNames).join('、')}
                          ），可能影響抽籤公平性或分組。
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleDeduplicateCurrentList}
                      className="px-3 py-1.5 text-xs font-semibold bg-amber-600 hover:bg-amber-700 text-white rounded-lg flex items-center justify-center gap-1.5 shrink-0 transition-colors shadow-2xs"
                    >
                      <CheckCheck className="w-3.5 h-3.5" />
                      <span>一鍵移除重複姓名</span>
                    </button>
                  </div>
                )}

                {/* Add Single Student Form */}
                <form
                  onSubmit={handleAddSingleStudent}
                  className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex flex-wrap sm:flex-nowrap items-center gap-2"
                >
                  <input
                    type="text"
                    placeholder="座號 (選填)"
                    value={newStudentSeat}
                    onChange={(e) => setNewStudentSeat(e.target.value)}
                    className="w-24 px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  />
                  <input
                    type="text"
                    placeholder="輸入學生姓名 (例如：王小明)"
                    value={newStudentName}
                    onChange={(e) => setNewStudentName(e.target.value)}
                    className="flex-1 px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                    required
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg flex items-center gap-1.5 transition-colors shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    <span>加入名單</span>
                  </button>
                </form>

                {/* Controls bar */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="relative flex-1 max-w-xs">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      placeholder="搜尋學生姓名或座號..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-9 pr-3 py-1.5 text-xs sm:text-sm bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleExportCSV}
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg flex items-center gap-1.5 transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>匯出 CSV</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleClearAll}
                      disabled={students.length === 0}
                      className="px-3 py-1.5 text-xs font-medium text-rose-600 bg-white border border-rose-200 hover:bg-rose-50 disabled:opacity-40 rounded-lg flex items-center gap-1.5 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>清空名單</span>
                    </button>
                  </div>
                </div>

                {/* Student Items Grid */}
                {students.length === 0 ? (
                  <div className="py-12 text-center rounded-xl border border-dashed border-slate-300 bg-slate-50/50">
                    <Users className="w-10 h-10 text-slate-400 mx-auto mb-2" />
                    <p className="text-sm font-medium text-slate-700">目前尚無學生名單</p>
                    <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                      您可以點擊下方載入模擬名單，或透過上傳 CSV / 文字直接貼上快速建立名單。
                    </p>
                    <button
                      type="button"
                      onClick={() => setIsMockModalOpen(true)}
                      className="mt-4 px-4 py-2 text-xs font-semibold text-amber-900 bg-amber-100 hover:bg-amber-200 rounded-lg inline-flex items-center gap-1.5 transition-colors"
                    >
                      <Sparkles className="w-4 h-4 text-amber-600" />
                      選擇模擬名單體驗
                    </button>
                  </div>
                ) : (
                  <div className="border border-slate-200 rounded-xl overflow-hidden max-h-[340px] overflow-y-auto">
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-1.5 p-2 bg-slate-50/50">
                      {filteredStudents.map((student, idx) => {
                        const isDuplicate = currentDuplicates.duplicateNames.has(student.name.trim());
                        return (
                          <div
                            key={student.id}
                            className={`flex items-center justify-between p-2 rounded-lg border transition-colors group ${
                              isDuplicate
                                ? 'bg-amber-50/80 border-amber-300 text-amber-950'
                                : 'bg-white border-slate-200/80 shadow-2xs hover:border-blue-200'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className={`w-7 h-7 rounded-md text-xs font-semibold flex items-center justify-center shrink-0 ${
                                  isDuplicate
                                    ? 'bg-amber-200 text-amber-800'
                                    : 'bg-slate-100 text-slate-600'
                                }`}
                              >
                                {student.seatNumber || String(idx + 1).padStart(2, '0')}
                              </span>
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="text-sm font-medium text-slate-900 truncate">
                                  {student.name}
                                </span>
                                {isDuplicate && (
                                  <span className="px-1.5 py-0.2 text-[10px] font-bold bg-amber-200 text-amber-900 rounded-md shrink-0">
                                    重複
                                  </span>
                                )}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDeleteStudent(student.id)}
                              className="opacity-40 group-hover:opacity-100 p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-all"
                              title="刪除此筆"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                    {filteredStudents.length === 0 && searchQuery && (
                      <div className="py-8 text-center text-xs text-slate-500">
                        找不到符合「{searchQuery}」的學生
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: UPLOAD CSV (with Live Preview & Duplicate Detection) */}
            {activeTab === 'upload' && (
              <div className="space-y-4">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.txt"
                  className="hidden"
                  onChange={handleFileChange}
                />

                {!csvPreview ? (
                  <>
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragOver(true);
                      }}
                      onDragLeave={() => setDragOver(false)}
                      onDrop={handleDrop}
                      onClick={() => fileInputRef.current?.click()}
                      className={`p-8 text-center rounded-2xl border-2 border-dashed cursor-pointer transition-all ${
                        dragOver
                          ? 'border-blue-500 bg-blue-50/50 scale-[0.99]'
                          : 'border-slate-300 hover:border-blue-400 hover:bg-slate-50/60'
                      }`}
                    >
                      <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-3">
                        <Upload className="w-6 h-6" />
                      </div>
                      <h3 className="text-sm sm:text-base font-semibold text-slate-800">
                        點擊選擇或將 CSV 檔案拖曳至此處
                      </h3>
                      <p className="text-xs text-slate-500 mt-1">
                        支援標準 CSV 與 TXT 格式 (包含座號、姓名兩欄或純姓名)
                      </p>
                      <div className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg">
                        <FileText className="w-4 h-4" />
                        選擇檔案
                      </div>
                    </div>

                    {/* Format description */}
                    <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600 space-y-2">
                      <p className="font-semibold text-slate-800 flex items-center gap-1.5">
                        <AlertCircle className="w-4 h-4 text-blue-600" />
                        CSV 格式建議範例：
                      </p>
                      <div className="font-mono bg-white p-2.5 rounded-lg border border-slate-200 text-slate-700 leading-relaxed overflow-x-auto">
                        座號,姓名<br />
                        01,陳小明<br />
                        02,林小華<br />
                        03,王大頭
                      </div>
                      <p className="text-slate-500">
                        ※ 也支援只有一欄純姓名的 CSV，或由 Excel / Google 試算表直接另存的 CSV。
                      </p>
                    </div>
                  </>
                ) : (
                  /* CSV PREVIEW STAGE */
                  <div className="space-y-4">
                    <div className="p-4 bg-blue-50/60 border border-blue-200 rounded-xl flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
                          <FileText className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-xs text-slate-500">檔案名稱：</p>
                          <p className="text-sm font-bold text-slate-800">{csvPreview.fileName}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium px-2.5 py-1 bg-white border border-blue-200 rounded-lg text-blue-700">
                          解析出 <strong>{csvPreview.students.length}</strong> 位學生
                        </span>
                        <button
                          type="button"
                          onClick={() => setCsvPreview(null)}
                          className="px-2.5 py-1 text-xs text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-100 rounded-lg border border-slate-200 flex items-center gap-1"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>重選檔案</span>
                        </button>
                      </div>
                    </div>

                    {/* Duplicate Warning in CSV Preview */}
                    {csvDuplicates && csvDuplicates.hasDuplicates && (
                      <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-start gap-2.5">
                          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                          <div className="text-xs sm:text-sm text-amber-900">
                            <p className="font-bold">
                              在預覽名單中發現 {csvDuplicates.redundantCount} 筆重複學生姓名！
                            </p>
                            <p className="text-xs text-amber-700 mt-0.5">
                              重複學生包含：{Array.from(csvDuplicates.duplicateNames).join('、')}
                              （已在下方名單以黃色標籤醒目標記）
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          id="csv-deduplicate-btn"
                          onClick={handleDeduplicateCsvPreview}
                          className="px-3.5 py-2 text-xs sm:text-sm font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-xl flex items-center justify-center gap-1.5 transition-colors shadow-xs shrink-0"
                        >
                          <CheckCheck className="w-4 h-4" />
                          <span>一鍵移除重複姓名 (保留首筆)</span>
                        </button>
                      </div>
                    )}

                    {/* Preview Roster Grid */}
                    <div className="border border-slate-200 rounded-xl overflow-hidden">
                      <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs font-semibold text-slate-700">
                        <span>預覽名單列表 ({csvPreview.students.length} 人)</span>
                        {csvDuplicates && !csvDuplicates.hasDuplicates && (
                          <span className="text-emerald-600 flex items-center gap-1">
                            <Check className="w-3.5 h-3.5" />
                            姓名皆無重複
                          </span>
                        )}
                      </div>
                      <div className="p-2 max-h-[250px] overflow-y-auto grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-1.5 bg-slate-50/30">
                        {csvPreview.students.map((student, idx) => {
                          const isDup = csvDuplicates?.duplicateNames.has(student.name.trim());
                          return (
                            <div
                              key={idx}
                              className={`p-2 rounded-lg border text-xs flex items-center justify-between gap-1.5 ${
                                isDup
                                  ? 'bg-amber-100/70 border-amber-300 text-amber-900'
                                  : 'bg-white border-slate-200 text-slate-800'
                              }`}
                            >
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="font-mono text-slate-500 font-semibold shrink-0">
                                  {student.seatNumber || String(idx + 1).padStart(2, '0')}
                                </span>
                                <span className="font-medium truncate">{student.name}</span>
                              </div>
                              {isDup && (
                                <span className="px-1.5 py-0.2 text-[10px] font-bold bg-amber-200 text-amber-900 rounded-md shrink-0">
                                  ⚠️ 重複姓名
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Confirm Import Actions */}
                    <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => handleConfirmCsvImport('append')}
                        className="px-4 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors"
                      >
                        追加至現有名單
                      </button>
                      <button
                        type="button"
                        onClick={() => handleConfirmCsvImport('replace')}
                        className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors shadow-2xs"
                      >
                        確認替換為此名單 ({csvPreview.students.length} 人)
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: PASTE TEXT (with Real-time Preview & Duplicate Tagging) */}
            {activeTab === 'paste' && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    貼上學生名單文字 (支援每行一人、逗號分隔、或由 Excel 複製的整欄)
                  </label>
                  <textarea
                    rows={6}
                    placeholder={`例如：\n陳小明\n林小美\n張家豪\n04 李雨萱\n05 黃柏翰`}
                    value={pasteText}
                    onChange={(e) => setPasteText(e.target.value)}
                    className="w-full p-3 font-mono text-sm bg-white border border-slate-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-blue-500 leading-relaxed"
                  />
                </div>

                {/* Duplicate alert for pasted text */}
                {pasteDuplicates && pasteDuplicates.hasDuplicates && (
                  <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-2 text-xs sm:text-sm text-amber-900">
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold">預覽名單重複警示：</span>
                        <span>
                          貼上內容中發現 <strong>{pasteDuplicates.redundantCount}</strong> 筆重複姓名（
                          {Array.from(pasteDuplicates.duplicateNames).join('、')}）！
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      id="paste-deduplicate-btn"
                      onClick={handleDeduplicatePasted}
                      className="px-3 py-1.5 text-xs font-semibold bg-amber-600 hover:bg-amber-700 text-white rounded-lg flex items-center justify-center gap-1.5 shrink-0 transition-colors shadow-2xs"
                    >
                      <CheckCheck className="w-3.5 h-3.5" />
                      <span>一鍵移除重複姓名</span>
                    </button>
                  </div>
                )}

                {/* Live Preview of parsed pasted students */}
                {parsedPaste.length > 0 && (
                  <div className="border border-slate-200 rounded-xl overflow-hidden">
                    <div className="px-3.5 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs text-slate-700 font-semibold">
                      <span>預覽名單 ({parsedPaste.length} 位學生)</span>
                      {pasteDuplicates && !pasteDuplicates.hasDuplicates && (
                        <span className="text-emerald-600 flex items-center gap-1 text-[11px]">
                          <Check className="w-3.5 h-3.5" />
                          姓名皆無重複
                        </span>
                      )}
                    </div>
                    <div className="p-2.5 max-h-[160px] overflow-y-auto flex flex-wrap gap-1.5 bg-white">
                      {parsedPaste.map((p, idx) => {
                        const isDup = pasteDuplicates?.duplicateNames.has(p.name.trim());
                        return (
                          <span
                            key={idx}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs ${
                              isDup
                                ? 'bg-amber-100 border border-amber-300 text-amber-950 font-semibold'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            <span>{p.name}</span>
                            {isDup && (
                              <span className="text-[10px] px-1 py-0.2 bg-amber-200 text-amber-900 rounded-xs">
                                ⚠️ 重複
                              </span>
                            )}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => handleApplyPaste('append')}
                    disabled={parsedPaste.length === 0}
                    className="px-4 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors disabled:opacity-40"
                  >
                    追加至現有名單
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApplyPaste('replace')}
                    disabled={parsedPaste.length === 0}
                    className="px-4 py-2 text-xs sm:text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-40"
                  >
                    完全替換為此名單 ({parsedPaste.length} 人)
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="px-6 py-3 border-t border-slate-200 bg-slate-50/70 flex items-center justify-between">
            <span className="text-xs text-slate-500">
              名單會自動暫存於瀏覽器中，下次開啟依然保留
            </span>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs sm:text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors"
            >
              完成並返回
            </button>
          </div>
        </div>
      </div>

      {/* Mock Roster Selection Modal */}
      <MockRosterModal
        isOpen={isMockModalOpen}
        onClose={() => setIsMockModalOpen(false)}
        onSelectRoster={(newStudents, rosterTitle) => {
          onSaveStudents(newStudents);
          showStatus(`已成功載入「${rosterTitle}」，共 ${newStudents.length} 位學生！`, 'success');
          setActiveTab('manage');
        }}
      />
    </>
  );
};
