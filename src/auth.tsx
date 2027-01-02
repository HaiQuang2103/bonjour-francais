import { createContext, useContext, useEffect, useState, useRef, type ReactNode } from "react"
import type { User } from "@supabase/supabase-js"
import { Eye, EyeOff, LoaderCircle } from "lucide-react"
import { client, callback, authError, rememberMe, exchange, googleAvailable } from "./cloud"

export const Identity = createContext<{
  user: User | null
  login: () => void
  logout: (global?: boolean) => Promise<void>
}>({ user: null, login: () => {}, logout: async () => {} })
export const useIdentity = () => useContext(Identity)
export function Password({
  value,
  change,
  label = "Mật khẩu",
  newPass = false,
}: {
  value: string
  change: (s: string) => void
  label?: string
  newPass?: boolean
}) {
  const [visible, toggle] = useState(false)
  return (
    <div>
      <label>
        {label}
        <span className="passwordInput">
          <input
            required
            autoComplete={newPass ? "new-password" : "current-password"}
            maxLength={128}
            type={visible ? "text" : "password"}
            value={value}
            onChange={(e) => change(e.target.value)}
          />
        </span>
      </label>
      <button
        type="button"
        className="revealPass"
        aria-label={(visible ? "Ẩn " : "Hiện ") + label.toLowerCase()}
        onClick={() => toggle(!visible)}
      >
        {visible ? <EyeOff size={19} /> : <Eye size={19} />}
      </button>
    </div>
  )
}
export function checkPassword(password: string, confirm: string) {
  if (password.length < 8) return "Mật khẩu phải có ít nhất 8 ký tự."
  if (password !== confirm) return "Mật khẩu xác nhận không khớp."
  return ""
}
type Mode = "login" | "register" | "forgot" | "reset"
const titles = {
  login: "Đăng nhập",
  register: "Tạo tài khoản",
  forgot: "Quên mật khẩu",
  reset: "Đặt lại mật khẩu",
}
function Form({
  recover,
  guest,
  initial,
  finish,
}: {
  recover: boolean
  guest: () => void
  initial: string
  finish: () => Promise<void>
}) {
  const [mode, choose] = useState<Mode>(recover ? "reset" : "login"),
    [email, address] = useState(""),
    [password, pass] = useState(""),
    [confirm, repeat] = useState(""),
    [fullname, full] = useState(""),
    [name, set] = useState(""),
    [remember, keep] = useState(false),
    [msg, say] = useState(initial),
    [busy, wait] = useState(false),
    [cool, delay] = useState(false),
    [google, enableGoogle] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    const refresh = () => {
      void googleAvailable(controller.signal)
        .then(enableGoogle)
        .catch(() => {})
    }
    refresh()
    window.addEventListener("focus", refresh)
    return () => {
      controller.abort()
      window.removeEventListener("focus", refresh)
    }
  }, [])
  const signup = mode === "register",
    reset = mode === "reset",
    forgot = mode === "forgot"
  const strength =
    password.length < 8
      ? 1
      : 2 +
        Number(/[a-z]/.test(password) && /[A-Z]/.test(password) && /\d/.test(password)) +
        Number(password.length >= 12)
  function swap(m: Mode) {
    choose(m)
    pass("")
    repeat("")
    say("")
  }
  async function request(action: "form" | "google" | "resend") {
    if (busy || cool) return
    say("")
    if (!reset && action !== "google" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
      return say("Email không hợp lệ.")
    if (action === "form") {
      if (signup && (!fullname.trim() || !name.trim())) return say("Hãy nhập họ tên và tên hiển thị.")
      if ((signup || reset) && checkPassword(password, confirm))
        return say(checkPassword(password, confirm))
      if (mode === "login" && !password) return say("Hãy nhập mật khẩu.")
    }
    if (!client) return say("Chưa kết nối Supabase. Bạn có thể tiếp tục với tư cách khách.")
    if (!navigator.onLine) return say("Không có kết nối Internet.")
    wait(true)
    try {
      const auth = client.auth,
        mail = email.trim(),
        url = callback()
      if (!reset) rememberMe(remember)
      if (action === "google") {
        const { error } = await auth.signInWithOAuth({
          provider: "google",
          options: { redirectTo: url },
        })
        if (error) throw error
        return
      }
      if (reset) {
        const { error } = await auth.updateUser({ password })
        if (error) throw error
        await finish()
        swap("login")
        say("Đã đổi mật khẩu. Vui lòng đăng nhập lại.")
        return
      }
      const result =
        action === "resend"
          ? await auth.resend({ type: "signup", email: mail, options: { emailRedirectTo: url } })
          : forgot
            ? await auth.resetPasswordForEmail(mail, { redirectTo: url + "?recovery=1" })
            : signup
              ? await auth.signUp({
                  email: mail,
                  password,
                  options: {
                    emailRedirectTo: url,
                    data: { full_name: fullname.trim(), display_name: name.trim() },
                  },
                })
              : await auth.signInWithPassword({ email: mail, password })
      if (
        result.error &&
        !["user_already_exists", "email_exists", "user_not_found"].includes(result.error.code || "")
      )
        throw result.error
      if (forgot || signup || action === "resend") {
        pass("")
        repeat("")
        say("Nếu địa chỉ hợp lệ, hãy kiểm tra email và mở liên kết trong trình duyệt này.")
      }
    } catch (e) {
      say(authError(e, action === "form" ? mode : action))
    } finally {
      wait(false)
      delay(true)
      setTimeout(() => delay(false), 1700)
    }
  }
  return (
    <div className="accountShell">
      <div className="loginBox">
        <div className="loginArt">
          <strong>Bonjour Français</strong>
          <img src="/cat.svg" alt="Mèo đội mũ nồi" />
          <h2>Bienvenue !</h2>
          <p>Học từng chút, mỗi ngày.</p>
        </div>
        <form
          className="stack"
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            void request("form")
          }}
        >
          <h1>{titles[mode]}</h1>
          {!client && (
            <small>Chưa kết nối Supabase. Chế độ khách vẫn lưu tiến độ trên thiết bị này.</small>
          )}
          {signup && (
            <>
              <label>
                Họ và tên
                <input
                  autoComplete="name"
                  value={fullname}
                  maxLength={100}
                  onChange={(e) => full(e.target.value)}
                />
              </label>
              <label>
                Tên hiển thị
                <input value={name} maxLength={40} onChange={(e) => set(e.target.value)} />
              </label>
            </>
          )}
          {!reset && (
            <label>
              Email
              <input
                type="email"
                autoComplete="email"
                maxLength={254}
                value={email}
                onChange={(e) => address(e.target.value)}
              />
            </label>
          )}
          {!forgot && <Password newPass={signup || reset} value={password} change={pass} />}
          {(signup || reset) && (
            <>
              <small>
                Ít nhất 8 ký tự{" "}
                {password && (
                  <>
                    <meter min={0} max={4} value={strength} />{" "}
                    {["", "Yếu", "Vừa", "Khá", "Mạnh"][strength]}
                  </>
                )}
              </small>
              <Password newPass label="Xác nhận mật khẩu" value={confirm} change={repeat} />
            </>
          )}
          {!forgot && !reset && (
            <label className="line">
              <input type="checkbox" checked={remember} onChange={(e) => keep(e.target.checked)} />
              Ghi nhớ trên thiết bị cá nhân
            </label>
          )}
          {msg && (
            <div className="formula" role="status">
              {msg}
            </div>
          )}
          <button disabled={busy || cool} className="primary">
            {busy && <LoaderCircle className="spinning" />}
            {forgot ? "Gửi liên kết đặt lại" : titles[mode]}
          </button>
          {mode === "login" && (
            <button type="button" className="link" onClick={() => swap("forgot")}>
              Quên mật khẩu?
            </button>
          )}
          {!reset && !forgot && (
            <>
              {google && (
                <button
                  type="button"
                  className="outline"
                  disabled={busy || cool}
                  onClick={() => request("google")}
                >
                  {signup ? "Đăng ký" : "Đăng nhập"} bằng Google
                </button>
              )}
              <button
                type="button"
                className="link"
                disabled={busy || cool}
                onClick={() => request("resend")}
              >
                Gửi lại email xác minh
              </button>
            </>
          )}
          <button
            type="button"
            className="link"
            disabled={busy}
            onClick={async () => {
              if (reset) await finish()
              swap(mode === "login" ? "register" : "login")
            }}
          >
            {mode === "login" ? "Tạo tài khoản mới" : "Quay lại đăng nhập"}
          </button>
          {!reset && (
            <button type="button" className="soft" disabled={busy} onClick={guest}>
              Tiếp tục với tư cách khách
            </button>
          )}
        </form>
      </div>
    </div>
  )
}
export function Gate({ children }: { children: (owner: string) => ReactNode }) {
  const [user, set] = useState<User | null>(null),
    [loaded, ready] = useState(false),
    [login, show] = useState(false),
    [recover, recovery] = useState(false),
    [message, say] = useState("")
  const signed = useRef(false)
  useEffect(() => {
    const q = new URLSearchParams(location.search),
      hash = new URLSearchParams(location.hash.slice(1))
    const callbackMode = q.has("code") || q.has("recovery") || hash.has("error") || q.has("error")
    if (!client) {
      show(location.hash === "#login")
      ready(true)
      return
    }
    show(callbackMode || location.hash === "#login" || sessionStorage.getItem("bf:guest") !== "yes")
    let pending = callbackMode,
      alive = true
    if (pending)
      void Promise.resolve(exchange).then((result) => {
        if (!alive) return
        pending = false
        history.replaceState(null, "", location.pathname)
        if (!result?.session || hash.has("error") || q.has("error")) {
          say("Liên kết không hợp lệ hoặc đã hết hạn. Hãy yêu cầu liên kết mới.")
        } else {
          recovery(("redirectType" in result && result.redirectType === "recovery") || q.has("recovery"))
          signed.current = true
          set(result.session.user)
        }
        ready(true)
      })
    const { data } = client.auth.onAuthStateChange((event, session) => {
      if (pending) return
      if (event === "PASSWORD_RECOVERY") recovery(true)
      if (event === "SIGNED_OUT") {
        if (signed.current) say("Phiên đăng nhập đã hết hạn.")
        show(true)
        recovery(false)
        sessionStorage.removeItem("bf:guest")
      }
      signed.current = !!session
      set(session?.user ?? null)
      ready(true)
    })
    return () => {
      alive = false
      data.subscription.unsubscribe()
    }
  }, [])
  async function logout(global = false) {
    if (!client) return
    signed.current = false
    say("")
    const { error } = await client.auth.signOut({ scope: global ? "global" : "local" })
    if (error) {
      signed.current = true
      throw error
    }
    recovery(false)
    show(true)
    set(null)
    history.replaceState(null, "", location.pathname)
  }
  if (!loaded)
    return (
      <div className="loading">
        <img width="74" src="/cat.svg" alt="Bonjour Français" />
      </div>
    )
  if (recover || (!user && login))
    return (
      <Form
        recover={recover}
        initial={message}
        finish={() => logout()}
        guest={() => {
          sessionStorage.setItem("bf:guest", "yes")
          show(false)
          say("")
          if (location.hash === "#login") location.hash = "0"
        }}
      />
    )
  return (
    <Identity.Provider
      value={{
        user,
        login: () => {
          show(true)
          say("")
        },
        logout,
      }}
    >
      {children(user?.id || "local")}
    </Identity.Provider>
  )
}
