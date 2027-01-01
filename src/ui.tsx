import { createContext, useContext, useEffect, useState } from "react"
import {
  Volume2,
  Home,
  Map,
  Layers,
  BookOpen,
  AudioLines,
  Headphones,
  Mic,
  BookOpenText,
  PenLine,
  RotateCcw,
  ClipboardCheck,
  Sparkles,
  ChartNoAxesColumn,
  Trophy,
  Settings,
  GraduationCap,
} from "lucide-react"
import { Profile } from "./model"
export const pages = [
  "Trang chủ",
  "Lộ trình học",
  "Từ vựng",
  "Ngữ pháp",
  "Phát âm",
  "Luyện nghe",
  "Luyện nói",
  "Luyện đọc",
  "Luyện viết",
  "Ôn tập",
  "Kiểm tra",
  "Gia sư AI",
  "Thống kê",
  "Thành tích",
  "Cài đặt",
  "Bài học",
]
export const icons = [
  Home,
  Map,
  Layers,
  BookOpen,
  AudioLines,
  Headphones,
  Mic,
  BookOpenText,
  PenLine,
  RotateCcw,
  ClipboardCheck,
  Sparkles,
  ChartNoAxesColumn,
  Trophy,
  Settings,
  GraduationCap,
]
export const Context = createContext<{
  p: Profile
  edit: (fn: (p: Profile) => void) => void
  go: (id: number, key?: string) => void
  keyId: string
  toast: (s: string) => void
  replace: (p: Profile) => void
}>(null!)
export const useApp = () => useContext(Context)
export function Progress({ value }: { value: number }) {
  return (
    <div className="progress">
      <i style={{ width: Math.min(value, 100) + "%" }} />
    </div>
  )
}
export function Favorite({ id }: { id: string }) {
  const { p, edit } = useApp()
  const on = p.stars.includes(id)
  return (
    <button
      className="icon"
      title={on ? "Bỏ đánh dấu" : "Đánh dấu yêu thích"}
      onClick={() =>
        edit((d) => {
          d.stars = on ? d.stars.filter((k) => k !== id) : d.stars.concat(id)
        })
      }
    >
      <svg width="22" height="22" viewBox="0 0 24 24">
        <path
          d="M12 2 15 8.5 22 9.3 17 14.3 18 21 12 18 6 21 7 14.3 2 9.3 9 8.5Z"
          strokeLinejoin="round"
          strokeWidth="1.8"
          stroke={on ? "#e69709" : "currentColor"}
          fill={on ? "#ffc744" : "none"}
        />
      </svg>
    </button>
  )
}
export function Speak({
  text,
  rate,
  times = 1,
  limit,
  onPlayed,
  label,
}: {
  text: string
  rate?: number
  times?: number
  limit?: number
  onPlayed?: () => void
  label?: string
}) {
  const { p, toast } = useApp()
  const [playing, set] = useState(false)
  useEffect(
    () => () => {
      window.speechSynthesis?.cancel()
    },
    [],
  )
  function play() {
    if (!window.speechSynthesis) return toast("Trình duyệt chưa hỗ trợ giọng đọc.")
    speechSynthesis.cancel()
    if (playing) {
      set(false)
      return
    }
    const voices = speechSynthesis.getVoices().filter((v) => v.lang.startsWith("fr"))
    if (!voices.length && speechSynthesis.getVoices().length)
      return toast("Hãy cài giọng tiếng Pháp trong cài đặt ngôn ngữ của thiết bị.")
    set(true)
    for (let i = 0; i < times; i++) {
      const u = new SpeechSynthesisUtterance(text)
      u.lang = "fr-FR"
      u.voice =
        voices.find((v) => v.name === p.voice) ||
        voices.find((v) => v.lang === "fr-FR") ||
        voices[0] ||
        null
      u.rate = rate || p.speed
      u.onstart = () => onPlayed?.()
      u.onerror = (e) => {
        set(false)
        if (!["canceled", "interrupted"].includes(e.error))
          toast("Không phát được giọng tổng hợp. Kiểm tra giọng fr-FR trên thiết bị.")
      }
      u.onend = () => {
        if (i === times - 1) set(false)
      }
      speechSynthesis.speak(u)
    }
  }
  return (
    <button
      disabled={!playing && limit !== undefined && limit <= 0}
      className={label ? "soft" : "icon blue"}
      onClick={play}
      title="Nghe giọng tổng hợp fr-FR"
    >
      <Volume2 size={19} />
      {playing ? "Dừng" : label}
    </button>
  )
}
export function Tabs({ items, index, on }: { items: string[]; index: number; on: (i: number) => void }) {
  return (
    <div className="tabs">
      {items.map((s, i) => (
        <button key={s} className={i === index ? "primary" : "soft"} onClick={() => on(i)}>
          {s}
        </button>
      ))}
    </div>
  )
}
export function Level({ value, on }: { value: string; on: (s: string) => void }) {
  return (
    <select aria-label="Trình độ" value={value} onChange={(e) => on(e.target.value)}>
      {["A0", "A1", "A2", "B1"].map((k) => (
        <option key={k}>{k}</option>
      ))}
    </select>
  )
}
export function Marks({ on }: { on: (c: string) => void }) {
  return (
    <div className="letters">
      {[..."éèêëàâîïôùûüçœæ"].map((c) => (
        <button className="soft" key={c} onClick={() => on(c)}>
          {c}
        </button>
      ))}
    </div>
  )
}
