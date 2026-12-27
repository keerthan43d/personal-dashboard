"use client";
import { BookDialog } from "@/components/books/book-dialog";
import { MediaWall } from "@/components/media/wall";
import { useLibrary } from "@/components/media/use-media";
import { useBooks } from "@/lib/hooks/use-books";

export default function BooksPage() {
  const { books, edit } = useBooks();
  return (
    <MediaWall
      media={useLibrary()}
      dialog={(id, close) => <BookDialog id={id} onClose={close} />}
      onTakeaway={(id, text) => edit(id, { takeaways: [...(books.find((b) => b.id === id)?.takeaways ?? []), text] })}
    />
  );
}
