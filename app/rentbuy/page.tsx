'use client'

import { useMemo, useState } from 'react'
import {
  simulateRentBuy, PRESETS, DOWN_PAYMENT_PRESETS, TERM_RATES, HORIZON_YEARS,
  type RentBuyInput,
} from '@/lib/mortgage'
import { INFLATION, RETURN_PRE } from '@/lib/assumptions'
import { usd } from '@/lib/format'
import { SliderRow } from '@/components/SliderRow'
import { Callout } from '@/components/Callout'
import { FormulaToggle } from '@/components/FormulaToggle'
import { RentBuyCharts } from '@/components/RentBuyCharts'
import { SiteHeader } from '@/components/SiteHeader'

const pctFmt = (n: number) => `${(n * 100).toFixed(2)}%`
const money = (n: number) => usd(n)
const perYear = (n: number) => `${usd(n)}/yr`

type PresetName = keyof typeof PRESETS

// National opens the lesson because it breaks even at 9.3 years, giving the
// class a working baseline. Fort Myers is the second act: with sourced Lee
// County inputs it never breaks even, and that contrast is the lesson.
const PRESET_LABELS: [PresetName, string][] = [
  ['national', 'National'],
  ['fortMyers', 'Fort Myers'],
]

const sameAsPreset = (a: RentBuyInput, b: RentBuyInput) =>
  (Object.keys(b) as (keyof RentBuyInput)[]).every(k => a[k] === b[k])

