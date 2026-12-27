"use client";
import { MediaWall } from "@/components/media/wall";
import { ScreenDialog } from "@/components/media/screen-dialog";
import { useFilms } from "@/components/media/use-media";

export default function MoviesPage() {
  return <MediaWall media={useFilms()} dialog={(id, close) => <ScreenDialog type="film" id={id} onClose={close} />} />;
}
