
"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { Product } from "@/types/Index";
import { formatPrice } from "@/lib/format-price";

interface products {
  products: Product[];
  error: boolean;
  isLoading: boolean;
  onSelect?: () => void;
}

const ProductFiltersSidebar = ({ products, onSelect }: products) => {
  const allSizes = products.flatMap(
    (product) => product.sizes?.map((size) => size.toString()) ?? []
  );

  const sizes = [...new Set(allSizes)];

  const allCategories = products.map((item) => item.category);
  const categories = [...new Set(allCategories)];

  const genders = [...new Set(products.map((product) => product.gender))]
    .filter(Boolean)
    .map((gender) => ({
      label: gender,
      value: gender,
    }));

  const allColors = products.flatMap(
    (product) => product.colors?.map((item) => item.hexCode) ?? []
  );

  const allMaterials = products.flatMap(
    (product) =>
      product.materials?.map((item) => ({
        name: item.name,
        slug: item.slug,
      })) ?? []
  );

  const materialsMap = new Map(allMaterials.map((item) => [item.name, item]));

  const collections = Array.from(
    new Map(
      products.flatMap(
        (item) =>
          item.collections?.map((c) => [
            c.name,
            {
              name: c.name,
              slug: c.slug,
            },
          ]) || []
      )
    ).values()
  );

  const material = Array.from(materialsMap.values());
  const router = useRouter();
  const searchParams = useSearchParams();

  const availablePrices = products
    .map((product) => Number(product.basePrice))
    .filter((price) => Number.isFinite(price) && price >= 0);

  const minAvailable = availablePrices.length
    ? Math.min(...availablePrices)
    : 0;

  const maxAvailable = availablePrices.length
    ? Math.max(...availablePrices)
    : 0;

  const [minPrice, setMinPrice] = useState(
    searchParams.get("minPrice") ?? ""
  );

  const [maxPrice, setMaxPrice] = useState(
    searchParams.get("maxPrice") ?? ""
  );

  const updateFilter = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    const current = params.get(key);

    if (!value || current === value) {
      params.delete(key);
    } else {
      params.set(key, value);
    }

    if (key === "category") {
      params.delete("collection");
    } else if (key === "collection") {
      params.delete("category");
    }

    router.replace(`/shop?${params.toString()}`, {
      scroll: false,
    });

    onSelect?.();
  };

  const updateRange = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());

    if (!value) {
      params.delete(key);
    } else {
      params.set(key, value);
    }

    router.replace(`/shop?${params.toString()}`, {
      scroll: false,
    });
  };

  const applyPriceRange = () => {
    const params = new URLSearchParams(searchParams.toString());

    const min = minPrice.trim();
    const max = maxPrice.trim();

    if (
      (min && (!Number.isFinite(Number(min)) || Number(min) < 0)) ||
      (max && (!Number.isFinite(Number(max)) || Number(max) < 0))
    ) {
      return;
    }

    if (min && max && Number(min) > Number(max)) {
      return;
    }

    if (min) {
      params.set("minPrice", min);
    } else {
      params.delete("minPrice");
    }

    if (max) {
      params.set("maxPrice", max);
    } else {
      params.delete("maxPrice");
    }

    router.replace(`/shop?${params.toString()}`, {
      scroll: false,
    });

    onSelect?.();
  };

  const isActive = (key: string, value: string) => {
    return searchParams.get(key) === value;
  };

  const clearFilters = () => {
    setMinPrice("");
    setMaxPrice("");
    router.push("/shop");
    onSelect?.();
  };

  return (
    <aside className="w-full rounded-xl lg:border h-fit bg-white px-5 lg:p-5 lg:sticky lg:top-30 lg:w-72">
      <div className="h-[90vh] overflow-scroll space-y-6 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] scrollbar-none">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Filters</h2>
          <Button
            className="inline-block rounded-lg bg-near-black px-2.5 py-0.75 text-[9px] font-bold uppercase tracking-[0.12em] text-gold"
            variant="ghost"
            size="sm"
            onClick={clearFilters}
          >
            Clear
          </Button>
        </div>

        <Separator />

        <section>
          <h3 className="mb-3 font-medium">Collections</h3>
          <div className="space-y-3">
            {collections.map((collection) => (
              <label
                key={collection.slug}
                className="flex cursor-pointer items-center gap-3 text-sm"
              >
                <Checkbox
                  checked={isActive("collection", collection.slug)}
                  onCheckedChange={(checked) =>
                    updateFilter("collection", checked ? collection.slug : "")
                  }
                />
                {collection.name}
              </label>
            ))}
          </div>
        </section>

        <Separator />

        {categories && (
          <section>
            <h3 className="mb-3 font-medium">Category</h3>
            <div className="space-y-3">
              {categories.map((category) => (
                <label
                  key={category}
                  className="flex cursor-pointer items-center gap-3 text-xs"
                >
                  <Checkbox
                    checked={isActive("category", category)}
                    onCheckedChange={(checked) =>
                      updateFilter("category", checked ? category : "")
                    }
                  />
                  {category}
                </label>
              ))}
            </div>
          </section>
        )}

        <Separator />

        <section>
          <h3 className="mb-3 font-medium">Price Range</h3>

          {availablePrices.length > 0 ? (
            <>
              <p className="mb-3 text-xs text-gray-500">
                Available prices: {formatPrice(minAvailable)} –{" "}
                {formatPrice(maxAvailable)}
              </p>

              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  min="0"
                  placeholder="Min"
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-2 py-2 text-sm"
                />

                <input
                  type="number"
                  min="0"
                  placeholder="Max"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-2 py-2 text-sm"
                />
              </div>

              {minPrice &&
                maxPrice &&
                Number(minPrice) > Number(maxPrice) && (
                  <p className="mt-2 text-xs text-red-500">
                    Minimum price cannot exceed maximum price.
                  </p>
                )}

              <Button
                onClick={applyPriceRange}
                className="mt-3 w-full cursor-pointer bg-near-black text-gold hover:bg-near-black/90"
              >
                Apply Price
              </Button>
            </>
          ) : (
            <p className="text-xs text-gray-500">
              No prices available.
            </p>
          )}
        </section>

        <Separator />
      </div>
    </aside>
  );
};

export default ProductFiltersSidebar;
