import React from "react";
import { Star } from "lucide-react";
import { Course } from "../../types/course.types";
import { Badge } from "../ui/Badge";
import { currentCourseOffer, timeUntil } from "./courseOffer";

/**
 * Featured star and limited-time offer state of a course, for course lists.
 * Renders a dash when the course is neither featured nor on offer.
 */
export function CoursePromotionBadges({ course }: { course: Course }) {
  const offer = currentCourseOffer(course);

  if (!course.isFeatured && !offer) {
    return <span className="text-slate-300 dark:text-slate-600">—</span>;
  }

  return (
    <div className="flex flex-col items-start gap-1">
      {course.isFeatured && (
        <Badge variant="warning" size="sm">
          <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
          Featured
        </Badge>
      )}
      {offer?.status === "RUNNING" && (
        <Badge variant="danger" size="sm" dot>
          Offer · ends in {timeUntil(offer.endsAt)}
        </Badge>
      )}
      {offer?.status === "SCHEDULED" && (
        <Badge variant="info" size="sm">
          Offer · starts in {timeUntil(offer.startsAt)}
        </Badge>
      )}
    </div>
  );
}
