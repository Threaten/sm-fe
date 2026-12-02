"use client";

import { useEffect, useState } from "react";
import { formatPrice } from "@/components/Price";
import type { CoursesPage } from "@/lib/types";

type Labels = Pick<
  CoursesPage["detail"],
  | "tuitionLabel"
  | "promotionLabel"
  | "savingLabel"
  | "promotionEndsLabel"
  | "countdownDays"
  | "countdownHours"
  | "countdownMinutes"
  | "countdownSeconds"
>;

const toNumber = (value?: string | null) => {
  const text = String(value ?? "").trim();
  return /^[\d.,\s]+$/.test(text) ? Number(text.replace(/[.,\s]/g, "")) : NaN;
};

/** Milliseconds left until `endsAt`, ticking every second; null before the first client render. */
function useRemaining(endsAt?: string | null) {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    if (!endsAt) return;
    const end = Date.parse(endsAt);
    if (Number.isNaN(end)) return;
    const tick = () => setLeft(Math.max(0, end - Date.now()));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [endsAt]);
  return left;
}

/**
 * The course price as an offer: the promotion price large, the regular price crossed out, the saving,
 * and a countdown to the promotion's end. When the countdown reaches zero, the regular price returns.
 */
export function PromoOffer({
  price,
  promotionPrice,
  promotionEndsAt,
  labels,
}: {
  price: string;
  promotionPrice?: string | null;
  promotionEndsAt?: string | null;
  labels: Labels;
}) {
  const left = useRemaining(promotionPrice ? promotionEndsAt : null);
  const expired = left === 0;

  if (!promotionPrice || expired) {
    return (
      <div className="offer">
        <p className="offer-label">{labels.tuitionLabel}</p>
        <p className="offer-price">
          <strong>{formatPrice(price)}</strong>
        </p>
      </div>
    );
  }

  const saving = toNumber(price) - toNumber(promotionPrice);
  const seconds = left == null ? null : Math.floor(left / 1000);
  const parts: [number | null, string][] = [
    [seconds == null ? null : Math.floor(seconds / 86400), labels.countdownDays],
    [seconds == null ? null : Math.floor((seconds % 86400) / 3600), labels.countdownHours],
    [seconds == null ? null : Math.floor((seconds % 3600) / 60), labels.countdownMinutes],
    [seconds == null ? null : seconds % 60, labels.countdownSeconds],
  ];

  return (
    <div className="offer offer-promo">
      <p className="offer-label">{labels.promotionLabel}</p>
      <p className="offer-price">
        <strong>{formatPrice(promotionPrice)}</strong>
        <del>{formatPrice(price)}</del>
      </p>
      {saving > 0 && (
        <p className="offer-saving">
          {labels.savingLabel} {formatPrice(String(saving))}
        </p>
      )}
      {promotionEndsAt && (
        <div className="offer-countdown">
          <p>{labels.promotionEndsLabel}</p>
          <ol role="timer" aria-live="off">
            {parts.map(([value, unit]) => (
              <li key={unit}>
                <span>{value == null ? "--" : String(value).padStart(2, "0")}</span>
                {unit}
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
