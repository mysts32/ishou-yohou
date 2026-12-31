"use client";

import { useCallback, useEffect, useState } from "react";

import {
  ArrowDown,
  ArrowUp,
  Bookmark,
  Check,
  ChevronDown,
  CloudDrizzle,
  CloudSun,
  Heart,
  MapPin,
  Menu,
  RefreshCw,
  Search,
  Shirt,
  Sparkles,
  Sun,
  Umbrella,
  Wind,
  X,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

type Location = {
  name: string;
  admin1?: string;
  country?: string;
  latitude: number;
  longitude: number;
  timezone?: string;
};
type Forecast = {
  daily: {
    temperature_2m_max: Array<number | null>;
    temperature_2m_min: Array<number | null>;
    precipitation_probability_max: Array<number | null>;
    weather_code: Array<number | null>;
    time: string[];
  };
  hourly: {
    time: string[];
    temperature_2m: Array<number | null>;
    weather_code: Array<number | null>;
  };
};
type Suggestion = {
  outfit: string;
  layer: string;
  reason: string;
  morning: string;
  noon: string;
  evening: string;
};
type Page = "home" | "favorites";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function toNumberArray(value: unknown): Array<number | null> {
  if (!Array.isArray(value)) return [];
  return value.map((item) =>
    typeof item === "number" && Number.isFinite(item) ? item : null,
  );
}

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => (typeof item === "string" ? item : ""));
}

function parseForecast(value: unknown): Forecast | null {
  if (!isRecord(value)) return null;
  const daily = value.daily;
  if (!isRecord(daily)) return null;
  const high = toNumberArray(daily.temperature_2m_max);
  const low = toNumberArray(daily.temperature_2m_min);
  if (typeof high[0] !== "number" || typeof low[0] !== "number") return null;
  const hourly: Record<string, unknown> = isRecord(value.hourly)
    ? value.hourly
    : {};
  return {
    daily: {
      temperature_2m_max: high,
      temperature_2m_min: low,
      precipitation_probability_max: toNumberArray(
        daily.precipitation_probability_max,
      ),
      weather_code: toNumberArray(daily.weather_code),
      time: toStringArray(daily.time),
    },
    hourly: {
      time: toStringArray(hourly.time),
      temperature_2m: toNumberArray(hourly.temperature_2m),
      weather_code: toNumberArray(hourly.weather_code),
    },
  };
}

const defaultLocation: Location = {
  name: "東京",
  admin1: "東京都",
  country: "日本",
  latitude: 35.6762,
  longitude: 139.6503,
  timezone: "Asia/Tokyo",
};
const weatherNames: Record<number, string> = {
  0: "快晴",
  1: "おおむね晴れ",
  2: "晴れ時々くもり",
  3: "くもり",
  45: "霧",
  48: "霧氷",
  51: "弱い霧雨",
  53: "霧雨",
  55: "強い霧雨",
  61: "弱い雨",
  63: "雨",
  65: "強い雨",
  71: "弱い雪",
  73: "雪",
  75: "強い雪",
  80: "にわか雨",
  81: "雨がち",
  82: "激しいにわか雨",
  95: "雷雨",
};

function WeatherIcon({
  code,
  className = "",
}: {
  code: number;
  className?: string;
}) {
  if (code >= 51 && code <= 82)
    return <CloudDrizzle aria-hidden="true" className={className} />;
  if (code >= 3 && code <= 48)
    return <CloudSun aria-hidden="true" className={className} />;
  return <Sun aria-hidden="true" className={className} />;
}

