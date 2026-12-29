'use client'

import { useRef, useState } from 'react'
import { Download, Trash2, Upload, UserPlus } from 'lucide-react'
import { useApp } from '@/components/app-store'
import { Btn, Card, PageHeader, SectionTitle } from '@/components/ui-kit'
import { ProfileForm, emptyProfileForm, profileToFormValues } from '@/components/profile-form'
import { todayISO } from '@/lib/dates'
import { currentWeightKg, parseBackup } from '@/lib/fittrack'
import { formatWeight } from '@/lib/units'

export default function SettingsPage() {
  const { profile, profiles, state, updateProfile, createProfile, switchProfile, deleteProfile, importState, resetAll } =
    useApp()
  const [savedMessage, setSavedMessage] = useState('')
  const [adding, setAdding] = useState(false)
  const [backupMessage, setBackupMessage] = useState('')
  const [backupError, setBackupError] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  if (!profile) return null

  const handleExport = () => {
    try {
      const payload = { app: 'b1-fitness', version: 1, exportedAt: new Date().toISOString(), data: state }
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `b1-fitness-backup-${todayISO()}.json`
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
      setBackupError('')
      setBackupMessage('Backup downloaded. Keep the file safe — use Restore backup to load it again on any device.')
    } catch (error) {
      console.log('[v0] Backup export failed:', error)
      setBackupMessage('')
      setBackupError('Could not create the backup file in this browser.')
    }
  }

  const handleRestoreFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      const text = await file.text()
      const next = parseBackup(JSON.parse(text))
      const names = next.profiles.map((p) => p.name).join(', ')
      const confirmed = window.confirm(
        `Restore this backup? It replaces all current data with ${next.profiles.length} ${
          next.profiles.length === 1 ? 'profile' : 'profiles'
        } (${names}).`,
      )
      if (!confirmed) return
      importState(next)
      setBackupError('')
      setBackupMessage(`Backup restored — ${names}.`)
    } catch (error) {
      console.log('[v0] Backup restore failed:', error)
      setBackupMessage('')
      setBackupError(error instanceof Error ? error.message : 'That file could not be read as a B1 Fitness backup.')
    }
  }

  const handleDeleteProfile = (id: string, name: string) => {
    if (
      !window.confirm(
        `Delete profile "${name}"? Its weekly plan, workout history and weigh-ins will be permanently removed.`,
      )
    ) {
      return
    }
    deleteProfile(id)
  }

  const handleReset = () => {
    if (
      !window.confirm(
        'Erase every profile, workout plan, log and weigh-in stored in this browser? This cannot be undone.',
      )
    ) {
      return
    }
    resetAll()
  }

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Settings"
        title="Profile & data"
        description="Edit your details, manage multiple profiles and keep your data safe with backup and restore. Everything is stored locally in this browser."
      />

      <Card className="p-5 sm:p-6">
        <SectionTitle hint="Your profile drives the dashboard, goal labels and weight target. Saving a new current weight also records today's weigh-in in the weight tracker.">
          Your profile
        </SectionTitle>
        <div className="mt-5">
          <ProfileForm
            key={profile.id}
            initial={profileToFormValues({ ...profile, weightKg: currentWeightKg(profile) })}
            submitLabel="Save profile"
            onSubmit={(input) => {
              updateProfile(input)
              setSavedMessage('Profile saved.')
            }}
          />
        </div>
        {savedMessage ? (
          <p role="status" className="mt-4 text-sm font-medium text-primary">
            {savedMessage}
          </p>
        ) : null}
      </Card>

      <Card className="p-5 sm:p-6">
        <SectionTitle
          hint="Each profile keeps its own weekly split, workout history and weigh-ins. Switch profiles whenever you like."
          action={
            <Btn variant="outline" size="sm" onClick={() => setAdding(true)} disabled={adding}>
              <UserPlus className="size-3.5" aria-hidden="true" /> Add profile
            </Btn>
          }
        >
          Profiles
        </SectionTitle>

        <ul className="mt-4 divide-y divide-border">
          {profiles.map((item) => {
            const active = item.id === profile.id
            const weight = currentWeightKg(item)
            return (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
                    <span className="truncate">{item.name}</span>
                    {active ? (
                      <span className="rounded-full bg-primary px-2 py-0.5 font-display text-[10px] font-bold uppercase tracking-wider text-primary-foreground">
                        Active
                      </span>
                    ) : null}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {item.logs.length} {item.logs.length === 1 ? 'workout day' : 'workout days'} logged ·{' '}
                    {item.weights.length} {item.weights.length === 1 ? 'weigh-in' : 'weigh-ins'}
                    {weight !== null ? ` · ${formatWeight(weight, item.unit)}` : ''}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {!active ? (
                    <Btn variant="outline" size="sm" onClick={() => switchProfile(item.id)}>
                      Switch
                    </Btn>
                  ) : null}
                  <Btn
                    variant="ghost"
                    size="iconSm"
                    aria-label={`Delete profile ${item.name}`}
                    onClick={() => handleDeleteProfile(item.id, item.name)}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                  </Btn>
                </div>
              </li>
            )
          })}
        </ul>

        {adding ? (
          <div className="mt-4 rounded-2xl border border-border bg-muted/30 p-4 sm:p-5">
            <h3 className="mb-4 font-display text-base font-bold uppercase tracking-[0.12em] text-foreground">
              New profile
            </h3>
            <ProfileForm
              initial={emptyProfileForm()}
              submitLabel="Create profile"
              onCancel={() => setAdding(false)}
              onSubmit={(input) => {
                createProfile(input)
                setAdding(false)
              }}
            />
          </div>
        ) : null}
      </Card>

      <Card className="p-5 sm:p-6">
        <SectionTitle hint="Backups are plain JSON files. Export one regularly — restoring replaces all profiles currently stored in this browser.">
          Backup & restore
        </SectionTitle>

        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          B1 Fitness works offline by saving everything in this browser&apos;s local storage on this device. Clearing
          browser data or moving to a new device will lose your history unless you have a backup file.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Btn onClick={handleExport}>
            <Download className="size-4" aria-hidden="true" /> Export backup
          </Btn>
          <Btn variant="outline" onClick={() => fileInputRef.current?.click()}>
            <Upload className="size-4" aria-hidden="true" /> Restore backup
          </Btn>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={handleRestoreFile}
            aria-hidden="true"
            tabIndex={-1}
          />
        </div>

        {backupMessage ? (
          <p role="status" className="mt-3 text-sm font-medium text-primary">
            {backupMessage}
          </p>
        ) : null}
        {backupError ? (
          <p role="alert" className="mt-3 text-sm font-medium text-destructive">
            {backupError}
          </p>
        ) : null}

        <div className="mt-6 border-t border-border pt-5">
          <h3 className="font-display text-sm font-bold uppercase tracking-[0.12em] text-destructive">Danger zone</h3>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted-foreground">
            Erase all profiles, plans, workout logs and weigh-ins from this browser. Export a backup first if you
            might want them back.
          </p>
          <Btn variant="danger" className="mt-3" onClick={handleReset}>
            <Trash2 className="size-4" aria-hidden="true" /> Erase all data
          </Btn>
        </div>
      </Card>
    </div>
  )
}
