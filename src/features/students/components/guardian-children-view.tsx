"use client";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useLanguage } from "@/lib/i18n/language-provider";
import type {
  EnrollmentStatus,
  StudentStatus,
} from "../../../../prisma/generated/client/client";

interface GuardianChildrenViewProps {
  childrenList: {
    relationship: string;
    student: {
      id: string;
      studentCode: string;
      fullName: string;
      status: StudentStatus;
      enrollments: {
        id: string;
        rollNumber: number;
        status: EnrollmentStatus;
        academicYear: { name: string };
        class: { name: string };
      }[];
    };
  }[];
}

export function GuardianChildrenView({
  childrenList,
}: GuardianChildrenViewProps) {
  const { t } = useLanguage();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-medium text-foreground">
          {t.modules.guardianPortal.childrenTitle}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {t.modules.guardianPortal.childrenSubtitle}
        </p>
      </div>

      {childrenList.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            {t.modules.guardianPortal.noLinkedChildren}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {childrenList.map(({ relationship, student }) => {
            const latest = student.enrollments[0];
            return (
              <Card key={student.id}>
                <CardHeader className="flex flex-row items-start justify-between gap-3">
                  <div>
                    <CardTitle className="font-serif text-2xl font-medium">
                      {student.fullName}
                    </CardTitle>
                    <CardDescription className="mt-1">
                      <span className="font-mono font-semibold text-primary">
                        {student.studentCode}
                      </span>{" "}
                      • {relationship}
                    </CardDescription>
                  </div>
                  <Badge
                    variant={student.status === "ACTIVE" ? "success" : "indigo"}
                  >
                    {student.status}
                  </Badge>
                </CardHeader>

                <CardContent className="space-y-4">
                  {latest && (
                    <div className="flex flex-wrap gap-3 rounded-xl border border-border bg-surface/60 px-4 py-3 text-sm">
                      <span>
                        <strong>{t.modules.students.className}:</strong>{" "}
                        {latest.class.name}
                      </span>
                      <span>
                        <strong>{t.modules.students.rollNumber}:</strong> #
                        {latest.rollNumber}
                      </span>
                      <span>
                        <strong>{t.modules.students.academicYear}:</strong>{" "}
                        {latest.academicYear.name}
                      </span>
                    </div>
                  )}

                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {t.modules.students.enrollmentHistory}
                    </p>
                    <ul className="space-y-1.5 text-sm">
                      {student.enrollments.map((enrollment) => (
                        <li
                          key={enrollment.id}
                          className="flex items-center justify-between rounded-lg border border-border/70 px-3 py-2"
                        >
                          <span>
                            {enrollment.academicYear.name} —{" "}
                            {enrollment.class.name} (Roll #
                            {enrollment.rollNumber})
                          </span>
                          <Badge variant="secondary">{enrollment.status}</Badge>
                        </li>
                      ))}
                    </ul>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
