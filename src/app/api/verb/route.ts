import type { VerbsInfo } from "french-verbs-lefff"
import { readFileSync } from "node:fs"
import path from "node:path"
import { conjugate } from "../../../verbs"
let data: VerbsInfo
export function GET(r: Request) {
  const query = new URL(r.url).searchParams
  try {
    data ??= JSON.parse(
      readFileSync(
        path.join(process.cwd(), "node_modules/french-verbs-lefff/dist/conjugations.json"),
        "utf8",
      ),
    )
    return Response.json(
      conjugate(
        data,
        query.get("v") || "",
        query.get("t") || "PRESENT",
        query.get("gender") === "F",
        query.get("aux") === "avoir",
      ),
    )
  } catch {
    return Response.json([], { status: 400 })
  }
}
