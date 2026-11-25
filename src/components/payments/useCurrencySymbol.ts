"use client";

import { useEffect, useState } from "react";
import { fetchSystemSettings } from "../../lib/admin-settings-api";
import { DEFAULT_CURRENCY_SYMBOL } from "../../utils/paymentAnalytics";

/**
 * The currency symbol configured in Settings → Payment Settings, falling back
 * to the default while it loads or when it cannot be read.
 */
export function useCurrencySymbol(): string {
  const [symbol, setSymbol] = useState(DEFAULT_CURRENCY_SYMBOL);

  useEffect(() => {
    let cancelled = false;
    fetchSystemSettings()
      .then((settings) => {
        const configured = settings?.payment?.currencySymbol;
        if (!cancelled && typeof configured === "string" && configured.trim()) {
          setSymbol(configured.trim());
        }
      })
      .catch(() => {
        /* keep the default symbol */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return symbol;
}
