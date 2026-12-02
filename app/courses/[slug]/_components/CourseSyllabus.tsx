import { TextBlocks } from "@/components/TextBlocks";
import type { Course, CoursesPage } from "@/lib/types";

type Lesson = Course["syllabus"][number];

/**
 * Lessons grouped by section. A lesson with a section title starts a new section; the lessons after it
 * belong to it until the next one. Lessons before any section title have no heading.
 */
function groupLessons(syllabus: Lesson[]) {
  const groups: { title: string | null; lessons: { lesson: Lesson; index: number }[] }[] = [];
  syllabus.forEach((lesson, index) => {
    const title = lesson.section?.trim() || null;
    if (title || !groups.length) groups.push({ title, lessons: [] });
    groups[groups.length - 1].lessons.push({ lesson, index });
  });
  return groups;
}

export function CourseSyllabus({ course, labels }: { course: Course; labels: CoursesPage["detail"] }) {
  if (!course.syllabus.length) return null;
  const groups = groupLessons(course.syllabus);
  const sectioned = groups.some((group) => group.title);
  const Heading = sectioned ? "h4" : "h3";
  // Custom labels ("Buổi 1") can be any length, so they sit above the title instead of in the number column.
  const labelled = course.syllabus.some((lesson) => lesson.label?.trim());

  return (
    <section className="syllabus">
      <div className="syllabus-intro">
        <p className="label">{labels.syllabusEyebrow}</p>
        <h2>{labels.syllabusTitle}</h2>
        <p>{labels.syllabusCopy}</p>
      </div>
      <div className="syllabus-parts">
        {groups.map((group, groupIndex) => (
          <div key={`${groupIndex}-${group.title ?? ""}`} className="syllabus-part">
            {group.title && <h3 className="syllabus-part-title">{group.title}</h3>}
            <div className={labelled ? "accordion accordion-labelled" : "accordion"}>
              {group.lessons.map(({ lesson, index }) => {
                const number = <span>{lesson.label?.trim() || String(index + 1).padStart(2, "0")}</span>;
                // A lesson only opens when it has something more to say.
                return lesson.description ? (
                  <details key={`${index}-${lesson.title}`} open={index === 0}>
                    <summary>
                      {number}
                      <Heading>{lesson.title}</Heading>
                    </summary>
                    <TextBlocks className="accordion-body" text={lesson.description} />
                  </details>
                ) : (
                  <div key={`${index}-${lesson.title}`} className="accordion-row">
                    {number}
                    <Heading>{lesson.title}</Heading>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
