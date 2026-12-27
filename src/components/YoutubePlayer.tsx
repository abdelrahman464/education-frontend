import { useEffect, useRef } from 'react'

type YoutubePlayerInstance = {
  destroy: () => void
}

type YoutubeNamespace = {
  Player: new (
    element: HTMLElement,
    options: {
      videoId: string
      width: string
      height: string
      playerVars: Record<string, number | string>
    },
  ) => YoutubePlayerInstance
}

declare global {
  interface Window {
    YT?: YoutubeNamespace
    onYouTubeIframeAPIReady?: () => void
  }
}

let apiPromise: Promise<void> | null = null

function loadYoutubeApi() {
  if (window.YT?.Player) {
    return Promise.resolve()
  }
  if (apiPromise) {
    return apiPromise
  }
  apiPromise = new Promise((resolve) => {
    const previous = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => {
      previous?.()
      resolve()
    }
    const script = document.createElement('script')
    script.src = 'https://www.youtube.com/iframe_api'
    document.head.appendChild(script)
  })
  return apiPromise
}

export default function YoutubePlayer({ videoId }: { videoId: string }) {
  const hostRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let player: YoutubePlayerInstance | null = null
    let cancelled = false
    void loadYoutubeApi().then(() => {
      if (cancelled || !hostRef.current || !window.YT?.Player) {
        return
      }
      player = new window.YT.Player(hostRef.current, {
        videoId,
        width: '100%',
        height: '100%',
        playerVars: { rel: 0, modestbranding: 1, playsinline: 1 },
      })
    })
    return () => {
      cancelled = true
      player?.destroy()
    }
  }, [videoId])

  return (
    <div className="overflow-hidden rounded-2xl bg-black shadow-sm">
      <div className="aspect-video w-full">
        <div ref={hostRef} className="h-full w-full" />
      </div>
    </div>
  )
}
