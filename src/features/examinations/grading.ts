export interface GradeComputation {
  percentage: number;
  grade: string;
  gradePoint: number;
  passed: boolean;
}

/**
 * Standard Bangladesh school 5.00 GPA grading scale.
 */
export function computeSubjectGrade(
  obtained: number,
  fullMarks: number,
  passMarks: number,
  isAbsent = false,
): GradeComputation {
  if (isAbsent || fullMarks <= 0) {
    return { percentage: 0, grade: "F", gradePoint: 0, passed: false };
  }

  const pct = Math.max(0, Math.min(100, (obtained / fullMarks) * 100));
  if (obtained < passMarks) {
    return {
      percentage: Number(pct.toFixed(1)),
      grade: "F",
      gradePoint: 0,
      passed: false,
    };
  }

  if (pct >= 80) return { percentage: Number(pct.toFixed(1)), grade: "A+", gradePoint: 5.0, passed: true };
  if (pct >= 70) return { percentage: Number(pct.toFixed(1)), grade: "A", gradePoint: 4.0, passed: true };
  if (pct >= 60) return { percentage: Number(pct.toFixed(1)), grade: "A-", gradePoint: 3.5, passed: true };
  if (pct >= 50) return { percentage: Number(pct.toFixed(1)), grade: "B", gradePoint: 3.0, passed: true };
  if (pct >= 40) return { percentage: Number(pct.toFixed(1)), grade: "C", gradePoint: 2.0, passed: true };
  return { percentage: Number(pct.toFixed(1)), grade: "D", gradePoint: 1.0, passed: true };
}

export function gradeFromGpa(gpa: number, anyFailed: boolean): string {
  if (anyFailed) return "F";
  if (gpa >= 5.0) return "A+";
  if (gpa >= 4.0) return "A";
  if (gpa >= 3.5) return "A-";
  if (gpa >= 3.0) return "B";
  if (gpa >= 2.0) return "C";
  if (gpa >= 1.0) return "D";
  return "F";
}
