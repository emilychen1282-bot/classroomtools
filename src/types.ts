export interface Student {
  id: string;
  name: string;
  seatNumber?: string;
}

export type DrawMode = 'allow_repeat' | 'no_repeat';

export interface DrawHistoryRecord {
  id: string;
  studentId: string;
  studentName: string;
  seatNumber?: string;
  timestamp: number;
}

export interface StudentGroup {
  id: string;
  name: string;
  colorIndex: number;
  members: Student[];
}

export type ActiveTab = 'picker' | 'grouping' | 'list_manager';

export type GroupingStrategy = 'members_per_group' | 'number_of_groups';

export interface MockRoster {
  id: string;
  title: string;
  description: string;
  badge: string;
  students: { seatNumber: string; name: string }[];
  highlightDuplicates?: boolean;
}
