// Offline support. The build id in the registration URL gives each deploy its own cache.
const PREFIX = 'b1-fitness-'
const CACHE = PREFIX + (new URL(self.location.href).searchParams.get('v') || 'dev')

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
const PAGES = [
  '/', '/workout', '/planner', '/exercises', '/records', '/history',
  '/weekly', '/monthly', '/weight', '/settings',
  ...DAYS.map((day) => '/planner/' + day),
]
const FILES = [
  '/manifest.webmanifest', '/b1-fitness-logo-512.png', '/images/hero-gym.png',
  '/icon-64.png', '/icon-192.png', '/apple-icon.png',
]

async function precache() {
  const cache = await caches.open(CACHE)
  const assets = new Set(FILES)
  await Promise.all(
    PAGES.map(async (page) => {
      const response = await fetch(page, { cache: 'reload' })
      if (!response.ok) throw new Error('Could not cache ' + page)
      const html = await response.clone().text()
      for (const match of html.matchAll(/\/_next\/static\/[^"'\\\s)]+/g)) assets.add(match[0])
      await cache.put(page, response)
    }),
  )
  // Fonts are referenced from inside the stylesheets.
  for (const url of [...assets].filter((u) => u.endsWith('.css'))) {
    const css = await (await fetch(url)).text()
    for (const match of css.matchAll(/url\(["']?([^"')]+)["']?\)/g)) {
      const resolved = new URL(match[1], new URL(url, self.location.origin))
      if (resolved.origin === self.location.origin) assets.add(resolved.pathname)
    }
  }
  await cache.addAll([...assets])
}

self.addEventListener('install', (event) => {
  event.waitUntil(precache())
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  )
})

async function networkFirst(request) {
  const cache = await caches.open(CACHE)
  try {
    const response = await fetch(request)
    if (response.ok) await cache.put(new URL(request.url).pathname, response.clone())
    return response
  } catch {
    return (await cache.match(request, { ignoreSearch: true })) || (await cache.match('/')) || Response.error()
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE)
  const cached = await cache.match(request)
  if (cached) return cached
  const response = await fetch(request)
  if (response.ok) await cache.put(request, response.clone())
  return response
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin) return
  if (request.mode === 'navigate') event.respondWith(networkFirst(request))
  else if (url.pathname.startsWith('/_next/static/') || FILES.includes(url.pathname))
    event.respondWith(cacheFirst(request))
})
