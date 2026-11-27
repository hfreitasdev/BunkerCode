import { Link } from "react-router";
import { LessonIndex } from "./LessonIndex";
import { lessonPath, type Lesson } from "./api";

export function LessonNavigation({
  lesson,
  nextRecommended,
}: {
  lesson: Lesson;
  nextRecommended: boolean;
}) {
  const position =
    lesson.course.lessons.findIndex((entry) => entry.slug === lesson.slug) + 1;
  const total = lesson.course.lessons.length;
  return (
    <div className="lesson-navigation-bar">
      <nav className="workspace-navigation" aria-label="Navegação entre lições">
        <LessonIndex course={lesson.course} slug={lesson.slug} />
        <div className="lesson-nav-neighbors">
          <span
            className="lesson-nav-position"
            aria-label={`Lição ${position} de ${total}`}
          >
            {String(position).padStart(2, "0")}/{String(total).padStart(2, "0")}
          </span>
          {(
            [
              [-1, lesson.previous],
              [1, lesson.next],
            ] as const
          ).map(([direction, neighbor]) => {
            const label = direction < 0 ? "Voltar" : "Próxima";
            return neighbor ? (
              <Link
                key={direction}
                className={
                  direction > 0 && nextRecommended
                    ? "lesson-next-recommended"
                    : undefined
                }
                title={neighbor.title}
                to={lessonPath(lesson.course.id, neighbor.slug)}
              >
                {label}
              </Link>
            ) : (
              <button key={direction} type="button" disabled>
                {label}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
