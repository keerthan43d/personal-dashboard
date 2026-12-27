"use client";
import { use } from "react";
import { MediaDetail } from "@/components/media/detail";
import { ScreenDialog } from "@/components/media/screen-dialog";
import { useShows } from "@/components/media/use-media";

export default function TvShowDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <MediaDetail id={id} media={useShows()} dialog={(close) => <ScreenDialog type="show" id={id} onClose={close} />} />;
}
