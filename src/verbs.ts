import { getConjugation, alwaysAuxEtre, type Tense } from "french-verbs"
import type { VerbsInfo } from "french-verbs-lefff"

export const dualAux = ["monter", "descendre", "sortir", "rentrer", "retourner", "passer"]
const reflexive = [
  "appeler",
  "lever",
  "coucher",
  "laver",
  "habiller",
  "réveiller",
  "promener",
  "reposer",
  "entraîner",
  "présenter",
  "souvenir",
  "amuser",
  "asseoir",
  "dépêcher",
  "arrêter",
  "tromper",
  "installer",
  "intéresser",
  "préparer",
  "occuper",
  "sentir",
  "inscrire",
  "expliquer",
  "réunir",
  "quitter",
  "retrouver",
  "rencontrer",
  "parler",
  "téléphoner",
  "écrire",
  "sourire",
  "plaire",
  "taire",
  "rendre",
  "déplacer",
  "baigner",
  "coiffer",
  "marier",
  "inquiéter",
  "excuser",
]
const indirect = ["parler", "téléphoner", "écrire", "sourire", "plaire"]
const allowed = [
  "PRESENT",
  "PASSE_COMPOSE",
  "IMPARFAIT",
  "FUTUR",
  "PLUS_QUE_PARFAIT",
  "CONDITIONNEL_PRESENT",
  "SUBJONCTIF_PRESENT",
  "IMPERATIF_PRESENT",
  "PROCHE",
  "RECENT",
]
const pronouns = ["me", "te", "se", "nous", "vous", "se"]
const elide = (word: string) =>
  /^[aeiouéèêëàâîôûœ]/.test(word) || /^h(abit|abil|ésit|onor|érit|éberg|umili)/.test(word)
function attach(i: number, word: string) {
  const p = pronouns[i]
  return p.length === 2 && elide(word) ? p[0] + "’" + word : p + " " + word
}
export function conjugate(data: VerbsInfo, input: string, t: string, female = false, object = false) {
  const word = input.toLowerCase().normalize("NFC").trim().replaceAll("'", "’")
  const v = word.replace(/^(se\s+|s’)/, "")
  const refl = word !== v
  if (!allowed.includes(t) || !Object.hasOwn(data, v) || (refl && !reflexive.includes(v)))
    throw Error("unsupported")
  const compound = ["PASSE_COMPOSE", "PLUS_QUE_PARFAIT"].includes(t)
  const aux = refl || (dualAux.includes(v) ? !object : alwaysAuxEtre(v)) ? "ETRE" : "AVOIR"
  const subjects = ["Je", "Tu", female ? "Elle" : "Il / On", "Nous", "Vous", female ? "Elles" : "Ils"]
  return subjects.flatMap((subject, i) => {
    if (t === "IMPERATIF_PRESENT" && ![1, 3, 4].includes(i)) return []
    // Standalone tables assume no preceding direct object.
    const agree = aux === "ETRE" && !(refl && indirect.includes(v))
    function form(verb: string, tense: Tense) {
      return getConjugation(
        data,
        verb,
        tense,
        i,
        { aux, agreeNumber: agree && i >= 3 ? "P" : "S", agreeGender: agree && female ? "F" : "M" },
        false,
        undefined,
        undefined,
        "Act",
      )
    }
    const inf = refl ? attach(i, v) : v
    let result =
      t === "PROCHE"
        ? form("aller", "PRESENT") + " " + inf
        : t === "RECENT"
          ? form("venir", "PRESENT") + (elide(inf) ? " d’" : " de ") + inf
          : form(v, t as Tense)
    if (!result || result === "NA" || /\b(NA|undefined|null)\b/.test(result)) return [[subject, "—", ""]]
    if (refl && !["PROCHE", "RECENT"].includes(t)) {
      if (t === "IMPERATIF_PRESENT") result += "-" + (i === 1 ? "toi" : pronouns[i])
      else result = attach(i, result)
    }
    const root = v.slice(0, -2),
      cut = !compound && root && result.startsWith(root) ? root.length : result.length
    const label = i === 0 && elide(result) ? "J’" : subject
    return [[label, result.slice(0, cut), result.slice(cut)]]
  })
}
