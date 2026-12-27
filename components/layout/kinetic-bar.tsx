"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Command } from "cmdk";
import { PanelLeft, Search } from "lucide-react";
import { useSidebar } from "@/components/ui/sidebar";
import { anek } from "@/components/kinetic/font";
import { Sheet } from "@/components/kinetic/sheet";
import { INNER, NAV, SETTINGS } from "./nav";
import "./shell.css";

const PLACES = [...NAV, SETTINGS, ...INNER];

/** Top bar for every kinetic page. The Content page still uses `Topbar`. */
export function KineticBar({ title, subtitle }: { title: string; subtitle?: string }) {
  const [open, setOpen] = useState(false);
  const { toggleSidebar } = useSidebar();
  const router = useRouter();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <header className={`sh-bar ${anek.className}`}>
      <button type="button" className="sh-round" aria-label="Show or hide the sidebar" onClick={toggleSidebar}><PanelLeft size={20} aria-hidden /></button>
      <p className="sh-title"><strong>{title}</strong>{subtitle && <span>{subtitle}</span>}</p>
      <button type="button" className="sh-find" aria-label="Search tabs" onClick={() => setOpen(true)}>
        <Search size={18} strokeWidth={2.4} aria-hidden /><span>Search</span><kbd>Ctrl K</kbd>
      </button>

      <Sheet open={open} onClose={() => setOpen(false)} title="Where to?">
        <Command className="sh-cmd" label="Go to a tab" loop>
          <Command.Input autoFocus placeholder="Type a tab name" className="sh-cmd-in" />
          <Command.List className="sh-cmd-list">
            <Command.Empty className="sh-cmd-none">No tab with that name.</Command.Empty>
            {PLACES.map(({ href, label, icon: Icon, hue }) => (
              <Command.Item key={href} value={label} className="sh-cmd-item" onSelect={() => { setOpen(false); router.push(href); }}>
                <i style={{ background: hue.color }}><Icon size={18} strokeWidth={2.3} aria-hidden /></i>{label}
              </Command.Item>
            ))}
          </Command.List>
        </Command>
      </Sheet>
    </header>
  );
}
