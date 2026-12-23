export const DISCLAIMER =
  'Moj blister služi samo za vizualno praćenje, podsjetnike i evidenciju uzimanja tableta. Aplikacija ne daje medicinske savjete, ne preporučuje doziranje i ne procjenjuje zaštitu od trudnoće. Za zdravstvena pitanja obratite se liječniku ili ljekarniku.'

export const NOTIFICATION_LIMITS =
  'Preglednik može prikazati obavijest samo dok je aplikacija otvorena ili, na nekim uređajima, dok je dodana na početni zaslon. Kad je kartica ili preglednik zatvoren, pozadinske obavijesti nisu zajamčene, osobito na iPhoneu u Safariju ako aplikacija nije dodana na početni zaslon. Aplikacija radi u potpunosti i bez dopuštenja za obavijesti.'

export const STATUS_LABEL: Record<string, string> = {
  future: 'još nije na redu',
  today: 'danas na redu',
  taken: 'popijena',
  missed: 'propuštena',
  unrecorded: 'neevidentirano',
  before_tracking: 'prije početka praćenja',
}

export const ARCHIVE_REASON_LABEL: Record<string, string> = {
  completed: 'završen blister',
  replaced: 'zamijenjen blister',
  lost: 'izgubljen blister',
  manual: 'novi blister',
}
