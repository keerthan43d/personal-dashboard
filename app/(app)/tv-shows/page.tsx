"use client";
import { MediaWall } from "@/components/media/wall";
import { ScreenDialog } from "@/components/media/screen-dialog";
import { useShows } from "@/components/media/use-media";

export default function TvShowsPage() {
  return <MediaWall media={useShows()} dialog={(id, close) => <ScreenDialog type="show" id={id} onClose={close} />} />;
}
