import { useRef, useState } from 'react'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { DISCLAIMER, NOTIFICATION_LIMITS } from '../lib/copy'
import { todayLocal } from '../lib/dates'
import { normalizeConfig } from '../lib/defaults'
import {
  notificationsSupported,
  requestNotificationPermission,
} from '../lib/reminders'
import { exportStateJson, importStateJson } from '../lib/storage'
import { useAppState } from '../state/AppStateContext'
import type {
  BlisterConfig,
  Direction,
  Orientation,
  PathOrder,
  PlaceboPlacement,
  ThemePreference,
} from '../lib/types'

export function SettingsScreen() {
  const {
    state,
    today,
    saveConfig,
    saveSettings,
    setPosition,
    setStartDate,
    startNewBlister,
    replaceState,
    resetAll,
  } = useAppState()

  const blister = state.currentBlister
  const [config, setConfig] = useState<BlisterConfig>(state.config)
  const [position, setPositionDraft] = useState(blister?.startingPill ?? 1)
  const [startDate, setStartDateDraft] = useState(blister?.startDate ?? todayLocal())
  const [newStartPill, setNewStartPill] = useState(1)
  const [message, setMessage] = useState('')
  const [confirmReset, setConfirmReset] = useState(false)
  const [confirmFuture, setConfirmFuture] = useState(false)
  const [confirmNew, setConfirmNew] = useState<'manual' | 'lost' | 'replaced' | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const persistVisual = () => {
    saveConfig(normalizeConfig(config))
    setMessage('Postavke izgleda i podsjetnika su spremljene.')
  }

  const downloadBackup = () => {
    const blob = new Blob([exportStateJson(state)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `moj-blister-sigurnosna-kopija-${today}.json`
    link.click()
    URL.revokeObjectURL(url)
  }

  const onImport = async (file: File) => {
    try {
      const text = await file.text()
      const next = importStateJson(text)
      replaceState(next)
      setConfig(next.config)
      setMessage('Sigurnosna kopija je uvezena.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Uvoz nije uspio.')
    }
  }

  return (
    <div className="grid gap-4">
      <header>
        <h1 className="text-2xl font-semibold">Postavke</h1>
        <p className="muted text-sm mt-1">Sve ostaje samo na ovom uređaju.</p>
      </header>

      {message && <p className="panel text-sm">{message}</p>}

      <section className="panel grid gap-3">
        <h2 className="font-semibold">Praćenje</h2>
        <label className="field">
          <span className="label">Naziv ili marka</span>
          <input
            value={config.brandName}
            onChange={(event) => setConfig({ ...config, brandName: event.target.value })}
          />
        </label>
        <label className="field">
          <span className="label">Uobičajeno vrijeme uzimanja</span>
          <input
            type="time"
            value={config.usualIntakeTime}
            onChange={(event) => setConfig({ ...config, usualIntakeTime: event.target.value })}
          />
        </label>
        <label className="field">
          <span className="label">Datum početka praćenja</span>
          <input
            type="date"
            value={startDate}
            onChange={(event) => setStartDateDraft(event.target.value)}
          />
        </label>
        <button
          type="button"
          className="ghost-btn"
          onClick={() => {
            setStartDate(startDate)
            setMessage('Datum početka praćenja je ažuriran. Povijest je sačuvana.')
          }}
        >
          Spremi datum početka
        </button>
        <label className="field">
          <span className="label">Trenutačna tableta na redu</span>
          <input
            type="number"
            min={1}
            max={blister?.config.totalPills ?? config.totalPills}
            value={position}
            onChange={(event) => setPositionDraft(Number(event.target.value))}
          />
        </label>
        <button
          type="button"
          className="ghost-btn"
          onClick={() => {
            setPosition(position, today)
            setMessage('Položaj u blisteru je promijenjen od danas. Ranija povijest ostaje.')
          }}
        >
          Promijeni trenutačni položaj
        </button>
      </section>

      <section className="panel grid gap-3">
        <h2 className="font-semibold">Novi blister</h2>
        <label className="field">
          <span className="label">Početna tableta novog blistera</span>
          <input
            type="number"
            min={1}
            max={config.totalPills}
            value={newStartPill}
            onChange={(event) => setNewStartPill(Number(event.target.value))}
          />
        </label>
        <button type="button" className="ghost-btn" onClick={() => setConfirmNew('manual')}>
          Započni novi blister
        </button>
        <button type="button" className="ghost-btn" onClick={() => setConfirmNew('lost')}>
          Evidentiraj izgubljeni blister
        </button>
        <button type="button" className="ghost-btn" onClick={() => setConfirmNew('replaced')}>
          Evidentiraj zamijenjeni blister
        </button>
      </section>

      <section className="panel grid gap-3">
        <h2 className="font-semibold">Buduća konfiguracija blistera</h2>
        <p className="muted text-sm">
          Promjene broja tableta, placeba i pauze primjenjuju se na sljedeći blister, nakon potvrde.
        </p>
        <label className="field">
          <span className="label">Ukupno tableta</span>
          <input
            type="number"
            min={1}
            max={42}
            value={config.totalPills}
            onChange={(event) =>
              setConfig({ ...config, totalPills: Number(event.target.value) })
            }
          />
        </label>
        <label className="field">
          <span className="label">Placebo tablete</span>
          <input
            type="number"
            min={0}
            max={config.totalPills}
            value={config.placeboCount}
            onChange={(event) =>
              setConfig({ ...config, placeboCount: Number(event.target.value) })
            }
          />
        </label>
        <label className="field">
          <span className="label">Položaj placeba</span>
          <select
            value={config.placeboPlacement}
            onChange={(event) =>
              setConfig({
                ...config,
                placeboPlacement: event.target.value as PlaceboPlacement,
              })
            }
          >
            <option value="end">Na kraju</option>
            <option value="start">Na početku</option>
            <option value="custom">Prilagođeno</option>
          </select>
        </label>
        <label className="field">
          <span className="label">Dani pauze</span>
          <input
            type="number"
            min={0}
            max={21}
            value={config.pauseDays}
            onChange={(event) => setConfig({ ...config, pauseDays: Number(event.target.value) })}
          />
        </label>
        <button type="button" className="ghost-btn" onClick={() => setConfirmFuture(true)}>
          Spremi za buduće blistere
        </button>
      </section>

      <section className="panel grid gap-3">
        <h2 className="font-semibold">Izgled blistera</h2>
        <div className="grid grid-cols-2 gap-2">
          <label className="field">
            <span className="label">Redovi</span>
            <input
              type="number"
              min={1}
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
          <span className="label">Smjer</span>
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
        <label className="check-row">
          <input
            type="checkbox"
            checked={config.layout.showNumbers}
            onChange={(event) =>
              setConfig({
                ...config,
                layout: { ...config.layout, showNumbers: event.target.checked },
              })
            }
          />
          Prikaži brojeve tableta
        </label>
        <label className="check-row">
          <input
            type="checkbox"
            checked={config.layout.showWeekdays}
            onChange={(event) =>
              setConfig({
                ...config,
                layout: { ...config.layout, showWeekdays: event.target.checked },
              })
            }
          />
          Prikaži dane u tjednu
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
        <button type="button" className="primary-btn" onClick={persistVisual}>
          Spremi izgled i vrijeme
        </button>
      </section>

      <section className="panel grid gap-3">
        <h2 className="font-semibold">Podsjetnici</h2>
        <label className="check-row">
          <input
            type="checkbox"
            checked={state.settings.reminderEnabled}
            onChange={(event) => saveSettings({ reminderEnabled: event.target.checked })}
          />
          Prikaži podsjetnik u aplikaciji
        </label>
        <label className="check-row">
          <input
            type="checkbox"
            checked={state.settings.discreetNotifications}
            onChange={(event) => saveSettings({ discreetNotifications: event.target.checked })}
          />
          Diskretan tekst obavijesti
        </label>
        <button
          type="button"
          className="ghost-btn"
          onClick={async () => {
            const permission = await requestNotificationPermission()
            if (permission === 'granted') {
              saveSettings({ notificationsEnabled: true })
              setMessage('Obavijesti preglednika su uključene dok je aplikacija dostupna.')
            } else if (permission === 'unsupported') {
              setMessage('Ovaj preglednik ne podržava obavijesti. Aplikacija i dalje radi.')
            } else {
              saveSettings({ notificationsEnabled: false })
              setMessage('Dopuštenje nije dano. Aplikacija radi i bez obavijesti.')
            }
          }}
        >
          Zatraži obavijesti preglednika
        </button>
        <p className="muted text-xs leading-5">
          {notificationsSupported()
            ? NOTIFICATION_LIMITS
            : `Obavijesti preglednika nisu dostupne. ${NOTIFICATION_LIMITS}`}
        </p>
      </section>

      <section className="panel grid gap-3">
        <h2 className="font-semibold">Izgled aplikacije</h2>
        <div className="chip-row">
          {([
            ['light', 'Svijetli'],
            ['dark', 'Tamni'],
            ['system', 'Sustav'],
          ] as Array<[ThemePreference, string]>).map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={`chip${state.settings.theme === value ? ' active' : ''}`}
              aria-pressed={state.settings.theme === value}
              onClick={() => saveSettings({ theme: value })}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      <section className="panel grid gap-3">
        <h2 className="font-semibold">Sigurnosna kopija</h2>
        <button
          type="button"
          className="ghost-btn"
          onClick={() => {
            downloadBackup()
            setMessage('Sigurnosna kopija je preuzeta.')
          }}
        >
          Izvezi JSON
        </button>
        <button type="button" className="ghost-btn" onClick={() => fileRef.current?.click()}>
          Uvezi JSON
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) void onImport(file)
            else setMessage('Nije odabrana datoteka za uvoz.')
            event.target.value = ''
          }}
        />
      </section>

      <section className="panel grid gap-3">
        <h2 className="font-semibold">Brisanje podataka</h2>
        <button type="button" className="danger-btn" onClick={() => setConfirmReset(true)}>
          Obriši sve podatke
        </button>
      </section>

      <p className="muted text-xs leading-5">{DISCLAIMER}</p>

      {confirmFuture && (
        <ConfirmDialog
          title="Primijeni na buduće blistere?"
          body="Trenutačni blister zadržava sadašnji broj tableta. Nova konfiguracija vrijedi od sljedećeg blistera."
          confirmLabel="Potvrdi"
          onCancel={() => setConfirmFuture(false)}
          onConfirm={() => {
            saveConfig({
              ...state.config,
              ...normalizeConfig(config),
              layout: state.currentBlister?.config.layout ?? config.layout,
            })
            setConfirmFuture(false)
            setMessage('Buduća konfiguracija je spremljena.')
          }}
        />
      )}

      {confirmNew && (
        <ConfirmDialog
          title="Arhivirati trenutačni blister?"
          body="Dosadašnja evidencija ostat će u povijesti. Novi blister kreće danas."
          confirmLabel="Nastavi"
          onCancel={() => setConfirmNew(null)}
          onConfirm={() => {
            startNewBlister(confirmNew, today, newStartPill)
            setConfirmNew(null)
            setMessage('Novi blister je započet. Prethodni je u povijesti.')
          }}
        />
      )}

      {confirmReset && (
        <ConfirmDialog
          title="Obrisati sve podatke?"
          body="Ova radnja briše blister, povijest i postavke s ovog uređaja. Radnja se ne može poništiti."
          confirmLabel="Da, obriši sve"
          danger
          onCancel={() => setConfirmReset(false)}
          onConfirm={() => {
            resetAll()
            setConfirmReset(false)
          }}
        />
      )}
    </div>
  )
}
