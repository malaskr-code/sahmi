"use client";

import { ViewTransition } from "react";
import { LogoPulse } from "@/components/ui/LogoPulse";

export default function Loading() {
  // When the store is not prefetched yet, this is what "Browse the store" lands on, so it plays the same "to-store" entrance
  return (
    <ViewTransition enter={{ "to-store": "to-store", default: "none" }} exit="none" default="none">
      <div className="page-shell">
        <LogoPulse />
      </div>
    </ViewTransition>
  );
}
