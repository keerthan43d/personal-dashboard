import type { Metadata } from "next";
import { VisionBoard } from "@/components/vision-board/vision-board";

export const metadata: Metadata = { title: "Vision Board 2027" };

export default function VisionBoardPage() {
  return <VisionBoard />;
}
