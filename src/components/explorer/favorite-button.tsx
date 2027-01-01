"use client";

import { Star } from "lucide-react";
import { IconButton } from "@/components/ui/icon-button";
import { toggleFavorite, useFavorites } from "@/hooks/use-stored-ids";
import type { AlgorithmId } from "@/types/algorithm";
import { cx } from "@/utils/format";

export function FavoriteButton({ id, name }: { id: AlgorithmId; name: string }) {
  const isFavorite = useFavorites().includes(id);
  return (
    <IconButton
      icon={Star}
      label={isFavorite ? `Remove ${name} from favorites` : `Add ${name} to favorites`}
      hint={isFavorite ? "Remove from favorites" : "Add to favorites"}
      aria-pressed={isFavorite}
      onClick={() => toggleFavorite(id)}
      tooltip={{ align: "end" }}
      className={cx(isFavorite && "text-highlight! [&>svg]:fill-current")}
    />
  );
}
