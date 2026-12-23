import { queryOptions } from "@tanstack/react-query";
import type { LiveCourseRegistration } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";

export const PROGRAM_REGISTRATION_ROUTE = "/programs/:slug/inscripcion";

export function getProgramRegistrationPath(slug: string) {
  return PROGRAM_REGISTRATION_ROUTE.replace(":slug", () => encodeURIComponent(slug));
}

export function liveProgramRegistrationsKey(userId?: number, programId?: number) {
  return ["/api/live-course-registrations", userId, programId] as const;
}

export function liveProgramRegistrationsOptions(userId?: number, programId?: number) {
  return queryOptions({
    queryKey: liveProgramRegistrationsKey(userId, programId),
    enabled: userId != null && programId != null,
    queryFn: async () => {
      if (userId == null || programId == null) return [];
      const res = await apiRequest("GET", `/api/live-course-registrations?userId=${userId}&courseId=${programId}`);
      const registrations: LiveCourseRegistration[] = await res.json();
      return registrations.filter((registration) => registration.courseId === programId);
    },
    staleTime: 0,
    refetchOnMount: true,
  });
}
