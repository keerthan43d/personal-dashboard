"use client";
import { useState } from "react";
import type { God } from "./types";

/** Portrait, or a giant initial when there is no working picture. */
export function Face({ god }: { god: Pick<God, "name" | "avatarUrl"> }) {
  const [broken, setBroken] = useState<string | null>(null);
  return (
    <span className="go-face" aria-hidden>
      <b>{god.name.charAt(0).toUpperCase()}</b>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {god.avatarUrl && broken !== god.avatarUrl && <img src={god.avatarUrl} alt="" onError={() => setBroken(god.avatarUrl)} />}
    </span>
  );
}
