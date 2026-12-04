"use client";

import { CmsImage } from "@/components/CmsImage";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { EntryPopup as EntryPopupContent, Image } from "@/lib/types";

type Slide =
  | {
      kind: "image";
      title: string;
      image?: Image | null;
      eyebrow?: string | null;
      copy?: string | null;
      ctaLabel?: string | null;
      ctaHref?: string | null;
    }
  | { kind: "video"; videoSrc: string; orientation: "portrait" | "landscape"; title: string };

export function EntryPopup({ content }: { content: EntryPopupContent }) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const closeButton = useRef<HTMLButtonElement>(null);

  const slides: Slide[] = [];
  for (const item of content.slides) {
    if (!item.active) continue;
    if (item.displayMode === "video") {
      const embed = getVideoEmbed(item.videoUrl ?? undefined);
      if (embed) slides.push({ kind: "video", ...embed, title: item.title });
    } else {
      slides.push({ kind: "image", ...item });
    }
  }

  useEffect(() => {
    if (!content.enabled || slides.length === 0) return;
    // Open only once the page has finished loading. Visitors close the popup with Esc,
    // and Esc during loading is also the browser's "stop" key: it would cancel every
    // image and video still downloading, leaving them blank for the rest of the visit.
    let timer: number | undefined;
    const show = () => {
      timer = window.setTimeout(() => {
        setActiveIndex(0);
        setOpen(true);
      }, 450);
    };
    if (document.readyState === "complete") show();
    else window.addEventListener("load", show, { once: true });
    return () => {
      window.removeEventListener("load", show);
      window.clearTimeout(timer);
    };
  }, [content.enabled, slides.length]);

  useEffect(() => {
    if (!open) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButton.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        // Handled here, so the browser does not also treat it as "stop loading the page".
        event.preventDefault();
        dismiss();
      }
      if (event.key === "ArrowLeft") {
        setActiveIndex((index) => (index - 1 + slides.length) % slides.length);
      }
      if (event.key === "ArrowRight") {
        setActiveIndex((index) => (index + 1) % slides.length);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
      previousFocus?.focus();
    };
  }, [open, slides.length]);

  const dismiss = () => {
    setOpen(false);
    setActiveIndex(0);
  };

  if (!open || slides.length === 0) return null;

  const currentIndex = activeIndex % slides.length;
  const currentSlide = slides[currentIndex];
  const isFullMediaSlide = currentSlide.kind === "video";
  const carouselControls = slides.length > 1 && (
    <nav
      className={`entry-popup-carousel-nav ${isFullMediaSlide ? "entry-popup-carousel-nav-overlay" : ""}`}
      aria-label="Điều hướng nội dung popup"
    >
      <button
        type="button"
        aria-label="Slide trước"
        onClick={() => setActiveIndex((currentIndex - 1 + slides.length) % slides.length)}
      >
        Trước
      </button>
      <div className="entry-popup-carousel-indicators">
        {slides.map((slide, index) => (
          <button
            key={`${slide.kind}-${index}`}
            type="button"
            aria-label={`Chuyển đến slide ${index + 1}`}
            aria-current={index === currentIndex ? "true" : undefined}
            onClick={() => setActiveIndex(index)}
          >
            {index + 1}
          </button>
        ))}
      </div>
      <button
        type="button"
        aria-label="Slide tiếp theo"
        onClick={() => setActiveIndex((currentIndex + 1) % slides.length)}
      >
        Sau
      </button>
    </nav>
  );

  return (
    <div
      className="entry-popup-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) dismiss();
      }}
    >
      <section
        className={`entry-popup ${currentSlide.kind === "image" && currentSlide.image ? "entry-popup-with-image" : ""} ${currentSlide.kind === "video" ? `entry-popup-video-slide entry-popup-${currentSlide.orientation}` : ""}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={currentSlide.kind === "image" ? "entry-popup-title" : undefined}
        aria-label={currentSlide.kind === "video" ? currentSlide.title : undefined}
      >
        <button
          ref={closeButton}
          className="entry-popup-close"
          type="button"
          onClick={dismiss}
          aria-label="Đóng thông báo"
        >
          Đóng
        </button>
        {currentSlide.kind === "video" && (
          <iframe
            className="entry-popup-video"
            src={currentSlide.videoSrc}
            title={currentSlide.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        )}
        {currentSlide.kind === "image" && (
          <>
            {currentSlide.image ? (
              <figure>
                <CmsImage image={currentSlide.image} sizes="(max-width: 900px) 100vw, 440px" priority />
              </figure>
            ) : null}
            <div className="entry-popup-content">
              {currentSlide.eyebrow ? <p className="label">{currentSlide.eyebrow}</p> : null}
              <h2 id="entry-popup-title">{currentSlide.title}</h2>
              {currentSlide.copy ? <p>{currentSlide.copy}</p> : null}
              <div className="entry-popup-actions">
                {currentSlide.ctaLabel && currentSlide.ctaHref ? (
                  <Link className="button-solid" href={currentSlide.ctaHref} onClick={dismiss}>
                    {currentSlide.ctaLabel}
                  </Link>
                ) : null}
                <button type="button" onClick={dismiss}>
                  {content.dismissLabel}
                </button>
              </div>
              {carouselControls}
            </div>
          </>
        )}
        {currentSlide.kind === "video" && carouselControls}
      </section>
    </div>
  );
}

function getVideoEmbed(value?: string):
  | { videoSrc: string; orientation: "portrait" | "landscape" }
  | undefined {
  if (!value) return undefined;

  try {
    const url = new URL(value);
    const host = url.hostname.replace(/^www\./, "");
    if (host === "youtu.be" || host === "youtube.com" || host === "youtube-nocookie.com") {
      const id = host === "youtu.be"
        ? url.pathname.slice(1).split("/")[0]
        : url.pathname === "/watch"
          ? url.searchParams.get("v")
          : url.pathname.match(/^\/(?:embed|shorts)\/([^/]+)/)?.[1];
      return id
        ? { videoSrc: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?rel=0`, orientation: "landscape" }
        : undefined;
    }

    if (host === "tiktok.com") {
      const id = url.pathname.match(/\/video\/(\d+)/)?.[1]
        ?? url.pathname.match(/^\/v\/(\d+)/)?.[1];
      return id
        ? { videoSrc: `https://www.tiktok.com/player/v1/${id}`, orientation: "portrait" }
        : undefined;
    }

    if (host === "instagram.com") {
      const match = url.pathname.match(/^\/(reel|reels|p|tv)\/([\w-]+)/);
      return match
        ? {
            videoSrc: `https://www.instagram.com/${match[1]}/${match[2]}/embed/`,
            orientation: "portrait",
          }
        : undefined;
    }

    if (["facebook.com", "m.facebook.com", "web.facebook.com", "fb.watch"].includes(host)) {
      if (!/\/(?:watch|videos|reel|reels|share\/v|share\/r)/.test(url.pathname) && host !== "fb.watch") {
        return undefined;
      }
      const facebookVideoUrl = new URL(value);
      const query = new URLSearchParams({
        href: facebookVideoUrl.toString(),
        show_text: "false",
        width: "1280",
      });
      return {
        videoSrc: `https://www.facebook.com/plugins/video.php?${query.toString()}`,
        orientation: "landscape",
      };
    }

    return undefined;
  } catch {
    return undefined;
  }
}
