"use client";
import { useEffect, useState } from "react";
import { seedIfEmpty } from "@/lib/db/seed";
import { anek } from "@/components/kinetic/font";
import { Dots } from "@/components/kinetic/layout";
import "./shell.css";

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    seedIfEmpty().finally(() => setReady(true));
  }, []);

  if (!ready) {
    return (
      <div className={`sh-wait ${anek.className}`} role="status"><p className="kx-wait">Getting your dashboard ready <Dots /></p></div>
    );
  }

  return <>{children}</>;
}
