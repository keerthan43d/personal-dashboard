"use client";
import { useSyncExternalStore } from "react";
import { format } from "date-fns";
import { MotionConfig } from "framer-motion";
import { KineticBar } from "@/components/layout/kinetic-bar";
import { anek } from "./font";
import { BurstLayer, Takeover } from "./overlays";
import "./kinetic.css";

const todayIso = () => format(new Date(), "yyyy-MM-dd");

/** Today's date, rolling over at midnight while the page stays open. */
export function useToday() {
  return useSyncExternalStore(
    (onChange) => {
      const t = setInterval(onChange, 30_000);
      return () => clearInterval(t);
    },
    todayIso,
    todayIso,
  );
}

/** Black page with the kinetic type, particle layer and takeover. */
export function KineticPage({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <KineticBar title={title} subtitle={subtitle} />
      <div className={`vb ${anek.className}`}>
        <div className="vb-page">{children}</div>
      </div>
      <div className={anek.className}>
        <BurstLayer />
        <Takeover />
      </div>
    </MotionConfig>
  );
}
