"use client";

import { useEffect, useState } from "react";
import { createClient } from "../../lib/supabase/client";

type TripLocation = {
  latitude: number;
  longitude: number;
  accuracy_m: number;
  updated_at: string;
  ended_at: string | null;
};

export default function TripLocationViewer({
  loadId,
  route,
  initialLocation,
}: {
  loadId: string;
  route: string;
  initialLocation: TripLocation | null;
}) {
  const [location, setLocation] = useState<TripLocation | null>(initialLocation);
  const [now, setNow] = useState(0);

  useEffect(() => {
    const initial = window.setTimeout(() => setNow(Date.now()), 0);
    const timer = window.setInterval(() => setNow(Date.now()), 15000);
    return () => { window.clearTimeout(initial); window.clearInterval(timer); };
  }, []);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`trip-location-${loadId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "driver_trip_locations",
          filter: `load_id=eq.${loadId}`,
        },
        (payload) => {
          if (payload.eventType === "DELETE") {
            setLocation(null);
            return;
          }
          setLocation(payload.new as TripLocation);
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [loadId]);

  if (!location) {
    return (
      <div className="rounded-xl border border-slate-700 bg-slate-950/70 p-4">
        <p className="text-sm font-semibold text-slate-200">{route}</p>
        <p className="mt-2 text-xs text-slate-400">Waiting for the Driver&apos;s first GPS update.</p>
      </div>
    );
  }

  const mapUrl = `https://www.google.com/maps?q=${location.latitude},${location.longitude}`;
  const ended = Boolean(location.ended_at);
  const stale = now > 0 && now - new Date(location.updated_at).getTime() > 120000;
  const active = !ended && !stale;

  return (
    <div className="rounded-xl border border-emerald-400/25 bg-slate-950/70 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-slate-100">{route}</p>
        <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${active ? "bg-emerald-400/10 text-emerald-300" : stale && !ended ? "bg-amber-400/10 text-amber-300" : "bg-slate-700 text-slate-300"}`}>
          {active ? "GPS LIVE" : ended ? "TRIP LOCATION ENDED" : "GPS SIGNAL STALE"}
        </span>
      </div>
      <p className="mt-2 text-xs text-slate-400">
        Last update: {new Date(location.updated_at).toLocaleString("en-IN")}
        {" · "}Accuracy ±{Math.round(location.accuracy_m)} m
      </p>
      <p className="mt-1 break-all text-xs text-slate-500">
        {location.latitude.toFixed(5)}, {location.longitude.toFixed(5)}
      </p>
      <a
        href={mapUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-3 inline-flex rounded-lg border border-emerald-400/30 px-3 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-400/10"
      >
        Open live location in Maps
      </a>
    </div>
  );
}
