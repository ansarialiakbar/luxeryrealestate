"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import { useToast } from "@/components/ui/toast";
import type { NewsletterResponse } from "@/lib/types";

export function NewsletterFooter() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { toast } = useToast();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      toast({
        title: "Invalid Email",
        description: "Please enter a valid email address to subscribe.",
        variant: "error",
      });
      return;
    }

    try {
      setSubmitting(true);
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed }),
      });
      const data = (await res.json().catch(() => null)) as NewsletterResponse | null;
      if (!res.ok || !data?.ok) {
        toast({
          title: "Subscription Failed",
          description: data?.error ?? "Unable to subscribe right now.",
          variant: "error",
        });
        return;
      }

      toast({
        title: data.duplicate ? "Already Subscribed" : "Welcome to The Solenne",
        description: data.duplicate
          ? "This address is already receiving private release dispatches."
          : "You will receive private penthouse releases and Brickell Bay briefings.",
        variant: "success",
      });
      setEmail("");
    } catch {
      toast({
        title: "Network Error",
        description: "Please try again in a moment.",
        variant: "error",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <footer className="border-t border-white/10 bg-[#05070B] px-6 py-20 md:px-12 lg:px-20">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-12 md:grid-cols-12 md:items-end">
        <div className="md:col-span-6">
          <div className="flex flex-wrap items-baseline gap-3">
            <span className="font-serif text-3xl tracking-[0.14em] text-[#F5F3EF]">
              THE SOLENNE
            </span>
            <span className="text-[10px] uppercase tracking-[0.22em] text-[#9BA3B0]">
              BRICKELL BAY · MIAMI
            </span>
          </div>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-[#9BA3B0]">
            Private waterfront residences engineered for timeless coastal serenity.
            Receive invitations to off-market releases and private gallery viewings.
          </p>
        </div>

        <div className="md:col-span-6">
          <p className="mb-3 text-[10px] uppercase tracking-[0.22em] text-[#D4AF6A]">
            PRIVATE DISPATCH &amp; NEWSLETTER
          </p>
          <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email address"
              aria-label="Email address for newsletter"
              disabled={submitting}
              className="flex-1 border border-white/15 bg-white/[0.04] px-4 py-3 text-sm text-[#F5F3EF] placeholder:text-[#9BA3B0]/60 focus:border-[#D4AF6A]/70 focus:outline-none"
            />
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 bg-[#F5F3EF] px-6 py-3 text-[10px] font-medium uppercase tracking-[0.2em] text-[#0B0F17] transition-colors hover:bg-[#D4AF6A] disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <>
                  SUBSCRIBE
                  <ArrowRight className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          </form>
        </div>
      </div>

      <div className="mx-auto mt-14 flex max-w-6xl flex-col justify-between gap-4 border-t border-white/10 pt-8 text-[10px] uppercase tracking-[0.18em] text-[#9BA3B0]/70 sm:flex-row">
        <span>© {new Date().getFullYear()} The Solenne Brickell Bay. All rights reserved.</span>
        <span>Private Sales Gallery · 1200 Brickell Bay Dr, Miami, FL</span>
      </div>
    </footer>
  );
}
