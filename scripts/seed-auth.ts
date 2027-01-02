import { bank, lessons, questions } from "../content"
import { writeFileSync } from "node:fs"
import { normal, plain } from "../src/model"
const quote = (s: string) => "'" + s.replaceAll("'", "''") + "'"
const core = new Set(lessons.flatMap((l) => questions(l).map((q) => q.id)))
const rows = bank.map((q) => {
  const answers = [
    ...new Set(
      q.answer
        .split("|")
        .flatMap((a) => (q.options || q.kind === "Ghép cặp" ? [normal(a)] : [normal(a), plain(a)])),
    ),
  ]
  return (
    "(" +
    [
      quote(q.id),
      quote(q.lesson.id),
      quote(q.lesson.level),
      q.lesson.chapter,
      core.has(q.id),
      quote(q.skill),
      "array[" + answers.map(quote).join(",") + "]",
    ].join(",") +
    ")"
  )
})
writeFileSync(
  "supabase/migrations/003_catalog.sql",
  "-- Generated from the shared question bank.\ninsert into public.bf_catalog(id,lesson,level,chapter,core,skill,solutions) values\n" +
    rows.join(",\n") +
    "\non conflict(id) do update set solutions=excluded.solutions,lesson=excluded.lesson,level=excluded.level,chapter=excluded.chapter,core=excluded.core,skill=excluded.skill;\n",
)
