"use client";
import { use } from "react";
import { MediaDetail } from "@/components/media/detail";
import { ScreenDialog } from "@/components/media/screen-dialog";
import { useFilms } from "@/components/media/use-media";

export default function MovieDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <MediaDetail id={id} media={useFilms()} dialog={(close) => <ScreenDialog type="film" id={id} onClose={close} />} />;
}
