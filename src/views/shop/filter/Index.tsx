
"use client";

import { useQuery } from "@tanstack/react-query";
import ProductFiltersSidebar from "./Filters";
import { useSearchParams } from "next/navigation";
import ProductErrorState from "./ErrorState";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Loader2, SlidersHorizontal } from "lucide-react";
import { getProducts, useFilterProducts } from "@/api/features/products";
import { Product } from "@/types/Index";
import { ProductCard } from "@/components/shared/cards/ProductCard";
import { QuickViewModal } from "@/components/shared/cards/modals/ProductView";
import { useMemo, useState } from "react";
import { InstagramCarousel } from "@/components/shared/carousels/InstagramCarousel";
import LoadingAnimation from "@/components/shared/GifLoader";
import CurrencyPicker from "@/components/shared/CurrencyPicker";

const images: string[] = [
  "/home1.jpg",
  "/home2.jpg",
  "/home3.jpg",
  "/home4.jpg",
  "/home-5.jpg",
  "/home-6.jpg",
  "/home-7.jpg",
  "/home-8.jpg",
  "/home-9.jpg",
];

const DEFAULT_CATEGORY = "Clothes";

const Index = () => {
  const searchParams = useSearchParams();

  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(
    null
  );
  const [selectedStyle, setSelectedStyle] = useState<string>("");
  const [filtersOpen, setFiltersOpen] = useState(false);

  const params = new URLSearchParams(searchParams.toString());

  if (!params.get("category")) {
    params.set("category", DEFAULT_CATEGORY);
  }

  const queryString = params.toString();

  const {
    data: filteredData,
    isLoading,
    error,
  } = useFilterProducts(`/api/products?${queryString}`);

  const { data: allProductsData, isLoading: allProductsLoading } =
    useFilterProducts("/api/products");

  const products: Product[] = filteredData ?? [];
  const allProducts: Product[] = allProductsData ?? [];

  const availableStyles = useMemo(() => {
    const seen = new Set<string>();

    products.forEach((item) => {
      if (item.gender) seen.add(item.gender);
    });

    return Array.from(seen);
  }, [products]);

const minPrice = searchParams.get("minPrice");
const maxPrice = searchParams.get("maxPrice");

const visibleProducts = useMemo(() => {
  let result = products;

  // Apply style filter
  if (selectedStyle) {
    result = result.filter(
      (item) => item.gender === selectedStyle
    );
  }

  // Apply minimum price
  if (minPrice !== null && minPrice !== "") {
    result = result.filter(
      (item) => Number(item.basePrice) >= Number(minPrice)
    );
  }

  // Apply maximum price
  if (maxPrice !== null && maxPrice !== "") {
    result = result.filter(
      (item) => Number(item.basePrice) <= Number(maxPrice)
    );
  }

  return result;
}, [products, selectedStyle, minPrice, maxPrice]);
  if (error) {
    return <ProductErrorState />;
  }

  if (allProductsLoading) {
    return <LoadingAnimation />;
  }

  return (
    <div className="bg-[#EEEEEE]">
      <section className="grid grid-cols-1 gap-8 lg:grid-cols-[280px_1fr]">
        {/* Desktop Sidebar */}
        <div className="hidden lg:block">
          <ProductFiltersSidebar
            products={allProducts}
            isLoading={isLoading}
            error={!!error}
          />
        </div>

        <div>
          <div className="mb-6 flex sticky top-20 z-10 lg:hidden">
            <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
              <SheetTrigger>
                <div className="flex items-center gap-2 border border-input mt-2 mx-4 bg-background hover:bg-accent hover:text-accent-foreground h-10 px-4 py-2 rounded-md text-sm font-medium cursor-pointer">
                  <SlidersHorizontal className="h-4 w-4" />
                  Filters
                </div>
              </SheetTrigger>

              <SheetContent
                side="left"
                className="w-[320px] z-[1001] border-none overflow-y-auto"
              >
                <SheetHeader />

                <div className="mt-6">
                  <ProductFiltersSidebar
                    products={allProducts}
                    isLoading={isLoading}
                    error={!!error}
                    onSelect={() => setFiltersOpen(false)}
                  />
                </div>
              </SheetContent>
            </Sheet>
          </div>

          {!isLoading && availableStyles.length > 0 && (
            <div className="flex px-4 lg:px-0 flex-wrap gap-2 mt-8 mb-4">
              <button
                type="button"
                onClick={() => setSelectedStyle("")}
                className={`rounded-full border px-3.5 py-2 text-sm font-medium capitalize ${
                  selectedStyle === ""
                    ? "border-black bg-black text-white"
                    : "border-black"
                }`}
              >
                All
              </button>

              {availableStyles.map((styleValue) => (
                <button
                  key={styleValue}
                  type="button"
                  onClick={() =>
                    setSelectedStyle((current) =>
                      current === styleValue ? "" : styleValue
                    )
                  }
                  className={`rounded-full border px-3.5 py-2 text-sm font-medium capitalize ${
                    selectedStyle === styleValue
                      ? "border-black bg-black text-white"
                      : "border-black"
                  }`}
                >
                  {styleValue}
                </button>
              ))}
            </div>
          )}

      
{isLoading ? (
  <div className="flex min-h-[300px] lg:h-1/2 justify-center items-center">
    <Loader2 className="animate-spin" />
  </div>
) : visibleProducts.length > 0 ? (
  <div className="grid grid-cols-2 md:grid-cols-3 p-4 lg:p-0 lg:grid-cols-4 max-w-full md:max-w-[90%] gap-3 mt-8">
    {visibleProducts.map((item) => (
      <ProductCard
        key={item.id}
        product={item}
        onQuickView={setQuickViewProduct}
      />
    ))}
  </div>
) : (
  <div className="flex min-h-[400px] flex-col items-center justify-center px-6 text-center">
    <p className="mb-3 text-xs font-semibold uppercase tracking-[0.25em] text-[#9b654b]">
      Nothing here for now
    </p>

    <h2 className="font-serif text-2xl md:text-3xl text-[#29251f]">
      No products found
    </h2>

    <p className="mt-3 max-w-sm text-sm leading-6 text-gray-500">
      We couldn't find any pieces matching your selected filters.
      Try adjusting your filters to discover more from our collection.
    </p>

    <button
      type="button"
      onClick={() => {
        setSelectedStyle("");
        window.location.href = "/shop";
      }}
      className="mt-6 border border-[#29251f] px-7 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-[#29251f] transition hover:bg-[#29251f] hover:text-white"
    >
      Explore all pieces
    </button>
  </div>
)}


          <QuickViewModal
            product={quickViewProduct}
            open={!!quickViewProduct}
            onOpenChange={(open) => !open && setQuickViewProduct(null)}
          />
        </div>
      </section>

      <InstagramCarousel images={images} />
    </div>
  );
};

export default Index;
