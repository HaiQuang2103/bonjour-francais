import { extra } from "./expansion"
import { drills } from "./drills"
import { practice } from "./practice"
import { readings } from "./reading"
import { exampleFor } from "./examples"
import { levels, type Card } from "../src/model"
import { a0 } from "./a0"
import { upper } from "./upper"
function pairs(s: string) {
  return s.split(";").map((t) => {
    const [fr, vi] = t.split("=")
    return { fr, vi }
  })
}
export function parse(data: string, level: string) {
  return data
    .trim()
    .split("\n")
    .filter(Boolean)
    .map((row, i) => {
      const [
        id,
        title,
        fr,
        goal,
        rule,
        formula,
        tip,
        words,
        dialogue,
        prompt,
        options,
        why,
        fill,
        answer,
        because,
        task,
      ] = row.trim().split("~")
      const lines = pairs(dialogue)
      const cards: Card[] = pairs(words).map((c, i) => {
        return { ...c, level, topic: title, ...exampleFor(id, i, c.fr), ...details[c.fr] }
      })
      return {
        id,
        title,
        fr,
        goal,
        rule,
        formula,
        tip,
        lines,
        cards,
        prompt,
        options: options.split("/"),
        why,
        fill,
        answer,
        because,
        task,
        level,
        chapter: Math.floor(i / 5) + 1,
        no: i + 1,
      }
    })
}
const details: Record<string, Partial<Card>> = {
  "la maison": {
    ipa: "/mɛ.zɔ̃/",
    plural: "les maisons",
    example: "J’habite dans une maison.",
    translation: "Tôi sống trong một ngôi nhà.",
  },
  "le chat": { ipa: "/ʃa/", plural: "les chats" },
  "le pain": { ipa: "/pɛ̃/", plural: "les pains" },
  "la rue": { ipa: "/ʁy/", plural: "les rues" },
  "le livre": { ipa: "/livʁ/", plural: "les livres" },
}
export const course: Record<string, ReturnType<typeof parse>> = Object.fromEntries(
  levels.map((l) => [
    l,
    parse(
      [
        l === "A0" ? a0 : upper[l] || "",
        ...extra.filter((x) => x.level === l).map((x) => x.lesson),
      ].join("\n"),
      l,
    ),
  ]),
)
export const lessons = Object.values(course).flat()
export type Unit = (typeof lessons)[number]
export const allCards = lessons.flatMap((l) => l.cards)
export type Question = {
  id: string
  lesson: Unit
  kind: string
  prompt: string
  options?: string[]
  answer: string
  why: string
  sound?: string
  skill: string
}
export function shuffle<T>(items: T[]) {
  const a = items.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const k = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[k]] = [a[k], a[i]]
  }
  return a
}
export function questions(l: Unit): Question[] {
  const base = { lesson: l, skill: "Ngữ pháp" },
    [a, b] = l.lines
  return [
    {
      ...base,
      id: l.id + "-mc",
      kind: "Chọn đáp án",
      prompt: l.prompt,
      options: l.options,
      answer: l.options[0],
      why: l.why,
    },
    {
      ...base,
      id: l.id + "-word",
      skill: "Từ vựng",
      kind: "Ghép nghĩa",
      prompt: l.cards[1].fr,
      answer: l.cards[1].vi,
      options: l.cards.map((c) => c.vi),
      why:
        l.cards[1].fr +
        " có nghĩa là “" +
        l.cards[1].vi +
        "”. " +
        (l.cards[1].example || "") +
        " " +
        (l.cards[1].translation || ""),
    },
    { ...base, id: l.id + "-fill", kind: "Điền từ", prompt: l.fill, answer: l.answer, why: l.because },
    {
      ...base,
      id: l.id + "-order",
      kind: "Sắp xếp câu",
      skill: "Đọc",
      prompt: a.vi,
      answer: a.fr,
      why: a.fr + " → " + a.vi + " " + l.rule,
    },
    {
      ...base,
      id: l.id + "-dict",
      kind: "Nghe và viết chính tả",
      skill: "Nghe",
      sound: b.fr,
      prompt: "Viết lại chính xác lời đáp.",
      answer: b.fr,
      why: b.fr + " → " + b.vi + " " + l.tip,
    },
  ]
}
const listeningBank: Question[] = lessons.map((lesson) => {
  const [, prompt, choices, why] = practice[lesson.id]
  const options = choices.split("/")
  return {
    lesson,
    id: lesson.id + "-listen",
    kind: "Nghe hiểu",
    skill: "Nghe",
    sound: lesson.lines.map((a) => a.fr).join(" "),
    prompt,
    options,
    answer: options[0],
    why,
  }
})
const readingBank: Question[] = readings.map(([id, fr, , prompt, choices, why]) => {
  const options = choices.split("/")
  return {
    lesson: lessons.find((l) => l.id === id)!,
    id: id + "-read",
    kind: "Đọc hiểu",
    skill: "Đọc",
    prompt: fr + "\n\n" + prompt,
    options,
    answer: options[0],
    why,
  }
})
const pairsBank: Question[] = lessons.map((lesson) => {
  const solutions = lesson.cards.map((c) => c.fr + " → " + c.vi)
  return {
    lesson,
    kind: "Ghép cặp",
    id: lesson.id + "-pairs",
    skill: "Từ vựng",
    prompt: "Ghép bốn cặp · " + lesson.title,
    answer: solutions.join("\n"),
    why: lesson.cards.map((c) => c.example + " — " + c.translation).join("\n"),
  }
})
export const bank: Question[] = [
  ...lessons.flatMap(questions),
  ...listeningBank,
  ...readingBank,
  ...pairsBank,
  ...drills.map((q) => ({ ...q, lesson: lessons.find((l) => l.id === q.parent)! })),
]
export const lookup: Record<string, Question> = Object.fromEntries(bank.map((q) => [q.id, q]))
export const sounds = [
  "a · chat",
  "ɑ · pâte",
  "i · ici",
  "y · tu",
  "u · roue",
  "e · été",
  "ɛ · lait",
  "ə · le",
  "ø · deux",
  "œ · sœur",
  "o · mot",
  "ɔ · porte",
  "ɛ̃ · pain",
  "ɑ̃ · sans",
  "ɔ̃ · bon",
  "œ̃ · un",
  "p · père",
  "b · bon",
  "t · ton",
  "d · deux",
  "k · café",
  "ɡ · gare",
  "f · feu",
  "v · vie",
  "s · sac",
  "z · zéro",
  "ʃ · chat",
  "ʒ · jour",
  "m · mer",
  "n · nez",
  "ɲ · ligne",
  "ŋ · parking",
  "l · lire",
  "ʁ · rue",
  "j · yeux",
  "w · oui",
  "ɥ · huit",
]
const units =
  "zéro un deux trois quatre cinq six sept huit neuf dix onze douze treize quatorze quinze seize".split(
    " ",
  )
export function num(n: number): string {
  if (n < 17) return units[n]
  if (n < 20) return "dix-" + units[n - 10]
  if (n === 100) return "cent"
  if (n === 80) return "quatre-vingts"
  if (n > 80) return "quatre-vingt-" + num(n - 80)
  if (n >= 70) return n === 71 ? "soixante et onze" : "soixante-" + num(n - 60)
  const u = n % 10
  return (
    ["", "", "vingt", "trente", "quarante", "cinquante", "soixante"][Math.floor(n / 10)] +
    (!u ? "" : u === 1 ? " et un" : "-" + units[u])
  )
}
