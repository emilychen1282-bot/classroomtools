import { Student } from '../types';

/**
 * Parses raw text input (from paste or CSV content) into an array of Student objects.
 */
export function parseStudentListText(rawText: string): { students: Student[]; error?: string } {
  if (!rawText || !rawText.trim()) {
    return { students: [] };
  }

  // Split into lines
  const lines = rawText.split(/\r\n|\r|\n/);
  const result: Student[] = [];
  const seenNames = new Set<string>();

  // Determine if there is a header row (e.g., contains '姓名', 'name', '座號', 'student', 'id')
  let startIndex = 0;
  if (lines.length > 0) {
    const firstLineLower = lines[0].toLowerCase();
    if (
      firstLineLower.includes('姓名') ||
      firstLineLower.includes('name') ||
      firstLineLower.includes('座號') ||
      firstLineLower.includes('學生')
    ) {
      startIndex = 1;
    }
  }

  for (let i = startIndex; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    // Check if line is CSV/TSV or separated by commas/tabs
    let name = '';
    let seatNumber: string | undefined = undefined;

    if (line.includes('\t') || line.includes(',') || line.includes('，') || line.includes(';')) {
      // Split by delimiters
      const tokens = line.split(/[\t,，;]+/).map(t => t.trim().replace(/^["']|["']$/g, '')).filter(Boolean);
      
      if (tokens.length === 1) {
        name = tokens[0];
      } else if (tokens.length >= 2) {
        // If first token is a number or seat number, second is name
        if (/^\d+$/.test(tokens[0])) {
          seatNumber = tokens[0];
          name = tokens[1];
        } else if (/^\d+$/.test(tokens[1])) {
          name = tokens[0];
          seatNumber = tokens[1];
        } else {
          // Assume tokens[0] is name if it looks like a name
          name = tokens[0];
        }
      }
    } else {
      // Line without obvious delimiter: might be "1. 陳小明" or "01 陳小明" or "王大明"
      const matchNumbered = line.match(/^(\d+)[.、\s\-\_]+(.+)$/);
      if (matchNumbered) {
        seatNumber = matchNumbered[1];
        name = matchNumbered[2].trim();
      } else {
        name = line;
      }
    }

    // Clean up name
    name = name.trim();
    // Filter out common header leftovers
    if (name === '姓名' || name === 'Name' || name === 'name' || !name) {
      continue;
    }

    // Generate unique ID
    const studentId = `stu_${Date.now()}_${Math.random().toString(36).substring(2, 7)}_${result.length + 1}`;
    result.push({
      id: studentId,
      name,
      seatNumber: seatNumber || String(result.length + 1).padStart(2, '0'),
    });
  }

  return { students: result };
}

/**
 * Standard sample class data for immediate testing
 */
export const SAMPLE_STUDENTS: Omit<Student, 'id'>[] = [
  { seatNumber: '01', name: '陳冠宇' },
  { seatNumber: '02', name: '林子晴' },
  { seatNumber: '03', name: '張家豪' },
  { seatNumber: '04', name: '李雨萱' },
  { seatNumber: '05', name: '黃柏翰' },
  { seatNumber: '06', name: '吳品妍' },
  { seatNumber: '07', name: '劉宇廷' },
  { seatNumber: '08', name: '蔡詠晴' },
  { seatNumber: '09', name: '楊承恩' },
  { seatNumber: '10', name: '許庭瑋' },
  { seatNumber: '11', name: '鄭雅筑' },
  { seatNumber: '12', name: '謝宗翰' },
  { seatNumber: '13', name: '洪晨恩' },
  { seatNumber: '14', name: '郭宥辰' },
  { seatNumber: '15', name: '邱詩涵' },
  { seatNumber: '16', name: '曾子齊' },
  { seatNumber: '17', name: '賴宣佑' },
  { seatNumber: '18', name: '廖若晴' },
  { seatNumber: '19', name: '徐敬程' },
  { seatNumber: '20', name: '周采穎' },
  { seatNumber: '21', name: '葉書帆' },
  { seatNumber: '22', name: '蘇若希' },
  { seatNumber: '23', name: '莊凱文' },
  { seatNumber: '24', name: '江品萱' },
  { seatNumber: '25', name: '潘宥廷' },
];

export function getSampleStudents(): Student[] {
  return SAMPLE_STUDENTS.map((s, idx) => ({
    id: `sample_${idx + 1}`,
    ...s,
  }));
}
