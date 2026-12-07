"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/providers/query-provider";
import { AuthRestoreNotice } from "@/components/shared/AuthRestoreNotice";
import {  useFavorites } from "@/api/features/cart";
// import { isAuthenticated } from "@/lib/auth-finder";
import { Product } from "@/types/Index";
import { ProductCard } from "@/components/shared/cards/ProductCard";
import { QuickViewModal } from "@/components/shared/cards/modals/ProductView";
// import { getLocalFavorites } from "@/api/features/favorites";
// import { useQuery } from "@tanstack/react-query";
import ErrorState from "@/components/shared/Error";
import LoadingState from "./Loading";

const FavoritesGrid = () => {
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(
    null
  );
  const { isAuthenticated, isInitializing, authRestoreFailed } = useAuth();
  const {
    data: favorites,
    isLoading: favoritesLoading,
    // isError: favoritesError,
  } = useFavorites(isAuthenticated && !isInitializing);

  if (isInitializing) return <div className="flex min-h-screen items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-black/50" /></div>;
  if (authRestoreFailed) return <div className="flex min-h-screen items-center justify-center p-6"><AuthRestoreNotice /></div>;
  if (!isAuthenticated) return <ErrorState title="Favourites" text="Please sign in to view your favourites." image="/empty-favorites.jpg" />;
  console.log(
    favorites?.map((item) => item.id),
    "fav"
  );

  if (favoritesLoading) return <LoadingState/>
  if (favorites && favorites.length === 0) {
    return (
      <ErrorState
        title="Favourites"
        text="Opps! You don’t have any favourites here at the moment."
        image="/empty-favorites.jpg"
      />
    );
  }

  return (
    <>
      <div className="grid grid-cols-2 lg:grid-cols-4 py-32 max-w-[90%] mx-auto gap-3">
        {favorites?.map((item) => {
          return (
            <ProductCard
              key={item.id}
              product={item?.product}
              onQuickView={setQuickViewProduct}
            />
          );
        })}
      </div>

      <QuickViewModal
        product={quickViewProduct}
        open={!!quickViewProduct}
        onOpenChange={(open) => !open && setQuickViewProduct(null)}
      />
    </>
  );
};

export default FavoritesGrid;
