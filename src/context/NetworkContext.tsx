"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useCallback,
  type ReactNode,
} from "react";

export type NetworkStatus = "online-healthy" | "degraded" | "offline";

interface NetworkContextValue {
  status: NetworkStatus;
  isOnline: boolean;
  isDegraded: boolean;
  isOffline: boolean;
  justRecovered: boolean;
  recheckNow: () => Promise<void>;
  reportNetworkSuccess: (latencyMs?: number) => void;
  reportNetworkFailure: () => void;
}

interface NetworkInformation extends EventTarget {
  effectiveType?: "slow-2g" | "2g" | "3g" | "4g";
  rtt?: number;
  addEventListener(type: "change", listener: () => void): void;
  removeEventListener(type: "change", listener: () => void): void;
}

type NavigatorWithConnection = Navigator & {
  connection?: NetworkInformation;
};

const NetworkContext = createContext<NetworkContextValue | null>(null);

const STATIC_PING_URL = "/ping.txt";
const SLOW_THRESHOLD_MS = 2500; // Disesuaikan untuk kondisi jaringan kepulauan (Anambas)
const PROBE_TIMEOUT_MS = 5000;

export function NetworkProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<NetworkStatus>("online-healthy");
  const [justRecovered, setJustRecovered] = useState(false);

  const failCountRef = useRef(0);
  const statusRef = useRef<NetworkStatus>("online-healthy");
  const isProbingRef = useRef(false);

  const transitionTo = useCallback((next: NetworkStatus) => {
    if (statusRef.current !== "online-healthy" && next === "online-healthy") {
      setJustRecovered(true);
      setTimeout(() => setJustRecovered(false), 3500);
    }
    statusRef.current = next;
    setStatus(next);
  }, []);

  const reportNetworkSuccess = useCallback(
    (latencyMs = 0) => {
      failCountRef.current = 0;
      if (latencyMs > SLOW_THRESHOLD_MS) {
        transitionTo("degraded");
      } else if (statusRef.current !== "online-healthy") {
        transitionTo("online-healthy");
      }
    },
    [transitionTo]
  );

  const reportNetworkFailure = useCallback(() => {
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      failCountRef.current = 2;
      transitionTo("offline");
      return;
    }
    failCountRef.current += 1;
    transitionTo(failCountRef.current >= 2 ? "offline" : "degraded");
  }, [transitionTo]);

  const verifyConnection = useCallback(async () => {
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      failCountRef.current = 2;
      transitionTo("offline");
      return;
    }
    if (isProbingRef.current) return;
    isProbingRef.current = true;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);
    const start = performance.now();

    try {
      const res = await fetch(`${STATIC_PING_URL}?t=${Date.now()}`, {
        method: "HEAD",
        cache: "no-store",
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (!res.ok) throw new Error("Probe failed");
      reportNetworkSuccess(performance.now() - start);
    } catch {
      clearTimeout(timer);
      reportNetworkFailure();
    } finally {
      isProbingRef.current = false;
    }
  }, [reportNetworkFailure, reportNetworkSuccess, transitionTo]);

  useEffect(() => {
    void verifyConnection();

    const onOffline = () => {
      failCountRef.current = 2;
      transitionTo("offline");
    };
    const onOnline = () => {
      void verifyConnection();
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") {
        void verifyConnection();
      }
    };

    const conn =
      typeof navigator !== "undefined"
        ? (navigator as NavigatorWithConnection).connection
        : undefined;

    const onConnChange = () => {
      if (conn?.effectiveType === "slow-2g" || conn?.effectiveType === "2g") {
        transitionTo("degraded");
      } else {
        void verifyConnection();
      }
    };

    window.addEventListener("offline", onOffline);
    window.addEventListener("online", onOnline);
    document.addEventListener("visibilitychange", onVisible);
    conn?.addEventListener("change", onConnChange);

    return () => {
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("online", onOnline);
      document.removeEventListener("visibilitychange", onVisible);
      conn?.removeEventListener("change", onConnChange);
    };
  }, [transitionTo, verifyConnection]);

  // Recovery Loop: hanya aktif saat status degraded / offline
  useEffect(() => {
    if (status === "online-healthy") return;

    const interval = setInterval(() => {
      void verifyConnection();
    }, 8000);

    return () => clearInterval(interval);
  }, [status, verifyConnection]);

  return (
    <NetworkContext.Provider
      value={{
        status,
        isOnline: status === "online-healthy",
        isDegraded: status === "degraded",
        isOffline: status === "offline",
        justRecovered,
        recheckNow: verifyConnection,
        reportNetworkSuccess,
        reportNetworkFailure,
      }}
    >
      {children}
    </NetworkContext.Provider>
  );
}

export function useNetwork(): NetworkContextValue {
  const ctx = useContext(NetworkContext);
  if (!ctx) {
    throw new Error("useNetwork harus digunakan di dalam NetworkProvider");
  }
  return ctx;
}
