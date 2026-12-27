"use client";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { motion, MotionConfig } from "framer-motion";
import { LogOut } from "lucide-react";
import { Sidebar, useSidebar } from "@/components/ui/sidebar";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useAuth } from "@/lib/hooks/use-auth";
import { anek } from "@/components/kinetic/font";
import { NAV, SETTINGS, isActive, type NavItem } from "./nav";
import "./shell.css";

/** Shows the name beside the icon while the sidebar is collapsed. */
function Named({ label, show, children }: { label: string; show: boolean; children: React.ReactElement }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      {show && <TooltipContent side="right" sideOffset={10} className={`sh-tip ${anek.className}`}>{label}</TooltipContent>}
    </Tooltip>
  );
}

export function SidebarNav() {
  const pathname = usePathname();
  const { open, isMobile, setOpenMobile } = useSidebar();
  const { logout } = useAuth();
  const small = !open && !isMobile;

  const item = ({ href, label, icon: Icon, hue }: NavItem) => {
    const active = isActive(href, pathname);
    return (
      <li key={href}>
        <Named label={label} show={small}>
          <Link href={href} className="sh-link" aria-label={label} aria-current={active ? "page" : undefined}
            style={{ "--hue": hue.color } as React.CSSProperties} onClick={() => setOpenMobile(false)}>
            {active && (
              <motion.span layoutId="sh-pill" className="sh-pill" style={{ background: hue.color, borderRadius: 22 }}
                transition={{ type: "spring", stiffness: 420, damping: 30 }} />
            )}
            <Icon size={20} strokeWidth={2.2} aria-hidden />
            <span className="sh-label">{label}</span>
          </Link>
        </Named>
      </li>
    );
  };

  return (
    <Sidebar collapsible="icon" className="border-r-0!">
      <MotionConfig reducedMotion="user">
        <div className={`sh-side ${anek.className}`} data-small={small}>
          <Link href="/" className="sh-brand" aria-label="Command Chamber" onClick={() => setOpenMobile(false)}>
            <Image src="/logo.jpeg" alt="" width={44} height={44} priority />
            <span className="sh-label">Command <b>Chamber</b></span>
          </Link>
          <nav aria-label="Tabs" className="sh-nav"><ul>{NAV.map(item)}</ul></nav>
          <ul className="sh-end">
            {item(SETTINGS)}
            <li>
              <Named label="Log out" show={small}>
                <button type="button" className="sh-link sh-out" aria-label="Log out" onClick={logout}>
                  <LogOut size={20} strokeWidth={2.2} aria-hidden />
                  <span className="sh-label">Log out</span>
                </button>
              </Named>
            </li>
          </ul>
        </div>
      </MotionConfig>
    </Sidebar>
  );
}