function LocationDialog({
  onClose,
  onSelect,
}: {
  onClose: () => void;
  onSelect: (location: Location) => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Location[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  async function search(event: React.FormEvent) {
    event.preventDefault();
    if (query.trim().length < 2) {
      setError("2文字以上で入力してください。");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const response = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query.trim())}&count=8&language=ja&format=json`,
      );
      if (!response.ok) throw new Error();
      const data = await response.json();
      setResults(data.results ?? []);
      if (!data.results?.length)
        setError(
          "地域が見つかりませんでした。別のキーワードをお試しください。",
        );
    } catch {
      setError("地域を検索できませんでした。通信環境をご確認ください。");
    } finally {
      setLoading(false);
    }
  }
  return (
    <div
      className="dialog-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="location-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
      >
        <div className="dialog-head">
          <div>
            <span className="eyebrow">LOCATION</span>
            <h2 id="dialog-title">地域を設定</h2>
          </div>
          <button className="icon-button" aria-label="閉じる" onClick={onClose}>
            <X size={19} />
          </button>
        </div>
        <form className="search-form" onSubmit={search}>
          <label className="sr-only" htmlFor="location-search">
            地域名
          </label>
          <Search size={18} />
          <input
            id="location-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="都市名・地域名を入力"
            autoFocus
          />
          <button className="button button-primary" disabled={loading}>
            {loading ? "検索中…" : "検索"}
          </button>
        </form>
        {error && (
          <p className="inline-error" role="status">
            {error}
          </p>
        )}
        <div className="search-results">
          {results.map((item) => (
            <button
              className="result-row"
              key={`${item.latitude}-${item.longitude}`}
              onClick={() => onSelect(item)}
            >
              <MapPin size={17} />
              <span>
                <strong>{item.name}</strong>
                <small>
                  {[item.admin1, item.country].filter(Boolean).join(" · ")}
                </small>
              </span>
              <span className="result-arrow">→</span>
            </button>
          ))}
        </div>
        <p className="dialog-footnote">地域データ：Open-Meteo Geocoding API</p>
      </section>
    </div>
  );
}

function Header({
  onLogin,
  user,
  onLogout,
  page,
  setPage,
}: {
  onLogin: () => void;
  user: { id: string; email?: string } | null;
  onLogout: () => void;
  page: Page;
  setPage: (page: Page) => void;
}) {
  return (
    <header className="site-header">
      <a className="brand" href="/" onClick={() => setPage("home")}>
        <span className="brand-mark">
          <CloudSun size={21} />
        </span>
        <span>
          衣装予報
          <small>WEAR THE WEATHER</small>
        </span>
      </a>

      <nav className="header-nav">
        <button
          type="button"
          className={page === "home" ? "active" : ""}
          onClick={() => setPage("home")}
        >
          今日の予報
        </button>
        <button
          type="button"
          className={page === "favorites" ? "active" : ""}
          onClick={() => setPage("favorites")}
        >
          お気に入り
        </button>
      </nav>

      {user ? (
        <div className="login-link">
          <span className="avatar">
            {user.email?.charAt(0).toUpperCase() || "U"}
          </span>
          <span>{user.email || "ログイン中"}</span>
          <button type="button" onClick={onLogout}>
            ログアウト
          </button>
        </div>
      ) : (
        <button className="login-link" onClick={onLogin}>
          <span className="avatar">M</span>
          <span>ログイン</span>
          <ChevronDown size={14} />
        </button>
      )}

      <button className="mobile-menu" aria-label="メニュー">
        <Menu size={21} />
      </button>
    </header>
  );
}

function AuthNotice({
  mode,
  onChange,
}: {
  mode: "login" | "signup";
  onChange: (mode: "login" | "signup" | null) => void;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: "https://ishou-yohou.vercel.app",
          },
        });

        if (error) throw error;

        if (data.session) {
          onChange(null);
        } else {
          setMessage("確認メールを送信しました。メールをご確認ください。");
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) throw error;
        onChange(null);
      }
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "認証に失敗しました。",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="dialog-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onChange(null);
      }}
    >
      <section
        className="auth-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-title"
      >
        <button
          className="icon-button auth-close"
          aria-label="閉じる"
          onClick={() => onChange(null)}
        >
          <X size={19} />
        </button>
        <div className="auth-emblem">
          <Bookmark size={22} />
        </div>
        <span className="eyebrow">YOUR PERSONAL FORECAST</span>
        <h2 id="auth-title">
          {mode === "login" ? "おかえりなさい" : "アカウントを作成"}
        </h2>
        <p>お気に入り地域を保存するには、アカウント連携が必要です。</p>

        <form onSubmit={handleSubmit}>
          <label>
            メールアドレス
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              required
            />
          </label>
          <label>
            パスワード
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="8文字以上"
              minLength={8}
              required
            />
          </label>
          <button
            className="button button-primary full-width"
            type="submit"
            disabled={loading}
          >
            {loading ? "処理中…" : mode === "login" ? "ログイン" : "新規登録"}
          </button>
        </form>

        {message && (
          <p className="setup-note" role="status">
            {message}
          </p>
        )}

        <button
          className="text-button"
          onClick={() => onChange(mode === "login" ? "signup" : "login")}
        >
          {mode === "login"
            ? "アカウントをお持ちでない方はこちら"
            : "すでに登録済みの方はこちら"}
        </button>
      </section>
    </div>
  );
}

export default function WardrobeApp() {
  const [location, setLocation] = useState<Location>(defaultLocation);
  const [forecast, setForecast] = useState<Forecast | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showLocation, setShowLocation] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "signup" | null>(null);
  const [page, setPage] = useState<Page>("home");
  const [favorites, setFavorites] = useState<Location[]>([]);
  const [favoriteError, setFavoriteError] = useState("");
  const [favoriteLoading, setFavoriteLoading] = useState(false);
  const [user, setUser] = useState<{ id: string; email?: string } | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  // Gemini AIによる服装提案
  const [aiSuggestion, setAiSuggestion] = useState<Suggestion | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");
  const [aiRetry, setAiRetry] = useState(0);
  const isFavorite = favorites.some(
    (item) =>
      item.latitude === location.latitude &&
      item.longitude === location.longitude,
  );
  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (mounted) {
        setUser(
          session?.user
            ? {
                id: session.user.id,
                email: session.user.email,
              }
            : null,
        );
        setAuthLoading(false);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(
        session?.user
          ? {
              id: session.user.id,
              email: session.user.email,
            }
          : null,
      );
      setAuthLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);
  // ログインユーザーのお気に入りを取得
  useEffect(() => {
    if (authLoading) return;

    setFavoriteError("");

    if (!user) {
      setFavorites([]);
      return;
    }

    const userId = user.id;
    let mounted = true;

    async function loadFavorites() {
      const { data, error } = await supabase
        .from("favorite_locations")
        .select("location_name, latitude, longitude")
        .eq("user_id", userId);

      if (error) {
        console.error("お気に入りの取得に失敗しました:", error.message);
        if (mounted) setFavoriteError("お気に入りを読み込めませんでした。");
        return;
      }

      if (mounted && data) {
        setFavorites(
          data.map((item) => ({
            name: item.location_name,
            latitude: item.latitude,
            longitude: item.longitude,
          })),
        );
      }
    }

    loadFavorites();

    return () => {
      mounted = false;
    };
  }, [user, authLoading]);
  const fetchForecast = useCallback(async (place: Location) => {
    setLoading(true);
    setError("");
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&hourly=temperature_2m,weather_code&forecast_days=1&timezone=${encodeURIComponent(place.timezone || "auto")}`;
      const response = await fetch(url);
      if (!response.ok) throw new Error();
      const data = parseForecast(await response.json());
      if (!data) throw new Error("Invalid forecast response");
      setForecast(data);
    } catch {
      setError(
        "天気情報を取得できませんでした。時間をおいて再度お試しください。",
      );
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    fetchForecast(location);
  }, [location, fetchForecast]);
  // Gemini AIによる服装提案
  const fetchAiSuggestion = useCallback(
    async (signal: AbortSignal) => {
      if (!forecast) return;

      setAiSuggestion(null);
      setAiError("");
      setAiLoading(true);

      try {
        const hourlyTemps = forecast.hourly.temperature_2m;
        const hourlyTimes = forecast.hourly.time;

        const getPeriodTemp = (time: string) => {
          const idx = hourlyTimes.findIndex(
            (value) => value.slice(11, 16) === time,
          );

          const temp = idx >= 0 ? hourlyTemps[idx] : null;

          return typeof temp === "number" ? Math.round(temp) : null;
        };

        const response = await fetch("/api/outfit", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          signal,
          body: JSON.stringify({
            weather:
              weatherNames[forecast.daily.weather_code[0] ?? -1] || "くもり",
            high: forecast.daily.temperature_2m_max[0],
            low: forecast.daily.temperature_2m_min[0],
            rain: forecast.daily.precipitation_probability_max[0],
            morning: getPeriodTemp("08:00"),
            afternoon: getPeriodTemp("13:00"),
            evening: getPeriodTemp("20:00"),
          }),
        });

        if (!response.ok) {
          throw new Error("Gemini APIとの通信に失敗しました。");
        }

        const data = await response.json();

        setAiSuggestion({
          outfit: data.outfit,
          layer: data.layer,
          reason: data.reason,
          morning: data.periods.morning,
          noon: data.periods.afternoon,
          evening: data.periods.evening,
        });
      } catch (error) {
        if (signal.aborted) return;

        console.error("AI outfit error:", error);
        setAiError("服装提案を取得できませんでした。再度お試しください。");
      } finally {
        if (!signal.aborted) {
          setAiLoading(false);
        }
      }
    },
    [forecast],
  );

  useEffect(() => {
    if (!forecast) return;

    const controller = new AbortController();

    fetchAiSuggestion(controller.signal);

    return () => {
      controller.abort();
    };
  }, [forecast, fetchAiSuggestion, aiRetry]);

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();

    if (error) {
      console.error("ログアウトに失敗しました:", error.message);
      return;
    }

    setAuthMode(null);
    setPage("home");
  };

  const toggleFavorite = async () => {
    if (!user) {
      setAuthMode("login");
      return;
    }
    if (favoriteLoading) return;

    const userId = user.id;
    setFavoriteLoading(true);
    setFavoriteError("");

    try {
      if (isFavorite) {
        const { error } = await supabase
          .from("favorite_locations")
          .delete()
          .eq("user_id", userId)
          .eq("latitude", location.latitude)
          .eq("longitude", location.longitude);

        if (error) {
          console.error("お気に入りの削除に失敗しました:", error.message);
          setFavoriteError("お気に入りを削除できませんでした。");
        } else {
          setFavorites((current) =>
            current.filter(
              (item) =>
                item.latitude !== location.latitude ||
                item.longitude !== location.longitude,
            ),
          );
        }
      } else {
        const { error } = await supabase.from("favorite_locations").insert({
          user_id: userId,
          location_name: location.name,
          latitude: location.latitude,
          longitude: location.longitude,
        });

        if (error) {
          console.error("お気に入りの登録に失敗しました:", error.message);
          setFavoriteError("お気に入りを登録できませんでした。");
        } else {
          setFavorites((current) => [...current, location]);
        }
      }
    } catch (error) {
      console.error("お気に入りの更新に失敗しました:", error);
      setFavoriteError("お気に入りを更新できませんでした。");
    } finally {
      setFavoriteLoading(false);
    }
  };

  const selectLocation = (place: Location) => {
    setLocation(place);
    try {
      localStorage.setItem("wardrobe-location-v1", JSON.stringify(place));
    } catch {
      /* Storage may be unavailable. */
    }
    setShowLocation(false);
    setPage("home");
  };
  const dateLabel = new Intl.DateTimeFormat("ja-JP", {
    month: "long",
    day: "numeric",
    weekday: "long",
    timeZone: "Asia/Tokyo",
  }).format(new Date());

  const high = forecast?.daily?.temperature_2m_max?.[0];
  const low = forecast?.daily?.temperature_2m_min?.[0];
  const rain = forecast?.daily?.precipitation_probability_max?.[0];
  const hourlyTemps = forecast?.hourly?.temperature_2m ?? [];
  const hourlyTimes = forecast?.hourly?.time ?? [];

  const periods = [
    {
      label: "朝",
      time: "08:00",
      advice: aiSuggestion?.morning ?? "提案を準備中です",
      icon: "morning",
    },
    {
      label: "昼",
      time: "13:00",
      advice: aiSuggestion?.noon ?? "提案を準備中です",
      icon: "noon",
    },
    {
      label: "夜",
      time: "20:00",
      advice: aiSuggestion?.evening ?? "提案を準備中です",
      icon: "evening",
    },
  ];

  const periodTemp = (time: string) => {
    const idx = hourlyTimes.findIndex((value) => value.slice(11, 16) === time);
    const temp = idx >= 0 ? hourlyTemps[idx] : null;
    return typeof temp === "number" && Number.isFinite(temp)
      ? Math.round(temp)
      : null;
  };
  const weatherCode = forecast?.daily?.weather_code?.[0] ?? 1;

  return (
    <div className="app-shell">
      <Header
        onLogin={() => setAuthMode("login")}
        user={user}
        onLogout={handleLogout}
        page={page}
        setPage={setPage}
      />
      <main className="main-content">
        {favoriteError && (
          <p className="favorite-error" role="alert">
            {favoriteError}
          </p>
        )}
        {page === "home" ? (
          <>
            <div className="page-heading">
              <div>
                <div className="eyebrow">YOUR DAILY WEATHER & STYLE</div>
                <h1>
                  今日の服装予報<span className="heading-dot">.</span>
                </h1>
                <p className="date-line">
                  {dateLabel} <span className="date-separator">/</span>{" "}
                  気温に合わせて、心地よい一日を。
                </p>
              </div>
              <button
                className="button button-outline location-button"
                onClick={() => setShowLocation(true)}
              >
                <MapPin size={16} />
                {location.name}
                <span className="location-admin">
                  {location.admin1 || location.country}
                </span>
                <ChevronDown size={15} />
              </button>
            </div>

            {error && (
              <div className="error-banner" role="alert">
                <span>{error}</span>
                <button
                  className="button button-outline"
                  onClick={() => fetchForecast(location)}
                >
                  <RefreshCw size={15} />
                  再取得
                </button>
              </div>
            )}

            <section className="top-grid" aria-label="今日の天気と服装">
              <article className="weather-card">
                <div className="card-topline">
                  <span className="section-kicker">TODAY&apos;S WEATHER</span>
                  <button
                    className="refresh-button"
                    aria-label="天気を再取得"
                    onClick={() => fetchForecast(location)}
                  >
                    <RefreshCw size={15} />
                  </button>
                </div>
                <div className="weather-main">
                  <div>
                    <div className="weather-description">
                      {loading
                        ? "天気を確認中"
                        : weatherNames[weatherCode] || "くもり"}
                    </div>
                    <div className="temperature-range">
                      <strong>{loading ? "—" : Math.round(high ?? 0)}°</strong>
                      <span className="temp-divider">/</span>
                      <span>{loading ? "—" : Math.round(low ?? 0)}°</span>
                    </div>
                  </div>
                  <div className="weather-art">
                    <div className="sun-disc" />
                    <CloudSun size={67} strokeWidth={1.25} />
                  </div>
                </div>
                <div className="weather-metrics">
                  <div className="metric">
                    <span>
                      <ArrowUp size={14} />
                      最高気温
                    </span>
                    <strong>
                      {loading ? "—" : `${Math.round(high ?? 0)}°`}
                    </strong>
                  </div>
                  <div className="metric">
                    <span>
                      <ArrowDown size={14} />
                      最低気温
                    </span>
                    <strong>
                      {loading ? "—" : `${Math.round(low ?? 0)}°`}
                    </strong>
                  </div>
                  <div className="metric">
                    <span>
                      <Umbrella size={14} />
                      降水確率
                    </span>
                    <strong>{loading ? "—" : `${rain ?? 0}%`}</strong>
                  </div>
                </div>
                <div className="weather-source">
                  <span className="live-dot" /> Open-Meteo · {location.name}
                </div>
              </article>
              <article className="outfit-card">
                <div className="outfit-head">
                  <div>
                    <div className="section-kicker">TODAY&apos;S OUTFIT</div>
                    <h2>きょうのおすすめ</h2>
                  </div>
                  <span className="ai-badge">
                    <Sparkles size={13} />
                    STYLE NOTE
                  </span>
                </div>

                {aiLoading && (
                  <p className="setup-note" role="status">
                    <Sparkles size={14} />
                    今日の天気に合わせて服装を考えています...
                  </p>
                )}

                {aiError && (
                  <div className="error-banner" role="alert">
                    <span>{aiError}</span>
                    <button
                      className="button button-outline"
                      onClick={() => setAiRetry((current) => current + 1)}
                    >
                      <RefreshCw size={15} />
                      再試行
                    </button>
                  </div>
                )}

                <div className="outfit-feature">
                  <div className="hanger-icon">
                    <Shirt size={30} strokeWidth={1.4} />
                  </div>
                  <div>
                    <span className="feature-label">COORDINATE</span>
                    <p className="outfit-copy">
                      {aiSuggestion?.outfit ?? "提案を準備中です"}
                    </p>
                  </div>
                </div>

                <div className="outerwear-row">
                  <div className="outerwear-icon">
                    <Wind size={18} />
                  </div>
                  <div>
                    <span className="feature-label">おすすめのアウター</span>
                    <strong>{aiSuggestion?.layer ?? "提案を準備中です"}</strong>
                  </div>
                  <span className="layer-status">
                    {aiSuggestion
                      ? aiSuggestion.layer === "羽織りなし"
                        ? "不要"
                        : "あると安心"
                      : "—"}
                  </span>
                </div>

                <div className="reason-box">
                  <span className="reason-mark">
                    <Sparkles size={14} />
                  </span>
                  <p>{aiSuggestion?.reason ?? "提案を準備中です"}</p>
                </div>

                <div className="suggestion-note">
                  気温に合わせたスタイルの目安です
                </div>
              </article>
            </section>

            <section className="daypart-section">
              <div className="section-heading">
                <div>
                  <span className="section-kicker">THROUGH THE DAY</span>
                  <h2>時間帯別の気温・服装アドバイス</h2>
                </div>
                <span className="temperature-unit">
                  気温 <span>°C</span>
                </span>
              </div>
              <div className="daypart-grid">
                {periods.map((period, index) => (
                  <article className="daypart-card" key={period.label}>
                    <div className="daypart-top">
                      <div className={`daypart-icon ${period.icon}`}>
                        {index === 0 ? (
                          <Sun size={19} />
                        ) : index === 1 ? (
                          <CloudSun size={20} />
                        ) : (
                          <CloudDrizzle size={19} />
                        )}
                      </div>
                      <div className="daypart-title">
                        <strong>{period.label}</strong>
                        <span>{period.time}</span>
                      </div>
                      <span className="daypart-temperature">
                        {loading
                          ? "—"
                          : `${periodTemp(period.time) ?? (index === 0 ? low : index === 1 ? high : low) ?? 0}°`}
                      </span>
                    </div>
                    <p>{period.advice}</p>
                  </article>
                ))}
              </div>
            </section>

            <section className="bottom-bar">
              <div className="bottom-copy">
                <span className="bottom-icon">
                  <Heart size={16} />
                </span>
                <span>
                  <strong>よく見る地域を保存</strong>
                  <small>お気に入りに登録して、いつでもすぐにチェック。</small>
                </span>
              </div>
              <button
                className={
                  isFavorite
                    ? "button button-outline saved-button"
                    : "button button-primary"
                }
                onClick={toggleFavorite}
                disabled={favoriteLoading}
                aria-label={
                  isFavorite ? "お気に入りから削除" : "お気に入りに追加"
                }
              >
                {favoriteLoading ? (
                  "更新中…"
                ) : isFavorite ? (
                  <>
                    <Check size={16} />
                    登録済み
                  </>
                ) : (
                  <>
                    <Bookmark size={15} />
                    お気に入りに追加
                  </>
                )}
              </button>
            </section>
            {user && favorites.length > 0 && (
              <section className="favorite-list">
                <div className="section-heading">
                  <div>
                    <span className="section-kicker">FAVORITES</span>
                    <h2>お気に入り地域</h2>
                  </div>
                </div>

                <div className="favorite-items">
                  {favorites.map((item) => (
                    <button
                      key={`${item.latitude}-${item.longitude}`}
                      className="button button-outline"
                      onClick={() => selectLocation(item)}
                    >
                      <MapPin size={15} />
                      {item.name}
                    </button>
                  ))}
                </div>
              </section>
            )}
          </>
        ) : (
          <section className="favorite-list" aria-labelledby="favorites-title">
            <div className="page-heading">
              <div>
                <div className="eyebrow">YOUR SAVED PLACES</div>
                <h1 id="favorites-title">お気に入り</h1>
                <p className="date-line">
                  よく見る地域を登録して、いつでも確認できます。
                </p>
              </div>
            </div>

            {favorites.length > 0 ? (
              <div className="favorite-items">
                {favorites.map((item) => (
                  <button
                    key={`${item.latitude}-${item.longitude}`}
                    className="button button-outline"
                    onClick={() => selectLocation(item)}
                  >
                    <MapPin size={15} />
                    {item.name}
                  </button>
                ))}
              </div>
            ) : (
              <p className="date-line">
                {user
                  ? "お気に入りに登録した地域はまだありません。「今日の予報」から地域を保存できます。"
                  : "ログインすると、お気に入り地域を保存できます。"}
              </p>
            )}
          </section>
        )}
        <footer className="app-footer">
          <span>服選びに、天気のヒントを。</span>
          <span>
            WEAR THE WEATHER <span className="footer-dot">·</span> OPEN-METEO
          </span>
        </footer>
      </main>

      {showLocation && (
        <LocationDialog
          onClose={() => setShowLocation(false)}
          onSelect={selectLocation}
        />
      )}
      {authMode && <AuthNotice mode={authMode} onChange={setAuthMode} />}
    </div>
  );
}
