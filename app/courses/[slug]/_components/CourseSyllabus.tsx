import { TextBlocks } from "@/components/TextBlocks";
import type { Course, CoursesPage } from "@/lib/types";

/**
 * Stages ("Giai đoạn 1 · Khám phá nghề & Xây dựng nền tảng") with their lessons ("Buổi 1 · Nhập môn nghề
 * Bartender") under them. A stage without label or title shows its lessons only. Lessons without a label are
 * numbered 01, 02… across the whole course.
 */
export function CourseSyllabus({ course, labels }: { course: Course; labels: CoursesPage["detail"] }) {
  const stages = course.syllabus;
  if (!stages.length) return null;
  const staged = stages.some((stage) => stage.label || stage.title);
  const Heading = staged ? "h4" : "h3";
  // Custom labels ("Buổi 1") can be any length, so they sit above the title instead of in the number column.
  const labelled = stages.some((stage) => stage.lessons.some((lesson) => lesson.label?.trim()));
  // Where each stage's numbering starts, so 01, 02… run on across stages.
  const starts = stages.map((_, i) => stages.slice(0, i).reduce((sum, stage) => sum + stage.lessons.length, 0));

  return (
    <section className="syllabus">
      <div className="syllabus-intro">
        <p className="label">{labels.syllabusEyebrow}</p>
        <h2>{labels.syllabusTitle}</h2>
        <p>{labels.syllabusCopy}</p>
      </div>
      <div className="syllabus-parts">
        {stages.map((stage, stageIndex) => (
          <div key={`${stageIndex}-${stage.label ?? ""}-${stage.title ?? ""}`} className="syllabus-part">
            {(stage.label || stage.title) && (
              <header className="syllabus-part-head">
                {stage.label && <p className="syllabus-part-label">{stage.label}</p>}
                {stage.title && <h3 className="syllabus-part-title">{stage.title}</h3>}
              </header>
            )}
            <div className={labelled ? "accordion accordion-labelled" : "accordion"}>
              {stage.lessons.map((lesson, lessonIndex) => {
                const index = starts[stageIndex] + lessonIndex;
                const tag = <span>{lesson.label?.trim() || String(index + 1).padStart(2, "0")}</span>;
                // A lesson only opens when it has something more to say.
                return lesson.description ? (
                  <details key={`${index}-${lesson.title}`} open={index === 0}>
                    <summary>
                      {tag}
                      <Heading>{lesson.title}</Heading>
                    </summary>
                    <TextBlocks className="accordion-body" text={lesson.description} />
                  </details>
                ) : (
                  <div key={`${index}-${lesson.title}`} className="accordion-row">
                    {tag}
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
