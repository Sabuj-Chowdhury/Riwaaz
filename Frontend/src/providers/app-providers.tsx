"use client";

import { Toaster } from "react-hot-toast";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryProvider } from "./query-provider";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <QueryProvider>
      <TooltipProvider delayDuration={200}>
        {children}
        <Toaster
          position="bottom-center"
          toastOptions={{
            style: {
              background: "#0a0a0a",
              color: "#fbf7f0",
              borderRadius: "0.5rem",
              fontSize: "14px",
            },
            success: {
              iconTheme: { primary: "#fbf7f0", secondary: "#0a0a0a" },
            },
            error: {
              iconTheme: { primary: "#fbf7f0", secondary: "#0a0a0a" },
            },
          }}
        />
      </TooltipProvider>
    </QueryProvider>
  );
}
