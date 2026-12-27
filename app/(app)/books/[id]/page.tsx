"use client";
import { use } from "react";
import { BookDialog } from "@/components/books/book-dialog";
import { Takeaways } from "@/components/books/takeaways";
import { MediaDetail } from "@/components/media/detail";
import { useLibrary } from "@/components/media/use-media";

export default function BookDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <MediaDetail id={id} media={useLibrary()} dialog={(close) => <BookDialog id={id} onClose={close} />}>
      {(book) => <Takeaways id={id} list={book.takeaways ?? []} />}
    </MediaDetail>
  );
}
