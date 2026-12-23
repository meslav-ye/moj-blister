import { useMemo, useState } from 'react'
import { DISCLAIMER } from '../lib/copy'
import { formatCroatianDateShort, todayLocal } from '../lib/dates'
import { customConfig, defaultLayout, normalizeConfig, presetConfig } from '../lib/defaults'
import { useAppState } from '../state/AppStateContext'
import type { BlisterConfig, Direction, Orientation, PathOrder, PlaceboPlacement } from '../lib/types'

const STEPS = 7

export function Onboarding() {
  const { finishOnboarding } = useAppState()
  const [step, setStep] = useState(0)
  const [config, setConfig] = useState<BlisterConfig>(presetConfig(28))
  const [startDate, setStartDate] = useState(todayLocal())
  const [startingPill, setStartingPill] = useState(1)
  const [customTotal, setCustomTotal] = useState(28)

  const normalized = useMemo(() => normalizeConfig(config), [config])

  const applyPreset = (size: 21 | 24 | 28) => {
    setConfig((current) => ({
      ...presetConfig(size),
      brandName: current.brandName,
      usualIntakeTime: current.usualIntakeTime,
    }))
    setStartingPill(1)
  }

  const next = () => setStep((value) => Math.min(STEPS - 1, value + 1))
  const back = () => setStep((value) => Math.max(0, value - 1))

  return (
    <div className="app-shell">
      <div className="step-dots" aria-hidden="true">
        {Array.from({ length: STEPS }, (_, index) => (
          <span key={index} className={index === step ? 'on' : ''} />
        ))}
      </div>

      {step === 0 && (
        <section className="panel grid gap-3">
          <h1 className="text-2xl font-semibold">Dobrodošli u Moj blister</h1>
          <p className="muted">
            Brzo postavljanje digitalnog blistera. Sve možete kasnije promijeniti u postavkama.
          </p>
          <label className="field">
            <span className="label">Naziv ili marka tableta (nije obavezno)</span>
            <input
              value={config.brandName}
              onChange={(event) => setConfig({ ...config, brandName: event.target.value })}
              placeholder="npr. naziv s kutije"
            />
          </label>
        </section>
      )}

      {step === 1 && (
        <section className="panel grid gap-3">
          <h1 className="text-2xl font-semibold">Veličina blistera</h1>
          <div className="chip-row">
            {[21, 24, 28].map((size) => (
              <button
                key={size}
                type="button"
                className={`chip${config.totalPills === size ? ' active' : ''}`}
                onClick={() => applyPreset(size as 21 | 24 | 28)}
              >
                {size} tableta
              </button>
            ))}
          </div>
          <label className="field">
            <span className="label">Prilagođeni ukupni broj tableta</span>
            <input
              type="number"
              min={1}
              max={42}
              value={customTotal}
              onChange={(event) => {
                const value = Number(event.target.value)
                setCustomTotal(value)
                setConfig({
                  ...customConfig(value),
                  brandName: config.brandName,
                  usualIntakeTime: config.usualIntakeTime,
                })
              }}
            />
          </label>
        </section>
      )}

      {step === 2 && (
        <section className="panel grid gap-3">
          <h1 className="text-2xl font-semibold">Aktivne i placebo tablete</h1>
          <label className="field">
            <span className="label">Broj placebo tableta</span>
            <input
              type="number"
              min={0}
              max={config.totalPills}
              value={config.placeboCount}
              onChange={(event) => {
                const placeboCount = Number(event.target.value)
                setConfig({
                  ...config,
                  placeboCount,
                  activeCount: config.totalPills - placeboCount,
                })
              }}
            />
          </label>
          <p className="muted text-sm">Aktivnih tableta: {normalized.activeCount}</p>
          <label className="field">
            <span className="label">Položaj placebo tableta</span>
            <select
              value={config.placeboPlacement}
              onChange={(event) =>
                setConfig({
                  ...config,
                  placeboPlacement: event.target.value as PlaceboPlacement,
                })
              }
            >
              <option value="end">Na kraju blistera</option>
              <option value="start">Na početku blistera</option>
              <option value="custom">Prilagođeni brojevi</option>
            </select>
          </label>
          {config.placeboPlacement === 'custom' && (
            <label className="field">
              <span className="label">Brojevi placebo tableta, odvojeni zarezom</span>
              <input
                value={config.customPlaceboPills.join(', ')}
                onChange={(event) =>
                  setConfig({
                    ...config,
                    customPlaceboPills: event.target.value
                      .split(',')
                      .map((part) => Number(part.trim()))
                      .filter((n) => Number.isInteger(n)),
                  })
                }
              />
            </label>
          )}
        </section>
      )}

      {step === 3 && (
        <section className="panel grid gap-3">
          <h1 className="text-2xl font-semibold">Početak praćenja</h1>
          <p className="muted text-sm">
            Datum početka i početni broj tablete su neovisni. Tablete prije početnog broja ostaju
            označene kao „prije početka praćenja”.
          </p>
          <label className="field">
            <span className="label">Datum početka praćenja</span>
            <input
              type="date"
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
            />
          </label>
          <label className="field">
            <span className="label">Početni broj tablete</span>
            <input
              type="number"
              min={1}
              max={config.totalPills}
              value={startingPill}
              onChange={(event) => setStartingPill(Number(event.target.value))}
            />
          </label>
        </section>
      )}

      {step === 4 && (
        <section className="panel grid gap-3">
          <h1 className="text-2xl font-semibold">Vrijeme i pauza</h1>
          <label className="field">
            <span className="label">Uobičajeno vrijeme uzimanja</span>
            <input
              type="time"
              value={config.usualIntakeTime}
              onChange={(event) => setConfig({ ...config, usualIntakeTime: event.target.value })}
            />
          </label>
          <label className="field">
            <span className="label">Dani pauze između blistera</span>
            <input
              type="number"
              min={0}
              max={21}
              value={config.pauseDays}
              onChange={(event) => setConfig({ ...config, pauseDays: Number(event.target.value) })}
            />
          </label>
        </section>
      )}

      {step === 5 && (
        <section className="panel grid gap-3">
          <h1 className="text-2xl font-semibold">Izgled blistera</h1>
          <div className="grid grid-cols-2 gap-2">
            <label className="field">
              <span className="label">Redovi</span>
              <input
                type="number"
                min={1}
                max={14}
                value={config.layout.rows}
                onChange={(event) =>
                  setConfig({
                    ...config,
                    layout: { ...config.layout, rows: Number(event.target.value) },
                  })
                }
              />
            </label>
            <label className="field">
              <span className="label">Stupci</span>
              <input
                type="number"
                min={1}
                max={14}
                value={config.layout.cols}
                onChange={(event) =>
                  setConfig({
                    ...config,
                    layout: { ...config.layout, cols: Number(event.target.value) },
                  })
                }
              />
            </label>
          </div>
          <label className="field">
            <span className="label">Orijentacija</span>
            <select
              value={config.layout.orientation}
              onChange={(event) =>
                setConfig({
                  ...config,
                  layout: { ...config.layout, orientation: event.target.value as Orientation },
                })
              }
            >
              <option value="vertical">Okomito</option>
              <option value="horizontal">Vodoravno</option>
            </select>
          </label>
          <label className="field">
            <span className="label">Smjer uzimanja</span>
            <select
              value={config.layout.direction}
              onChange={(event) =>
                setConfig({
                  ...config,
                  layout: { ...config.layout, direction: event.target.value as Direction },
                })
              }
            >
              <option value="btt">Odozdo prema gore</option>
              <option value="ttb">Odozgo prema dolje</option>
              <option value="ltr">Slijeva nadesno</option>
              <option value="rtl">Zdesna nalijevo</option>
            </select>
          </label>
          <label className="field">
            <span className="label">Redoslijed</span>
            <select
              value={config.layout.pathOrder}
              onChange={(event) =>
                setConfig({
                  ...config,
                  layout: { ...config.layout, pathOrder: event.target.value as PathOrder },
                })
              }
            >
              <option value="straight">Ravni</option>
              <option value="snake">Zmijoliki</option>
            </select>
          </label>
          <label className="field">
            <span className="label">Boja aktivne tablete</span>
            <input
              type="color"
              value={config.layout.activeColor}
              onChange={(event) =>
                setConfig({
                  ...config,
                  layout: { ...config.layout, activeColor: event.target.value },
                })
              }
            />
          </label>
          <label className="field">
            <span className="label">Boja placebo tablete</span>
            <input
              type="color"
              value={config.layout.placeboColor}
              onChange={(event) =>
                setConfig({
                  ...config,
                  layout: { ...config.layout, placeboColor: event.target.value },
                })
              }
            />
          </label>
          <button
            type="button"
            className="ghost-btn"
            onClick={() =>
              setConfig({ ...config, layout: defaultLayout(config.totalPills) })
            }
          >
            Vrati zadani izgled
          </button>
        </section>
      )}

      {step === 6 && (
        <section className="panel grid gap-3">
          <h1 className="text-2xl font-semibold">Pregled</h1>
          <p>Blister: {normalized.totalPills} tableta</p>
          <p>
            Aktivne: {normalized.activeCount} · Placebo: {normalized.placeboCount}
          </p>
          <p>
            Početak: {formatCroatianDateShort(startDate)}, tableta {startingPill}
          </p>
          <p>Vrijeme: {normalized.usualIntakeTime}</p>
          <p>Pauza: {normalized.pauseDays} dana</p>
          <p className="muted text-sm leading-5">{DISCLAIMER}</p>
        </section>
      )}

      <div className="grid grid-cols-2 gap-2 mt-4">
        <button type="button" className="ghost-btn" onClick={back} disabled={step === 0}>
          Natrag
        </button>
        {step < STEPS - 1 ? (
          <button type="button" className="primary-btn" onClick={next}>
            Nastavi
          </button>
        ) : (
          <button
            type="button"
            className="primary-btn"
            onClick={() => finishOnboarding(normalized, startDate, startingPill)}
          >
            Započni praćenje
          </button>
        )}
      </div>
    </div>
  )
}
