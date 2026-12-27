"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Calculator } from "lucide-react";

function formatCurrency(val: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(val);
}

export function MortgageCalculator() {
  const [homePrice, setHomePrice] = useState(6000000);
  const [downPaymentPct, setDownPaymentPct] = useState(25);
  const [interestRate, setInterestRate] = useState(6.2);
  const [tenureYears, setTenureYears] = useState(30);

  const calc = useMemo(() => {
    const downPayment = homePrice * (downPaymentPct / 100);
    const principal = Math.max(0, homePrice - downPayment);
    const monthlyRate = interestRate / 100 / 12;
    const totalPayments = tenureYears * 12;

    let monthlyPayment = 0;
    if (monthlyRate === 0) {
      monthlyPayment = principal / totalPayments;
    } else {
      const factor = Math.pow(1 + monthlyRate, totalPayments);
      monthlyPayment = (principal * (monthlyRate * factor)) / (factor - 1);
    }

    const totalCost = monthlyPayment * totalPayments;
    const totalInterest = Math.max(0, totalCost - principal);
    const principalRatio = totalCost > 0 ? (principal / totalCost) * 100 : 100;

    return {
      downPayment,
      principal,
      monthlyPayment,
      totalInterest,
      totalCost,
      principalRatio,
    };
  }, [homePrice, downPaymentPct, interestRate, tenureYears]);

  return (
    <section
      id="calculator"
      className="relative border-t border-white/10 bg-[#070A10] px-6 py-24 md:px-12 lg:px-20"
    >
      <div className="mx-auto max-w-6xl">
        <div className="mb-14 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-[#D4AF6A]">
              PRIVATE ADVISORY
            </p>
            <h2 className="mt-2 font-serif text-4xl font-normal tracking-tight text-[#F5F3EF] md:text-5xl">
              Mortgage &amp; EMI Estimator
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-[#9BA3B0]">
            Model customized acquisition scenarios with real-time principal and
            interest breakdowns tailored to Miami luxury residences.
          </p>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="glass-panel grid grid-cols-1 gap-10 p-6 sm:p-10 lg:grid-cols-12"
        >
          {/* Sliders */}
          <div className="space-y-8 lg:col-span-7">
            <div>
              <div className="mb-3 flex items-baseline justify-between">
                <label
                  htmlFor="calc-price"
                  className="text-[10px] uppercase tracking-[0.2em] text-[#9BA3B0]"
                >
                  Home Price
                </label>
                <span className="font-serif text-2xl text-[#F5F3EF]">
                  {formatCurrency(homePrice)}
                </span>
              </div>
              <input
                id="calc-price"
                type="range"
                min={1500000}
                max={15000000}
                step={100000}
                value={homePrice}
                onChange={(e) => setHomePrice(Number(e.target.value))}
                className="solenne-slider"
              />
              <div className="mt-2 flex justify-between text-[10px] tracking-[0.12em] text-[#9BA3B0]/70">
                <span>$1.5M</span>
                <span>$15.0M</span>
              </div>
            </div>

            <div>
              <div className="mb-3 flex items-baseline justify-between">
                <label
                  htmlFor="calc-down"
                  className="text-[10px] uppercase tracking-[0.2em] text-[#9BA3B0]"
                >
                  Down Payment ({downPaymentPct}%)
                </label>
                <span className="font-serif text-2xl text-[#F5F3EF]">
                  {formatCurrency(calc.downPayment)}
                </span>
              </div>
              <input
                id="calc-down"
                type="range"
                min={10}
                max={60}
                step={1}
                value={downPaymentPct}
                onChange={(e) => setDownPaymentPct(Number(e.target.value))}
                className="solenne-slider"
              />
              <div className="mt-2 flex justify-between text-[10px] tracking-[0.12em] text-[#9BA3B0]/70">
                <span>10%</span>
                <span>60%</span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-8 sm:grid-cols-2">
              <div>
                <div className="mb-3 flex items-baseline justify-between">
                  <label
                    htmlFor="calc-rate"
                    className="text-[10px] uppercase tracking-[0.2em] text-[#9BA3B0]"
                  >
                    Interest Rate
                  </label>
                  <span className="font-serif text-2xl text-[#F5F3EF]">
                    {interestRate.toFixed(1)}%
                  </span>
                </div>
                <input
                  id="calc-rate"
                  type="range"
                  min={3.0}
                  max={10.0}
                  step={0.1}
                  value={interestRate}
                  onChange={(e) => setInterestRate(Number(e.target.value))}
                  className="solenne-slider"
                />
                <div className="mt-2 flex justify-between text-[10px] tracking-[0.12em] text-[#9BA3B0]/70">
                  <span>3.0%</span>
                  <span>10.0%</span>
                </div>
              </div>

              <div>
                <div className="mb-3 flex items-baseline justify-between">
                  <label
                    htmlFor="calc-tenure"
                    className="text-[10px] uppercase tracking-[0.2em] text-[#9BA3B0]"
                  >
                    Loan Tenure
                  </label>
                  <span className="font-serif text-2xl text-[#F5F3EF]">
                    {tenureYears} yrs
                  </span>
                </div>
                <input
                  id="calc-tenure"
                  type="range"
                  min={10}
                  max={30}
                  step={5}
                  value={tenureYears}
                  onChange={(e) => setTenureYears(Number(e.target.value))}
                  className="solenne-slider"
                />
                <div className="mt-2 flex justify-between text-[10px] tracking-[0.12em] text-[#9BA3B0]/70">
                  <span>10 yrs</span>
                  <span>30 yrs</span>
                </div>
              </div>
            </div>
          </div>

          {/* Summary Breakdown */}
          <div className="flex flex-col justify-between border-t border-white/10 pt-8 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
            <div>
              <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.22em] text-[#D4AF6A]">
                <Calculator className="h-3.5 w-3.5" />
                <span>ESTIMATED MONTHLY PAYMENT</span>
              </div>
              <div className="mt-3 font-serif text-5xl font-normal tracking-tight text-[#F5F3EF] sm:text-6xl">
                {formatCurrency(calc.monthlyPayment)}
              </div>
              <p className="mt-1 text-xs text-[#9BA3B0]">
                Principal &amp; interest per month · illustrative estimate
              </p>

              {/* Visual Ratio Bar */}
              <div className="mt-8">
                <div className="flex h-2 w-full overflow-hidden bg-white/10">
                  <div
                    className="h-full bg-[#F5F3EF] transition-all duration-300"
                    style={{ width: `${calc.principalRatio}%` }}
                  />
                  <div
                    className="h-full bg-[#D4AF6A] transition-all duration-300"
                    style={{ width: `${100 - calc.principalRatio}%` }}
                  />
                </div>
                <div className="mt-3 flex justify-between text-[10px] uppercase tracking-[0.16em]">
                  <span className="flex items-center gap-2 text-[#F5F3EF]">
                    <span className="h-2 w-2 bg-[#F5F3EF]" />
                    Principal ({calc.principalRatio.toFixed(0)}%)
                  </span>
                  <span className="flex items-center gap-2 text-[#D4AF6A]">
                    <span className="h-2 w-2 bg-[#D4AF6A]" />
                    Interest ({(100 - calc.principalRatio).toFixed(0)}%)
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-8 grid grid-cols-2 gap-4 border-t border-white/10 pt-6">
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#9BA3B0]">
                  Loan Principal
                </p>
                <p className="mt-1 font-serif text-xl text-[#F5F3EF]">
                  {formatCurrency(calc.principal)}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#9BA3B0]">
                  Total Interest
                </p>
                <p className="mt-1 font-serif text-xl text-[#D4AF6A]">
                  {formatCurrency(calc.totalInterest)}
                </p>
              </div>
              <div className="col-span-2 border-t border-white/10 pt-4 flex items-baseline justify-between">
                <span className="text-[10px] uppercase tracking-[0.18em] text-[#9BA3B0]">
                  Total Cost Over {tenureYears} Years
                </span>
                <span className="font-serif text-2xl text-[#F5F3EF]">
                  {formatCurrency(calc.totalCost + calc.downPayment)}
                </span>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
