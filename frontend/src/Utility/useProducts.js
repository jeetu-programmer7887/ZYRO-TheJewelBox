import { useCallback, useEffect, useRef, useState } from 'react';
import axios from 'axios';

const backendUrl = import.meta.env.VITE_BACKEND_URL;
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

// In-memory caches shared by every page, so going back to a page is instant
const categoryCache = new Map();   // category -> { items, total, page, hasMore, savedAt }
const productCache = new Map();    // _id -> product card data
const unavailableIds = new Set();  // removed / inactive products we already asked about
let newArrivalsCache = null;       // { items, savedAt }
let newArrivalsRequest = null;

const isFresh = (entry) => entry && Date.now() - entry.savedAt < CACHE_TTL;
const remember = (items) => items.forEach(p => productCache.set(p._id, p));

/**
 * Products of one category, loaded page by page from the server.
 * Call loadMore() when the customer scrolls to the end.
 */
export const useCategoryProducts = (category, pageSize = 12) => {
  const cached = categoryCache.get(category);
  const [state, setState] = useState(() => (isFresh(cached) ? cached : {
    items: [], total: 0, page: 0, hasMore: true,
  }));
  const [loading, setLoading] = useState(!isFresh(cached));
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const inFlight = useRef(false);

  const fetchPage = useCallback(async (page) => {
    const { data } = await axios.get(`${backendUrl}/api/products/list`, {
      params: { category, page, limit: pageSize },
    });
    if (!data.success) throw new Error(data.message || "Couldn't load products");
    remember(data.items);
    return data;
  }, [category, pageSize]);

  // First page (or reuse what's cached)
  useEffect(() => {
    let cancelled = false;
    const entry = categoryCache.get(category);
    if (isFresh(entry)) {
      setState(entry);
      setLoading(false);
      return;
    }

    setState({ items: [], total: 0, page: 0, hasMore: true });
    setLoading(true);
    setError(null);
    fetchPage(1)
      .then(data => {
        if (cancelled) return;
        const next = { items: data.items, total: data.total, page: 1, hasMore: data.hasMore, savedAt: Date.now() };
        categoryCache.set(category, next);
        setState(next);
      })
      .catch(err => { if (!cancelled) setError(err); })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, [category, fetchPage]);

  const loadMore = useCallback(async () => {
    if (inFlight.current || loading || !state.hasMore) return;
    inFlight.current = true;
    setLoadingMore(true);
    setError(null);
    try {
      const data = await fetchPage(state.page + 1);
      // Skip anything already shown (e.g. if a product was added meanwhile)
      const seen = new Set(state.items.map(p => p._id));
      const next = {
        items: [...state.items, ...data.items.filter(p => !seen.has(p._id))],
        total: data.total,
        page: state.page + 1,
        hasMore: data.hasMore,
        savedAt: Date.now(),
      };
      categoryCache.set(category, next);
      setState(next);
    } catch (err) {
      setError(err);
    } finally {
      inFlight.current = false;
      setLoadingMore(false);
    }
  }, [category, fetchPage, loading, state]);

  return { ...state, loading, loadingMore, error, loadMore };
};

/** Newest products from each category (home page and New Arrivals page). */
export const useNewArrivals = () => {
  const [items, setItems] = useState(() => (isFresh(newArrivalsCache) ? newArrivalsCache.items : []));
  const [loading, setLoading] = useState(!isFresh(newArrivalsCache));

  useEffect(() => {
    if (isFresh(newArrivalsCache)) return;
    let cancelled = false;

    // Both home-page sections mount together; share one request
    newArrivalsRequest ||= axios.get(`${backendUrl}/api/products/new-arrivals`)
      .then(({ data }) => {
        if (!data.success) throw new Error(data.message);
        remember(data.items);
        newArrivalsCache = { items: data.items, savedAt: Date.now() };
        return data.items;
      })
      .finally(() => { newArrivalsRequest = null; });

    newArrivalsRequest
      .then(list => { if (!cancelled) setItems(list); })
      .catch(() => { /* the page shows its empty state */ })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, []);

  return { items, loading };
};

/**
 * Card details for a list of product ids (the wishlist).
 * Only ids we haven't seen yet are fetched, so removing an item
 * never triggers a new request.
 */
export const useProductsByIds = (ids) => {
  const key = ids.join(',');
  const [, forceRender] = useState(0);
  const isMissing = (id) => !productCache.has(id) && !unavailableIds.has(id);
  const [loading, setLoading] = useState(() => ids.some(isMissing));

  useEffect(() => {
    const missing = ids.filter(isMissing);
    if (!missing.length) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);

    // The server accepts up to 100 ids per request
    const chunks = [];
    for (let i = 0; i < missing.length; i += 100) chunks.push(missing.slice(i, i + 100));

    Promise.all(chunks.map(chunk =>
      axios.get(`${backendUrl}/api/products/by-ids`, { params: { ids: chunk.join(',') } })
        .then(({ data }) => {
          if (!data.success) return;
          remember(data.items);
          chunk.forEach(id => { if (!productCache.has(id)) unavailableIds.add(id); });
        })
    ))
      .catch(() => { /* items that failed to load are simply not shown */ })
      .finally(() => {
        if (cancelled) return;
        setLoading(false);
        forceRender(n => n + 1);
      });

    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return {
    products: ids.map(id => productCache.get(id)).filter(Boolean),
    loading,
  };
};
