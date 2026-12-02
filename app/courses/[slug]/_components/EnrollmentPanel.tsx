import Link from "next/link";
import { CoursePrice } from "@/components/CoursePrice";
import type { Course, CoursesPage } from "@/lib/types";

/** The closing call to action of a course page: when, where, how long, how much. */
export function EnrollmentPanel({ course, labels }: { course: Course; labels: CoursesPage["detail"] }) {
  const scheduleLines = course.schedule
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  return (
    <section className="enroll">
      <div className="enroll-intake">
        <p className="label">{labels.intakeLabel}</p>
        <h2>{course.nextIntake}</h2>
      </div>
      <div className="enroll-offer">
        <CoursePrice
          variant="offer"
          price={course.price}
          promotionPrice={course.promotionPrice}
          promotionEndsAt={course.promotionEndsAt}
          labels={labels}
        />
        <Link className="button-solid" href={`/contact-us?course=${course.slug}`}>
          {labels.reserveLabel}
        </Link>
      </div>
      <dl className="enroll-facts">
        <div className="enroll-fact-schedule">
          <dt>{labels.scheduleLabel}</dt>
          {scheduleLines.map((line) => (
            <dd key={line}>{line}</dd>
          ))}
        </div>
        <div>
          <dt>{labels.locationLabel}</dt>
          <dd>{course.location}</dd>
        </div>
        <div>
          <dt>{labels.durationLabel}</dt>
          <dd>{course.duration}</dd>
        </div>
        <div>
          <dt>{labels.classSizeLabel}</dt>
          <dd>{course.classSize}</dd>
        </div>
      </dl>
    </section>
  );
}
