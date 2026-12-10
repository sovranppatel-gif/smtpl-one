import { useCallback, useEffect, useMemo, useState } from "react";
import { fetchPublicCategories } from "../utils/marketplaceApi.js";

/**
 * Loads live public service categories from /api/marketplace/categories.
 * Never overrides intentional empty backend results with hardcoded data.
 */
export function usePublicServicesCatalog({
  visibility = "all",
  includeSubcategories = true,
  useNetworkFallbackCache = false,
} = {}) {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [fromCache, setFromCache] = useState(false);

  const reload = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetchPublicCategories({
        visibility,
        includeSubcategories,
        useNetworkFallbackCache,
      });
      setCategories(Array.isArray(res.categories) ? res.categories : []);
      setFromCache(Boolean(res.fromCache));
      if (res.fromCache && res.networkError) {
        setError(res.networkError);
      }
    } catch (err) {
      setError(err.message || "Unable to load services catalog.");
    } finally {
      setLoading(false);
    }
  }, [visibility, includeSubcategories, useNetworkFallbackCache]);

  useEffect(() => {
    reload();
  }, [reload]);

  const landingCategories = useMemo(
    () => categories.filter((cat) => cat.showOnLandingPage !== false),
    [categories]
  );

  const navigationCategories = useMemo(
    () => categories.filter((cat) => cat.showInNavigation !== false),
    [categories]
  );

  return {
    categories,
    landingCategories,
    navigationCategories,
    loading,
    error,
    fromCache,
    reload,
  };
}
