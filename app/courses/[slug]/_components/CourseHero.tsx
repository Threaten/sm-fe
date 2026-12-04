import { CmsImage } from "@/components/CmsImage";
import Link from "next/link";
import { CoursePrice } from "@/components/CoursePrice";
import type { Course, CoursesPage } from "@/lib/types";

export function CourseHero({
  course,
  number,
  labels,
}: {
  course: Course;
  number: number;
  labels: CoursesPage["detail"];
}) {
  return (
    <section className="course-hero">
      <div className="course-hero-copy">
        <nav className="crumb">
          <Link href="/courses">{labels.backLabel}</Link>
          <span className="course-hero-number">{String(number).padStart(2, "0")}</span>
        </nav>
        <p className="label">{course.level}</p>
        <h1>{course.title}</h1>
        <p className="course-hero-summary">{course.summary}</p>
        <dl className="spec spec-inverse">
          <div>
            <dt>{labels.durationLabel}</dt>
            <dd>{course.duration}</dd>
          </div>
          <div>
            <dt>{labels.tuitionLabel}</dt>
            <dd>
              <CoursePrice
                  price={course.price}
                  promotionPrice={course.promotionPrice}
                  promotionEndsAt={course.promotionEndsAt}
                  labels={labels}
                />
            </dd>
          </div>
          <div>
            <dt>{labels.classSizeLabel}</dt>
            <dd>{course.classSize}</dd>
          </div>
        </dl>
        <Link className="button-solid" href={`/contact-us?course=${course.slug}`}>
          {labels.reserveLabel}
        </Link>
      </div>
      <figure className="course-hero-image">
        <CmsImage image={course.image} sizes="(max-width: 820px) 100vw, 50vw" priority />
        <figcaption>{course.imageCaption}</figcaption>
      </figure>
    </section>
  );
}
