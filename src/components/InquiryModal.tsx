"use client";

import * as React from "react";
import { Check, Loader2 } from "lucide-react";
import type { InquiryPayload, InquiryResponse, ResidenceDTO } from "@/lib/types";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";

export interface InquiryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  inquiryType: "private_tour" | "floor_plan";
  residence?: ResidenceDTO | null;
}

function getDefaultMessage(
  inquiryType: "private_tour" | "floor_plan",
  residence?: ResidenceDTO | null
): string {
  if (inquiryType === "floor_plan") {
    return residence
      ? `Please send the complete architectural floor plan dossier and exposure specifications for Floor ${residence.floorNumber} · ${residence.title}.`
      : "Please send the complete architectural floor plan dossier and current availability for The Solenne.";
  }
  return "";
}

export function InquiryModal({
  open,
  onOpenChange,
  inquiryType,
  residence,
}: InquiryModalProps) {
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [preferredDate, setPreferredDate] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [submitted, setSubmitted] = React.useState(false);
  const { toast } = useToast();

  React.useEffect(() => {
    if (open) {
      setError(null);
      setSubmitted(false);
      setSubmitting(false);
      setMessage(getDefaultMessage(inquiryType, residence));
    }
  }, [open, inquiryType, residence]);

  const isFloorPlan = inquiryType === "floor_plan";
  const eyebrow = isFloorPlan ? "FLOOR PLAN DOSSIER" : "PRIVATE VIEWING";
  const title = isFloorPlan ? "Request Floor Plan" : "Schedule a Private Tour";
  const subtitle = isFloorPlan
    ? "Receive measured architectural drawings, finishes schedule, and private offering memorandum."
    : "Arrange a discreet presentation at The Solenne Private Gallery overlooking Brickell Bay.";

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      setError("Please enter your full name.");
      return;
    }

    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    const payload: InquiryPayload = {
      residenceId: residence?.id ?? null,
      inquiryType,
      name: trimmedName,
      email: trimmedEmail,
      phone: phone.trim() || undefined,
      preferredDate: preferredDate.trim() || undefined,
      message: message.trim() || undefined,
    };

    try {
      setSubmitting(true);
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json().catch(() => null)) as InquiryResponse | null;

      if (!res.ok || !data?.ok) {
        const msg =
          data?.error ||
          "We could not complete your request at this moment. Please try again.";
        setError(msg);
        toast({ title: "Submission Failed", description: msg, variant: "error" });
        return;
      }

      setSubmitted(true);
      toast({
        title: isFloorPlan ? "Dossier Requested" : "Private Tour Scheduled",
        description: `Thank you, ${trimmedName}. Our concierge will reach out shortly.`,
        variant: "success",
      });
      setName("");
      setEmail("");
      setPhone("");
      setPreferredDate("");
      setMessage("");
    } catch {
      const msg = "Network error while submitting your inquiry. Please try again.";
      setError(msg);
      toast({ title: "Network Error", description: msg, variant: "error" });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        {submitted ? (
          <div className="flex flex-col items-center py-6 text-center">
            <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-none border border-[#D4AF6A]/60 bg-[#D4AF6A]/10 text-[#D4AF6A]">
              <Check className="h-6 w-6 stroke-[1.5]" />
            </div>

            <p className="font-sans text-[10px] uppercase tracking-[0.22em] text-[#D4AF6A]">
              {isFloorPlan ? "DOSSIER RESERVED" : "INQUIRY RECEIVED"}
            </p>

            <DialogTitle className="mt-2.5 text-center">
              Thank You
            </DialogTitle>

            <DialogDescription className="mt-3 max-w-sm text-center text-sm text-[#9BA3B0]">
              {isFloorPlan
                ? "Our private sales office has received your floor plan request and will dispatch the architectural dossier shortly."
                : "A senior residence advisor will contact you shortly to confirm your private viewing at The Solenne."}
            </DialogDescription>

            {residence && (
              <div className="mt-5 inline-flex items-center gap-2 border border-white/12 bg-white/[0.03] px-3.5 py-1.5 font-sans text-[10px] uppercase tracking-[0.18em] text-[#F5F3EF]/85">
                <span className="h-1.5 w-1.5 bg-[#D4AF6A]" />
                <span>
                  FLOOR {residence.floorNumber} · {residence.title} ·{" "}
                  {residence.priceLabel}
                </span>
              </div>
            )}

            <Button
              type="button"
              variant="default"
              size="lg"
              className="mt-8 w-full sm:w-auto sm:min-w-[180px]"
              onClick={() => onOpenChange(false)}
            >
              Close
            </Button>
          </div>
        ) : (
          <>
            <DialogHeader>
              <p className="font-sans text-[10px] uppercase tracking-[0.22em] text-[#D4AF6A]">
                {eyebrow}
              </p>
              <DialogTitle>{title}</DialogTitle>
              <DialogDescription>{subtitle}</DialogDescription>

              {residence && (
                <div className="pt-2">
                  <div className="inline-flex items-center gap-2.5 border border-[#D4AF6A]/30 bg-[#D4AF6A]/[0.06] px-3 py-1.5 font-sans text-[10px] uppercase tracking-[0.16em] text-[#F5F3EF]">
                    <span className="h-1.5 w-1.5 bg-[#D4AF6A]" />
                    <span>
                      FLOOR {residence.floorNumber} · {residence.title} ·{" "}
                      {residence.priceLabel}
                    </span>
                  </div>
                </div>
              )}
            </DialogHeader>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              <div className="space-y-1.5">
                <label
                  htmlFor="inquiry-name"
                  className="block font-sans text-[10px] uppercase tracking-[0.18em] text-[#9BA3B0]"
                >
                  Full Name <span className="text-[#D4AF6A]">*</span>
                </label>
                <Input
                  id="inquiry-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  placeholder="Elena Vance"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  disabled={submitting}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="inquiry-email"
                    className="block font-sans text-[10px] uppercase tracking-[0.18em] text-[#9BA3B0]"
                  >
                    Email Address <span className="text-[#D4AF6A]">*</span>
                  </label>
                  <Input
                    id="inquiry-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="elena@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    disabled={submitting}
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="inquiry-phone"
                    className="block font-sans text-[10px] uppercase tracking-[0.18em] text-[#9BA3B0]"
                  >
                    Phone Number
                  </label>
                  <Input
                    id="inquiry-phone"
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    placeholder="+1 (305) 555-0194"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    disabled={submitting}
                  />
                </div>
              </div>

              {!isFloorPlan && (
                <div className="space-y-1.5">
                  <label
                    htmlFor="inquiry-date"
                    className="block font-sans text-[10px] uppercase tracking-[0.18em] text-[#9BA3B0]"
                  >
                    Preferred Viewing Date
                  </label>
                  <Input
                    id="inquiry-date"
                    name="preferredDate"
                    type="date"
                    value={preferredDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                    disabled={submitting}
                    className="[color-scheme:dark]"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label
                  htmlFor="inquiry-message"
                  className="block font-sans text-[10px] uppercase tracking-[0.18em] text-[#9BA3B0]"
                >
                  Message
                </label>
                <Textarea
                  id="inquiry-message"
                  name="message"
                  placeholder="Preferred viewing dates or specific residence inquiries..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  disabled={submitting}
                />
              </div>

              {error && (
                <p
                  role="alert"
                  className="border border-red-400/30 bg-red-500/10 px-3.5 py-2.5 font-sans text-xs text-red-200"
                >
                  {error}
                </p>
              )}

              <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
                <p className="font-sans text-[10px] tracking-[0.06em] text-[#9BA3B0]/80">
                  Strictly confidential private client service.
                </p>
                <Button
                  type="submit"
                  variant="default"
                  size="lg"
                  disabled={submitting}
                  className="w-full sm:w-auto sm:min-w-[200px]"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Sending...
                    </>
                  ) : isFloorPlan ? (
                    "Request Dossier"
                  ) : (
                    "Submit Request"
                  )}
                </Button>
              </div>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
