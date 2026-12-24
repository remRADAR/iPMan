"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const CINEMA_LOGO = "/branding/iPMAN%20cinema%20logo%20%E2%80%93%2024%20Dec%202026%2C%207.44%20pm.png";

export function CinemaSignalMark({
  className = "",
  priority = false,
}: {
  className?: string;
  priority?: boolean;
}) {
  return (
    <span className={`cinema-signal-mark ${className}`} aria-label="iPMAN">
      <span className="cinema-signal-mark__halo" aria-hidden="true" />
      <Image
        src={CINEMA_LOGO}
        alt="iPMAN cinema"
        width={1408}
        height={480}
        priority={priority}
        unoptimized
        className="cinema-signal-mark__image"
      />
      <span className="cinema-signal-mark__scan" aria-hidden="true" />
    </span>
  );
}

export function CinemaSignalPreloader() {
  const pathname = usePathname();
  const firstPath = useRef(pathname);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    let hideTimer: ReturnType<typeof setTimeout> | undefined;
    const hide = () => {
      window.clearTimeout(hideTimer);
      hideTimer = window.setTimeout(() => setVisible(false), 420);
    };

    const safetyTimer = window.setTimeout(hide, 1800);
    if (document.readyState === "complete") {
      hide();
    } else {
      window.addEventListener("load", hide, { once: true });
    }

    return () => {
      window.clearTimeout(safetyTimer);
      window.clearTimeout(hideTimer);
      window.removeEventListener("load", hide);
    };
  }, []);

  useEffect(() => {
    if (firstPath.current === pathname) {
      firstPath.current = pathname;
      return;
    }
    firstPath.current = pathname;
    setVisible(true);
    const timer = window.setTimeout(() => setVisible(false), 760);
    return () => window.clearTimeout(timer);
  }, [pathname]);

  if (!visible) return null;

  return (
    <div className="cinema-preloader" role="status" aria-label="Loading iPMAN">
      <div className="cinema-preloader__stage">
        <CinemaSignalMark className="cinema-preloader__logo" priority />
        <span className="cinema-preloader__caption">TUNING THE SIGNAL</span>
        <span className="cinema-preloader__track" aria-hidden="true">
          <span />
        </span>
      </div>
    </div>
  );
}
