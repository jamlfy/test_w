import { useEffect, useRef, useState } from 'react';

interface CityResult {
  displayName: string;
  city: string;
}

function mapResult(item: {
  display_name?: string;
  address?: Record<string, string | undefined>;
}): CityResult | null {
  const address = item.address ?? {};
  const city =
    address.city ||
    address.town ||
    address.village ||
    address.hamlet ||
    address.municipality ||
    '';
  if (!city) return null;
  return { city, displayName: item.display_name || city };
}

export function CitySearchField({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const [query, setQuery] = useState(value);
  const [lastValue, setLastValue] = useState(value);
  const [results, setResults] = useState<CityResult[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  if (value !== lastValue) {
    setLastValue(value);
    setQuery(value);
  }

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      abortRef.current?.abort();
    };
  }, []);

  const runSearch = (q: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    abortRef.current?.abort();
    if (q.trim().length < 2) {
      setResults([]);
      setLoading(false);
      setSearchError(null);
      return;
    }

    debounceRef.current = setTimeout(async () => {
      const controller = new AbortController();
      abortRef.current = controller;
      setLoading(true);
      setSearchError(null);
      try {
        const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=5&q=${encodeURIComponent(q)}`;
        const res = await fetch(url, {
          signal: controller.signal,
          headers: { Accept: 'application/json' },
        });
        if (!res.ok) throw new Error('search failed');
        const data = (await res.json()) as Array<{
          display_name?: string;
          address?: Record<string, string | undefined>;
        }>;
        const mapped = data
          .map(mapResult)
          .filter((x): x is CityResult => Boolean(x));
        const unique = Array.from(
          new Map(mapped.map((m) => [m.displayName, m])).values(),
        );
        setResults(unique);
        setOpen(true);
      } catch (e) {
        if ((e as { name?: string }).name === 'AbortError') return;
        setResults([]);
        setSearchError('No se pudo buscar la ciudad');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 350);
  };

  return (
    <label className="city-field">
      City
      <div className="city-search">
        <input
          value={query}
          onChange={(e) => {
            const next = e.target.value;
            setQuery(next);
            onChange(next);
            setOpen(true);
            runSearch(next);
          }}
          onFocus={() => {
            if (results.length > 0) setOpen(true);
          }}
          placeholder="Buscar ciudad"
          aria-label="City"
          autoComplete="address-level2"
        />
        {loading && <span className="city-hint">Buscando...</span>}
        {searchError && !loading && (
          <span className="city-hint error">{searchError}</span>
        )}
        {open && results.length > 0 && (
          <ul className="city-results" role="listbox">
            {results.map((r) => (
              <li key={r.displayName}>
                <button
                  type="button"
                  className="city-option"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    onChange(r.city);
                    setQuery(r.city);
                    setOpen(false);
                    setResults([]);
                  }}
                >
                  {r.displayName}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </label>
  );
}
