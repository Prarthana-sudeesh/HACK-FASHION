"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { paletteFit } from "@/lib/colors";
import { LinksProvider, type ShoppingQuery, type ShoppingResult } from "@/lib/shopping";
import { useStore } from "./Store";
import { Spinner, Swatch } from "./ui";

/** Search links (and real API listings when configured) for one piece. */
export function ShopLinks({ query, compact = false }: { query: ShoppingQuery; compact?: boolean }) {
  const { palette } = useStore();
  const [res, setRes] = useState<ShoppingResult | null>(null);
  const [loading, setLoading] = useState(true);
  const key = JSON.stringify(query);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    const q = JSON.parse(key) as ShoppingQuery;
    api
      .shopping(q)
      .catch(() => new LinksProvider().search(q)) // links work offline too
      .then((r) => {
        if (alive) setRes(r);
      })
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [key]);

  const fit = palette && query.colorHex ? paletteFit(query.colorHex, palette) : null;

  if (loading) return <Spinner label="Building searches" />;
  if (!res) return null;
  return (
    <div className="shoplinks">
      {fit && (
        <p className="small">
          {query.colorHex && <Swatch hex={query.colorHex} size={14} highlight={fit.score >= 0.7} />}{" "}
          {fit.score >= 0.7 ? <strong className="ok">In your palette.</strong> : <span className="muted">{fit.reason}.</span>}
        </p>
      )}
      {!compact && (
        <p className="muted small">
          Searches: {res.queries.map((q) => `“${q}”`).join(" · ")}
        </p>
      )}
      {res.products.length > 0 && (
        <ul className="products">
          {res.products.map((p) => (
            <li key={p.url}>
              <a href={p.url} target="_blank" rel="noopener noreferrer">
                {p.title}
              </a>{" "}
              <span className="mono">
                {p.price.currency} {p.price.value.toFixed(2)}
              </span>{" "}
              {p.condition && <span className="muted small">({p.condition})</span>}
            </li>
          ))}
        </ul>
      )}
      <ul className="links">
        {res.links.map((l) => (
          <li key={l.url}>
            <a href={l.url} target="_blank" rel="noopener noreferrer" className={l.secondHand ? "link-thrift" : ""}>
              {l.site}
              <span className="visually-hidden"> (opens in a new tab)</span>
            </a>
          </li>
        ))}
      </ul>
      <p className="muted small">{res.note}</p>
    </div>
  );
}
