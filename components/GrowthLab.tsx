'use client'

import { useState } from 'react'
import { costOfWaiting } from '@/lib/retirement'
import { usd, pct } from '@/lib/format'
import { INFLATION, RETURN_PRE } from '@/lib/assumptions'

const ages = [20, 30, 40]

// All three columns share the same scale. The body height is proportional
// to the payment. The top oval and baseline stay the same size on every coin.
function Coins({ value, scale, age }: { value: number; scale: number; age: number }) {
  const height = 156 * value / scale
  const y = 212 - height
  const colors = age === 20 ? ['#A4F0DB','#32BF9B','#106853'] :
    age === 30 ? ['#D4CCFF','#A391FA','#5F4BAC'] : ['#FFE9A8','#FFC65A','#B7711E']
  return (
    <g>
      <text x="0" y={y - 27} className="coin-value">{usd(value)}</text>
      <path d={`M-49 ${y} V212 a49 16 0 0 0 98 0 V${y}Z`} fill={colors[1]}/>
      <path d={`M-37 ${y}v${height+10}l16 4V${y}Z`} fill="#fff" opacity=".19"/>
      <path d={`M22 ${y}v${height+14}l19-5V${y}Z`} fill={colors[2]} opacity=".24"/>
      {Array.from({length:Math.max(1, Math.floor(height / 9))}, (_, i) =>
        <path key={i} d={`M-49 ${212-i*9} a49 16 0 0 0 98 0`} stroke={colors[2]} fill="none" strokeWidth="1.6" opacity=".78"/>
      )}
      <ellipse cy={y} rx="49" ry="16" fill={colors[0]} />
      <ellipse cy={y} rx="41" ry="12" fill="none" stroke={colors[2]} opacity=".5" strokeWidth="1.2"/>
      <text transform={`translate(0 ${y+6}) scale(1.24 .64)`} fill={colors[2]} fontWeight="800" fontSize="26">$</text>
      <text x="0" y="258" fill="#E6E2FF" fontSize="17" fontWeight="500">Age {age}</text>
    </g>
  )
}

export function GrowthLab() {
  const [income, setIncome] = useState(5000)
  const [retire, setRetire] = useState(65)
  const entries = costOfWaiting({ currentAge: 20, retirementAge: retire, desiredMonthlyIncome: income }, ages)
  const top = entries[2].contribution
  const unit = 10 ** (Math.floor(Math.log10(top)) - 1) * 5
  const scale = Math.ceil(top / unit) * unit
  // Subtract the two displayed whole dollars so students can check by eye.
  const extra = Math.round(top) - Math.round(entries[0].contribution)
  return (
    <section className="money-lab" aria-labelledby="lab-title">
      <div className="lab-question">
        <h1 id="lab-title">What does waiting cost?</h1>
        <p>Compare the first monthly deposit you’d need if you started saving at 20, 30 or 40.</p>
        <label className="target-income">
          <span>Income in retirement <strong>{usd(income)}/mo</strong></span>
          <input type="range" aria-label="Target monthly income in today's dollars" min={1000} max={10000} step={250}
            value={income} onChange={e => setIncome(Number(e.target.value))} aria-valuetext={usd(income) + ' per month'} />
        </label>
        <div className="lab-age" role="group" aria-label="Retirement age">
          <span>Retire at</span>
          {[55, 60, 65, 70].map(age => <button key={age} aria-pressed={age === retire} onClick={() => setRetire(age)}>{age}</button>)}
        </div>
      </div>
      <div className="lab-figure">
        <svg viewBox="0 0 450 272" role="img" aria-label={entries.map(item => 'At age ' + item.startAge + ', ' + usd(item.contribution) + ' per month').join('. ')} textAnchor="middle">
          {[56,108,160,212].map(y => <path key={y} d={'M9 ' + y + 'h432'} fill="none" stroke="#B6AAE2" opacity=".26" strokeDasharray="3 6"/>)}
          {entries.map(({startAge, contribution}, index) =>
            <g key={startAge} transform={`translate(${75 + index * 150} 0)`}>
              <Coins value={contribution} scale={scale} age={startAge}/>
            </g>
          )}
        </svg>
        <p aria-live="polite">Starting at 40 takes <strong>{usd(extra)} more</strong> in the first month than starting at 20.</p>
      </div>
      <div className="lab-note">
        <span>Class model from August 30, 2026</span>
        <span>Income in today’s dollars. Payments grow with {pct(INFLATION)} inflation. Annual return while saving is {pct(RETURN_PRE)}.</span>
      </div>
    </section>
  )
}
