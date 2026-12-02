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
const two = (n: number) => String(n).padStart(2, "0");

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
 * A course's price, promotion-aware. `inline` fits spec lists and course rows; `offer` is the large
 * version for the enrollment panel. With an end time, both count down; at zero the regular price returns.
 */
export function CoursePrice({
  price,
  promotionPrice,
  promotionEndsAt,
  labels,
  variant = "inline",
  timer = true,
}: {
  price: string;
  promotionPrice?: string | null;
  promotionEndsAt?: string | null;
  labels: Labels;
  variant?: "inline" | "offer";
  /** Show the time left (inline variant); off where space is tight. */
  timer?: boolean;
}) {
  const left = useRemaining(promotionPrice ? promotionEndsAt : null);
  const active = Boolean(promotionPrice) && left !== 0;
  const regular = toNumber(price);
  const saving = active ? regular - toNumber(promotionPrice) : NaN;
  const percent = saving > 0 ? Math.round((saving / regular) * 100) : 0;
  const s = left == null ? null : Math.floor(left / 1000);
  const units = s == null ? null : { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), sec: s % 60 };
  const timed = active && Boolean(promotionEndsAt);

  if (variant === "inline") {
    if (!active) {
      return (
        <span className="price">
          <strong>{formatPrice(price)}</strong>
        </span>
      );
    }
    return (
      <span className="price price-promo">
        <strong>{formatPrice(promotionPrice)}</strong>
        <del>{formatPrice(price)}</del>
        {percent > 0 && <span className="price-cut">-{percent}%</span>}
        {timed && timer && (
          <span className="price-timer">
            {labels.promotionEndsLabel}{" "}
            <b>
              {units
                ? `${units.d > 0 ? `${units.d} ${labels.countdownDays} ` : ""}${two(units.h)}:${two(units.m)}:${two(units.sec)}`
                : "--:--:--"}
            </b>
          </span>
        )}
      </span>
    );
  }

  if (!active) {
    return (
      <div className="offer">
        <p className="offer-label">{labels.tuitionLabel}</p>
        <p className="offer-price">
          <strong>{formatPrice(price)}</strong>
        </p>
      </div>
    );
  }

  const tiles: [number | undefined, string][] = [
    [units?.d, labels.countdownDays],
    [units?.h, labels.countdownHours],
    [units?.m, labels.countdownMinutes],
    [units?.sec, labels.countdownSeconds],
  ];
  return (
    <div className="offer offer-promo">
      <p className="offer-label">{labels.promotionLabel}</p>
      <p className="offer-price">
        <strong>{formatPrice(promotionPrice)}</strong>
        {percent > 0 && (
          <span className="offer-sticker" aria-hidden="true">
            -{percent}%
          </span>
        )}
      </p>
      <p className="offer-was">
        <del>{formatPrice(price)}</del>
        {saving > 0 && (
          <span>
            {labels.savingLabel} {formatPrice(String(saving))}
          </span>
        )}
      </p>
      {timed && (
        <div className="offer-countdown">
          <p>{labels.promotionEndsLabel}</p>
          <ol role="timer" aria-live="off">
            {tiles.map(([value, unit]) => (
              <li key={unit}>
                <span>{value == null ? "--" : two(value)}</span>
                {unit}
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
