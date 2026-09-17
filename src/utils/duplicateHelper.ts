import { Student } from '../types';

export interface DuplicateAnalysis {
  hasDuplicates: boolean;
  duplicateNames: Set<string>;
  duplicateDetails: { name: string; count: number; indices: number[] }[];
  redundantCount: number; // total count of items that would be removed
}

/**
 * Analyzes a list of students to identify all duplicate names.
 */
export function analyzeDuplicates(students: Student[]): DuplicateAnalysis {
  const nameCounts = new Map<string, { count: number; indices: number[] }>();

  students.forEach((student, index) => {
    const normalizedName = student.name.trim();
    if (!normalizedName) return;

    if (!nameCounts.has(normalizedName)) {
      nameCounts.set(normalizedName, { count: 0, indices: [] });
    }
    const record = nameCounts.get(normalizedName)!;
    record.count += 1;
    record.indices.push(index);
  });

  const duplicateDetails: { name: string; count: number; indices: number[] }[] = [];
  const duplicateNames = new Set<string>();
  let redundantCount = 0;

  nameCounts.forEach((record, name) => {
    if (record.count > 1) {
      duplicateNames.add(name);
      duplicateDetails.push({
        name,
        count: record.count,
        indices: record.indices,
      });
      redundantCount += record.count - 1;
    }
  });

  return {
    hasDuplicates: duplicateNames.size > 0,
    duplicateNames,
    duplicateDetails,
    redundantCount,
  };
}

/**
 * Removes duplicate students, keeping the first occurrence of each unique name.
 */
export function deduplicateStudents(students: Student[]): {
  deduplicated: Student[];
  removedCount: number;
  removedNames: string[];
} {
  const seenNames = new Set<string>();
  const deduplicated: Student[] = [];
  const removedNames: string[] = [];

  students.forEach((student) => {
    const normalized = student.name.trim();
    if (!normalized) return;

    if (!seenNames.has(normalized)) {
      seenNames.add(normalized);
      deduplicated.push(student);
    } else {
      removedNames.push(normalized);
    }
  });

  return {
    deduplicated,
    removedCount: students.length - deduplicated.length,
    removedNames,
  };
}
