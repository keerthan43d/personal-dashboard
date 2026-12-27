"use client";
import { useState } from "react";
import { motion, MotionConfig } from "framer-motion";
import { Eye, EyeOff } from "lucide-react";
import { useAuth } from "@/lib/hooks/use-auth";
import { anek } from "@/components/kinetic/font";
import { HUES } from "@/components/kinetic/hues";
import { Tile } from "@/components/kinetic/parts";
import "@/components/kinetic/kinetic.css";
import "@/components/layout/shell.css";

export function LoginScreen() {
  const { login, error } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [shake, setShake] = useState(false);
  // The liquid rises as the two fields fill in.
  const level = (username.trim() ? 0.3 : 0) + Math.min(password.length, 6) * 0.08 + 0.12;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (login(username.trim(), password)) return;
    setShake(true);
    setTimeout(() => setShake(false), 500);
  }

  return (
    <MotionConfig reducedMotion="user">
      <main className={`sh-login ${anek.className}`}>
        <h1>Command Chamber</h1>
        <motion.div animate={shake ? { x: [0, -16, 16, -10, 10, 0] } : { x: 0 }} transition={{ duration: 0.4 }}>
          <Tile hue={HUES.marigold} level={level} label="Log in">
            <form onSubmit={submit}>
              <label className="vb-field"><span>Username</span>
                <input value={username} onChange={(e) => setUsername(e.target.value)} autoFocus autoComplete="username" autoCapitalize="none" />
              </label>
              <div className="vb-field">
                <label htmlFor="sh-password">Password</label>
                <span className="sh-pw">
                  <input id="sh-password" type={showPw ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
                  <button type="button" className="vb-round" aria-label={showPw ? "Hide password" : "Show password"} onClick={() => setShowPw(!showPw)}>
                    {showPw ? <EyeOff size={20} aria-hidden /> : <Eye size={20} aria-hidden />}
                  </button>
                </span>
              </div>
              {error && <p role="alert" className="sh-no">That username or password isn&apos;t right.</p>}
              <button type="submit" className="vb-btn" disabled={!username.trim() || !password}>Log in</button>
            </form>
          </Tile>
        </motion.div>
      </main>
    </MotionConfig>
  );
}