export default function RentBuyPage() {
  const [input, setInput] = useState<RentBuyInput>(PRESETS.national)
  // Which preset Reset returns to. Distinct from activePreset below, which asks
  // whether the inputs STILL match a preset and drives the chip highlight.
  const [lastPreset, setLastPreset] = useState<PresetName>('national')

  const loadPreset = (name: PresetName) => {
    setLastPreset(name)
    setInput(PRESETS[name])
  }

  const set =
    <K extends keyof RentBuyInput>(k: K) =>
    (v: RentBuyInput[K]) =>
      setInput(prev => ({ ...prev, [k]: v }))

  // The 15-year rate is 68bp below the 30-year. Holding one rate across both
  // terms understates the 15-year option.
  const setTerm = (t: number) =>
    setInput(prev => ({ ...prev, termYears: t, rate: TERM_RATES[t] ?? prev.rate }))

  const activePreset =
    PRESET_LABELS.find(([k]) => sameAsPreset(input, PRESETS[k]))?.[0] ?? null

  const result = useMemo(() => simulateRentBuy(input), [input])
  const be = result.breakevenMonth
  const settled = result.settledAheadMonth
  const reCrosses = result.crossings.length > 1
  const threeYear = result.rows[35]
  const gapAtThree = threeYear.buyerNetWorth - threeYear.renterNetWorth
  const pmiRows = result.rows.filter(r => r.pmi > 0)
  const lastRow = result.rows.at(-1)!
  const yr1 = result.rows[0]
  const taxYear1 = yr1.tax * 12
  const effTaxYr1 = taxYear1 / input.price
  const effTaxYr50 = (lastRow.tax * 12) / lastRow.homeValue
  const priceToRent = input.price / (input.startingRent * 12)
  const borrowable = Math.max(
    0,
    0.85 * result.rows[119].homeValue - result.rows[119].balance,
  )

  const yr = (m: number) => (m / 12).toFixed(1)
  const headline =
    be === null
      ? {
          lead: 'Does buying pull ahead?',
          figure: 'No',
          detail: `On the same budget, the renter stays ahead for all ${HORIZON_YEARS} years.`,
        }
      : settled === null
        ? {
            lead: 'Buying leads, then loses it',
            figure: `yrs ${yr(be)} to ${yr(result.crossings.at(-1)!)}`,
            detail: `The buyer goes ahead in year ${yr(be)} but the renter takes the lead back in year ${yr(result.crossings.at(-1)!)} and keeps it to year ${HORIZON_YEARS}.`,
          }
        : reCrosses
          ? {
              lead: 'Buying only stays ahead after',
              figure: `${yr(settled)} years`,
              detail: `The paths change places ${result.crossings.length} times, first in year ${yr(be)}. Treat everything in between as a tie, not a win.`,
            }
          : {
              lead: 'Buying pulls ahead after',
              figure: `${yr(settled)} years`,
              detail:
                gapAtThree < 0
                  ? `Sell at three years and the transaction costs are not earned back yet: ${usd(-gapAtThree)} short.`
                  : `Even at three years the buyer is ${usd(gapAtThree)} ahead here.`,
            }

  return (
    <>
      <SiteHeader />
      <main className="rent-tool mx-auto w-full max-w-[1520px] px-6 py-6">
        <header className="flex flex-wrap items-baseline justify-between gap-4 pb-4">
          <div className="max-w-2xl">
            <h1 className="rent-title">Rent or buy?</h1>
            <p className="mt-2 text-sm text-slate-600">
              Class presets dated August 30, 2026. Mortgage rates from Freddie Mac PMMS (August 27).
              {lastPreset === "fortMyers"
                ? " Lee County price from Florida Realtors via FGCU RERI and metro rent from Zillow ZORI (July 2026)."
                : " National rent from Zillow ZORI (July 31, 2026)."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {PRESET_LABELS.map(([k, label]) => (
              <button
                key={k}
                onClick={() => loadPreset(k)}
                className={`min-h-11 whitespace-nowrap rounded-xl border-2 px-3 py-2 text-base font-semibold transition-colors sm:px-5 sm:text-lg ${
                  activePreset === k
                    ? 'border-brand bg-brand text-white'
                    : 'border-slate-300 bg-white text-slate-700 hover:border-slate-400'
                }`}
              >
                {label}
              </button>
            ))}
            <button
              onClick={() => loadPreset(lastPreset)}
              disabled={activePreset !== null}
              title={`Restore the ${PRESET_LABELS.find(([k]) => k === lastPreset)![1]} defaults`}
              className="min-h-11 whitespace-nowrap rounded-xl border-2 border-slate-300 bg-white px-3 py-2 text-base font-semibold text-slate-700 transition-colors hover:border-slate-400 disabled:border-slate-200 disabled:text-slate-300 disabled:hover:border-slate-200 sm:px-5 sm:text-lg"
            >
              Reset
            </button>
          </div>
        </header>

        <section className="rent-headline sticky top-0 z-20 -mx-6 flex flex-wrap items-baseline gap-x-6 gap-y-1 border-b-[3px] border-accent bg-brand px-6 py-3 text-white shadow-sm">
          <p className="text-lg text-white/75">{headline.lead}</p>
          <p className="text-4xl font-bold tabular-nums">{headline.figure}</p>
          <p className="text-base text-white/75">{headline.detail}</p>
        </section>

        <div className="mt-6 grid gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
          <aside className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div>
              <p className="text-base text-slate-600">Down payment</p>
              <div className="mt-2 grid grid-cols-4 gap-2">
                {DOWN_PAYMENT_PRESETS.map(d => (
                  <button
                    key={d}
                    onClick={() => set('downPct')(d)}
                    className={`min-h-11 rounded-lg border px-1 py-2 text-sm font-semibold transition-colors ${
                      input.downPct === d
                        ? 'border-brand bg-brand text-white'
                        : 'border-slate-400 text-slate-700 hover:border-slate-500'
                    }`}
                  >
                    {+(d * 100).toFixed(1)}%
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-base text-slate-600">Term (the rate moves with it)</p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {[15, 30].map(t => (
                  <button
                    key={t}
                    onClick={() => setTerm(t)}
                    className={`min-h-11 rounded-lg border px-2 py-2 text-sm font-semibold transition-colors ${
                      input.termYears === t
                        ? 'border-brand bg-brand text-white'
                        : 'border-slate-400 text-slate-700 hover:border-slate-500'
                    }`}
                  >
                    {t} yr @ {(TERM_RATES[t] * 100).toFixed(2)}%
                  </button>
                ))}
              </div>
            </div>

            {/* The six that move the lesson. Everything else is real but is not
                something an instructor reaches for mid-lecture, so it lives
                behind the disclosure below rather than in a wall of sliders. */}
            <SliderRow label="Home price" value={input.price} min={150000} max={900000}
              step={5000} format={money} onChange={set('price')} />
            <SliderRow label="Mortgage rate" value={input.rate} min={0.03} max={0.1}
              step={0.0025} format={pctFmt} onChange={set('rate')} />
            <SliderRow label="Starting rent" value={input.startingRent} min={1000} max={5000}
              step={50} format={money} onChange={set('startingRent')} />
            <SliderRow label="Home appreciation" value={input.apprPct} min={0} max={0.08}
              step={0.0025} format={pctFmt} onChange={set('apprPct')} />
            <SliderRow label="Closing costs to sell" value={input.closingSellPct} min={0} max={0.1}
              step={0.005} format={pctFmt} onChange={set('closingSellPct')} />

            <details className="group rounded-xl border border-slate-200 bg-slate-50">
              <summary className="flex min-h-11 cursor-pointer list-none items-center px-3 py-2 text-sm font-semibold text-brand">
                <span className="group-open:hidden">Show the other assumptions</span>
                <span className="hidden group-open:inline">Hide the other assumptions</span>
              </summary>

              <div className="space-y-4 border-t border-slate-200 px-3 py-3">
                <SliderRow label="Monthly budget for housing + saving" value={input.monthlyBudget}
                  min={1500} max={8000} step={25} format={n => `${usd(n)}/mo`}
                  onChange={set('monthlyBudget')} />
                <SliderRow label="Rent increase" value={input.rentIncreasePct} min={0} max={0.08}
                  step={0.0025} format={pctFmt} onChange={set('rentIncreasePct')} />
                <SliderRow
                  label={`Investment return (${(RETURN_PRE * 100).toFixed(1)}% gross, as in the retirement module)`}
                  value={input.investReturn} min={0.02} max={0.12}
                  step={0.0025} format={pctFmt} onChange={set('investReturn')} />

                {/* Dollars, not percentages of a compounding value. */}
                <SliderRow label="Maintenance" value={input.maintAnnual} min={0} max={12000}
                  step={100} format={perYear} onChange={set('maintAnnual')} />
                <SliderRow label="Homeowners insurance" value={input.insAnnual} min={0} max={12000}
                  step={100} format={perYear} onChange={set('insAnnual')} />
                <div>
                  <SliderRow
                    label="Flood insurance" value={input.floodAnnual}
                    min={0} max={6000} step={125}
                    format={n => (n === 0 ? 'Not in a flood zone' : `${usd(n)}/yr`)}
                    onChange={set('floodAnnual')}
                  />
                  <p className="mt-1 text-xs text-slate-500">
                    Three in four Lee County single-family flood policies are in a mapped zone.
                    Nationally it is closer to one in twenty.
                  </p>
                </div>

                {input.taxMode === 'flat' ? (
                  <SliderRow label="Property tax" value={input.taxPct} min={0} max={0.03}
                    step={0.001} format={pctFmt} onChange={set('taxPct')} />
                ) : (
                  <div className="rounded-xl border-l-4 border-accent bg-accent-tint p-3">
                    <p className="text-sm font-semibold text-slate-700">
                      Property tax: Florida homestead
                    </p>
                    <p className="mt-1 text-sm font-medium tabular-nums text-slate-900">
                      {usd(taxYear1)} in year 1, {pctFmt(effTaxYr1)} of value
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Save Our Homes caps assessed growth at 3%, so the effective rate falls to{' '}
                      {pctFmt(effTaxYr50)} by year {HORIZON_YEARS}. Lee County median millage.
                    </p>
                  </div>
                )}

                <SliderRow label="HOA" value={input.hoaMonthly} min={0} max={800}
                  step={25} format={money} onChange={set('hoaMonthly')} />

                <div className="rounded-xl border-l-4 border-accent bg-accent-tint p-3">
                  <p className="text-sm font-semibold text-slate-700">Fixed, not adjustable</p>
                  <dl className="mt-1 space-y-0.5">
                    {[
                      ['Closing costs to buy', pctFmt(input.closingBuyPct)],
                      ['PMI (under 20% down)', `${pctFmt(input.pmiPct)}/yr of loan`],
                      ['Renters insurance', `${usd(input.rentersInsMonthly)}/mo`],
                      ['Inflation', pctFmt(INFLATION)],
                      ['Horizon', `${HORIZON_YEARS} years`],
                    ].map(([k, v]) => (
                      <div key={k} className="flex justify-between gap-3">
                        <dt className="text-sm text-slate-600">{k}</dt>
                        <dd className="text-sm font-medium tabular-nums text-slate-900">{v}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </div>
            </details>
          </aside>

          <div className="min-w-0 space-y-6">
            <div className="rent-stats grid grid-cols-2 gap-4 xl:grid-cols-4">
              {[
                ['Cash to close', usd(result.upfront)],
                ['Monthly P&I, fixed', usd(result.monthlyPI)],
                [`Total interest, ${input.termYears} yrs`, usd(result.totalInterest)],
                ['Price to rent', `${priceToRent.toFixed(1)}x`],
              ].map(([label, value]) => (
                <div key={label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <p className="text-sm text-slate-600">{label}</p>
                  <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">{value}</p>
                </div>
              ))}
            </div>

            {result.monthsOverBudget > 0 && (
              <p className="rounded-2xl border-2 border-red-500 bg-red-50 p-4 text-base text-red-900">
                This house is over budget for {result.monthsOverBudget} of{' '}
                {HORIZON_YEARS * 12} months. At {pctFmt(input.rate)} the payment plus taxes,
                insurance and upkeep comes to {usd(yr1.buyerOutlay)} against a{' '}
                {usd(input.monthlyBudget)} budget. In real life the buyer does not borrow the
                difference, they buy a cheaper house or keep renting. That is what a rate rise
                actually does.
              </p>
            )}

            {(priceToRent < 10 || priceToRent > 22) && (
              <p className="rounded-2xl border-2 border-amber-500 bg-amber-50 p-4 text-base text-amber-900">
                Price-to-rent is {priceToRent.toFixed(1)}x. Real markets sit between about 10x and
                22x, so this combination of price and rent has not existed. What is on screen is
                arithmetic, not a market.
              </p>
            )}

            <RentBuyCharts input={input} result={result} />

            <div className="grid gap-4 xl:grid-cols-2">
              <Callout title="Read the red line: that is the case for buying">
                In <em>Fixed payment vs rising rent</em>, the flat blue line is principal and
                interest and the red one is rent. Rent starts at {usd(input.startingRent)} and
                reaches {usd(lastRow.rent)} by year {HORIZON_YEARS}; the blue line never moves once.
                That divergence is the whole argument, and it is why the green marker at year{' '}
                {input.termYears} matters: after it the blue line is zero and the red one is still
                climbing.
              </Callout>

              <Callout title="Why the two net worth lines start so close together">
                In <em>Where each payment goes</em>, the grey band is interest and the thin green
                sliver is principal. Payment one is {usd(yr1.principal)} of principal against{' '}
                {usd(yr1.interest)} of interest. For the early years the buyer is mostly renting
                money from a bank, so almost nothing is being retained yet.
              </Callout>

              <Callout title="Where this still favors the renter">
                Both households live on the same {usd(input.monthlyBudget)} a month for housing
                plus saving and invest whatever housing does not eat, which is what makes the
                comparison fair. But it assumes the renter really does bank every spare dollar and
                never spends it, and almost nobody does; a mortgage forces the saving. It also
                compares a <em>pre-tax</em> brokerage return against a home gain that is tax-free
                up to $250,000 under IRC §121. Drag the return to about 6.5% for the after-tax
                version.
              </Callout>

              <Callout title="Transaction costs punish short holds">
                The buyer&apos;s line in <em>Net worth</em> does not start level with the
                renter&apos;s, it starts below it. That gap is {pctFmt(input.closingBuyPct)} to buy
                plus {pctFmt(input.closingSellPct)} to sell, charged from day one. Drag the
                selling-costs slider to zero and watch the crossing jump left.
              </Callout>

              <Callout title="Equity is accessible capital">
                The green band in <em>Cash out vs wealth kept</em> is principal repaid. Counting
                appreciation too, year 10 equity is {usd(result.rows[119].equity)}, of which about{' '}
                {usd(borrowable)} could be borrowed at a typical 85% combined loan-to-value limit.
                A HELOC or cash-out refinance can fund a business or an education. It also puts
                your home at risk.
              </Callout>

              {input.downPct < 0.2 && pmiRows.length > 0 && (
                <Callout title="Under 20% down, you also pay PMI">
                  Private mortgage insurance costs {usd(pmiRows[0].pmi)} a month here and buys you
                  nothing: it protects the lender. It stops in month {pmiRows.at(-1)!.month}, once
                  the balance falls to 78% of the original price, having cost {usd(result.totalPmi)}{' '}
                  in total. Appreciation does not end it early.
                </Callout>
              )}

              <Callout title="The breakeven is a band, not a date">
                {reCrosses
                  ? `The two lines in Net worth swap places ${result.crossings.length} times. Any single breakeven year inside that stretch is noise.`
                  : 'Where the two lines in Net worth nearly touch, a small change to any slider flips the answer.'}{' '}
                The model leaves out security deposits, moving costs and lease-break fees, and
                ignores the mortgage interest deduction, which for most filers is worth little once
                the standard deduction is counted. Treat it as plus or minus six months.
              </Callout>
            </div>

            <FormulaToggle>
              <pre>
  {`r  = ${(input.rate * 100).toFixed(2)}% / 12          monthly mortgage rate
  N  = ${input.termYears * 12} months            loan term
  H  = ${HORIZON_YEARS * 12} months            comparison horizon
  i  = ${(input.investReturn * 100).toFixed(2)}% / 12          monthly investment return (APR/12)
  a  = (1 + ${(input.apprPct * 100).toFixed(2)}%)^(1/12) - 1   monthly appreciation, geometric
  g  = (1 + ${(input.rentIncreasePct * 100).toFixed(2)}%)^(1/12) - 1   monthly rent growth, geometric
  p  = (1 + ${(INFLATION * 100).toFixed(2)}%)^(1/12) - 1   monthly inflation, geometric

  P&I     = L x r / (1 - (1+r)^-N) = ${Math.round(result.monthlyPI)}
  upfront = price x down% + price x buy closing% = ${Math.round(result.upfront)}

  Each month:
    upkeep = (maintenance + insurance + flood)/12 x (1+p)^(m-1)
             a DOLLAR cost inflating, never a % of the appreciated value
    tax    = ${
      input.taxMode === 'florida'
        ? `Florida homestead, assessed capped at min(CPI, 3%)/yr
             (assessed - 25,000) x school millage
             + (assessed - 25,000 - indexed exemption) x non-school millage`
        : `market value x ${(input.taxPct * 100).toFixed(2)}% / 12`
    }
    PMI    = original loan x ${(input.pmiPct * 100).toFixed(2)}% / 12, only while
             balance / ORIGINAL price > 78% and down% < 20%
    buyer  = P&I + tax + upkeep + HOA + PMI   (P&I is zero after month N)
    renter = rent + renters insurance
    budget = ${Math.round(input.monthlyBudget)} x (1+p)^(m-1)
    each side invests (budget - its own outlay) at i
    so the renter's result never depends on what the buyer spends

    buyer net worth  = value - balance - value x sell closing% + buyer investments
    renter net worth = renter investments

    first crossing = first month buyer net worth > renter net worth
    stays ahead    = month after the LAST time the buyer is behind

  Rates use APR/12; growth series compound geometrically each month.
  ${(input.investReturn * 100).toFixed(2)}% APR compounded monthly is ${(((1 + input.investReturn / 12) ** 12 - 1) * 100).toFixed(2)}% effective.`}
              </pre>
            </FormulaToggle>
          </div>
        </div>
      </main>
    </>
  )
}
