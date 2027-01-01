import { useEffect, useMemo, useState } from 'react';

const API_BASE =
  import.meta.env.VITE_COINGECKO_API_BASE || 'https://api.coingecko.com/api/v3';
const WATCHLIST_KEY = 'crypto-price-tracker:watchlist';

const formatUsd = (value) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: value >= 1 ? 2 : 6,
  }).format(value ?? 0);

const formatCompactUsd = (value) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    notation: 'compact',
    maximumFractionDigits: 2,
  }).format(value ?? 0);

export default function App() {
  const [coins, setCoins] = useState([]);
  const [search, setSearch] = useState('');
  const [showWatchlistOnly, setShowWatchlistOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [watchlist, setWatchlist] = useState(() => {
    try {
      const saved = localStorage.getItem(WATCHLIST_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(WATCHLIST_KEY, JSON.stringify(watchlist));
    } catch {
      // Ignore storage quota errors
    }
  }, [watchlist]);

  const fetchMarkets = async (signal) => {
    setLoading(true);
    setError('');
    try {
      const url = `${API_BASE}/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=50&page=1&sparkline=false`;
      const response = await fetch(url, { signal });
      if (!response.ok) {
        throw new Error(`API returned status ${response.status}`);
      }
      const data = await response.json();
      setCoins(Array.isArray(data) ? data : []);
    } catch (err) {
      if (err.name !== 'AbortError') {
        setError('Unable to load market data right now. Please try again shortly.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    fetchMarkets(controller.signal);
    return () => controller.abort();
  }, []);

  const toggleWatchlist = (id) => {
    setWatchlist((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const filteredCoins = useMemo(() => {
    const query = search.trim().toLowerCase();
    return coins.filter((coin) => {
      if (showWatchlistOnly && !watchlist.includes(coin.id)) {
        return false;
      }
      if (!query) {
        return true;
      }
      return (
        coin.name.toLowerCase().includes(query) ||
        coin.symbol.toLowerCase().includes(query)
      );
    });
  }, [coins, search, showWatchlistOnly, watchlist]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900/70 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              Crypto Price Tracker
            </h1>
            <p className="text-sm text-slate-400">
              Live cryptocurrency prices, market cap, and watchlist
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name or symbol..."
              aria-label="Search cryptocurrencies"
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-amber-400 focus:outline-none sm:w-64"
            />
            <button
              type="button"
              onClick={() => setShowWatchlistOnly((prev) => !prev)}
              className={`rounded-lg border px-3 py-2 text-sm font-medium transition ${
                showWatchlistOnly
                  ? 'border-amber-400 bg-amber-400/15 text-amber-300'
                  : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-600'
              }`}
            >
              Watchlist ({watchlist.length})
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">
        {error && (
          <div className="mb-6 flex items-center justify-between rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => fetchMarkets()}
              className="rounded bg-rose-500/20 px-3 py-1 font-medium text-rose-100 hover:bg-rose-500/30"
            >
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-10 text-center text-slate-400">
            Loading market data...
          </div>
        ) : filteredCoins.length === 0 ? (
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-10 text-center text-slate-400">
            No cryptocurrencies match your current filter.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900/40">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-800 bg-slate-900/80 text-xs uppercase text-slate-400">
                <tr>
                  <th className="px-4 py-3">Watch</th>
                  <th className="px-4 py-3">#</th>
                  <th className="px-4 py-3">Asset</th>
                  <th className="px-4 py-3 text-right">Price</th>
                  <th className="px-4 py-3 text-right">24h %</th>
                  <th className="px-4 py-3 text-right">Market Cap</th>
                  <th className="px-4 py-3 text-right">24h Volume</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {filteredCoins.map((coin) => {
                  const change = coin.price_change_percentage_24h ?? 0;
                  const isPositive = change >= 0;
                  const isWatched = watchlist.includes(coin.id);

                  return (
                    <tr key={coin.id} className="hover:bg-slate-900/60">
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => toggleWatchlist(coin.id)}
                          aria-label={
                            isWatched
                              ? `Remove ${coin.name} from watchlist`
                              : `Add ${coin.name} to watchlist`
                          }
                          className={`text-lg leading-none ${
                            isWatched
                              ? 'text-amber-400'
                              : 'text-slate-600 hover:text-slate-300'
                          }`}
                        >
                          {isWatched ? '★' : '☆'}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-slate-400">
                        {coin.market_cap_rank ?? '-'}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={coin.image}
                            alt={coin.name}
                            className="h-6 w-6 rounded-full"
                            loading="lazy"
                          />
                          <div>
                            <div className="font-medium text-white">
                              {coin.name}
                            </div>
                            <div className="text-xs uppercase text-slate-400">
                              {coin.symbol}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-slate-100">
                        {formatUsd(coin.current_price)}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-mono ${
                          isPositive ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {isPositive ? '+' : ''}
                        {change.toFixed(2)}%
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-slate-300">
                        {formatCompactUsd(coin.market_cap)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-slate-400">
                        {formatCompactUsd(coin.total_volume)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}
