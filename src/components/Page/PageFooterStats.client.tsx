"use client";

import { useEffect, useState } from "react";
import { PageFooterFun } from "src/components/Page/PageFooterFun.component";
import type { PublicCommunityStats } from "src/types/public-stats.types";

type PageFooterStatsClientProps = {
  variant?: "default" | "gradient";
};

export const PageFooterStatsClient = ({
  variant = "default",
}: PageFooterStatsClientProps) => {
  const [stats, setStats] = useState<PublicCommunityStats | null>(null);

  useEffect(() => {
    let cancelled = false;

    const loadStats = async () => {
      try {
        const response = await fetch("/api/public/community-stats");
        if (!response.ok) {
          return;
        }

        const data = (await response.json()) as PublicCommunityStats;
        if (!cancelled) {
          setStats(data);
        }
      } catch {
        return;
      }
    };

    void loadStats();

    return () => {
      cancelled = true;
    };
  }, []);

  if (!stats) {
    return null;
  }

  return <PageFooterFun stats={stats} variant={variant} />;
};
