"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import gsap from "gsap";
import { ScrollSmoother } from "gsap/ScrollSmoother";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger, ScrollSmoother);

export default function SmoothScroll({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const pathname = usePathname();
  const isStaff = pathname === "/staff" || pathname.startsWith("/staff/");

  useEffect(() => {
    if (
      isStaff ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      window.matchMedia("(max-width: 640px)").matches
    ) {
      return;
    }

    const existingSmoother = ScrollSmoother.get();
    existingSmoother?.kill();

    const smoother = ScrollSmoother.create({
      wrapper: "#smooth-wrapper",
      content: "#smooth-content",
      smooth: 0.9,
      smoothTouch: 0.1,
      effects: false,
      normalizeScroll: true,
    });

    return () => {
      smoother.kill();
    };
  }, [isStaff]);

  useEffect(() => {
    // Catalogs restore their own filters and position once their grid has mounted.
    if (["/catalog", "/equipment", "/catalog/equipment", "/accessories"].includes(pathname)) return;
    const smoother = ScrollSmoother.get();

    if (!smoother) {
      window.scrollTo({ top: 0, behavior: "auto" });
      return;
    }

    smoother.scrollTo(0, false);
    ScrollTrigger.refresh();
  }, [pathname]);

  return (
    <div id="smooth-wrapper">
      <div id="fixed-layer" />
      <div id="smooth-content">{children}</div>
    </div>
  );
}
