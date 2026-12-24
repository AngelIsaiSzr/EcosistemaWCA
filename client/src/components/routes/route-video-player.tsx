import { useRef, useState } from "react";
import { LoaderCircle, Play } from "lucide-react";
import type { NetworkRouteVideo } from "@shared/network-routes";

function hasExternalCaptions(captionsUrl?: string) {
  if (!captionsUrl || typeof window === "undefined") return false;

  try {
    return new URL(captionsUrl, window.location.href).origin !== window.location.origin;
  } catch {
    return false;
  }
}

export function RouteVideoPlayer({ title, videoUrl, posterUrl, captionsUrl }: NetworkRouteVideo & { title: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [state, setState] = useState<"ready" | "loading" | "playing" | "error">("ready");

  async function play() {
    const video = videoRef.current;
    if (!video) return;
    if (video.error) video.load();
    setState("loading");

    try {
      await video.play();
      video.focus();
    } catch {
      setState("error");
    }
  }

  return (
    <figure className="relative aspect-video w-full overflow-hidden rounded-2xl border border-black/10 bg-black dark:border-white/10">
      <video
        ref={videoRef}
        aria-label={`Video de presentación de ${title}`}
        className="block h-full w-full object-contain"
        crossOrigin={hasExternalCaptions(captionsUrl) ? "anonymous" : undefined}
        src={videoUrl}
        poster={posterUrl}
        preload="metadata"
        controls
        controlsList="nodownload"
        playsInline
        onContextMenu={(event) => event.preventDefault()}
        onPlaying={() => setState("playing")}
        onError={() => setState("error")}
      >
        {captionsUrl && <track kind="subtitles" src={captionsUrl} srcLang="es" label="Español" />}
      </video>

      {(state === "ready" || state === "loading") && (
        <button
          type="button"
          aria-label={state === "loading" ? "Cargando video" : `Reproducir video de ${title}`}
          disabled={state === "loading"}
          onClick={play}
          className="absolute left-1/2 top-1/2 grid h-14 w-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[#FF3333] text-white shadow-lg transition-colors hover:bg-red-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white md:h-16 md:w-16"
        >
          {state === "loading"
            ? <LoaderCircle className="h-6 w-6 animate-spin" aria-hidden="true" />
            : <Play className="h-6 w-6 translate-x-0.5 fill-current" aria-hidden="true" />}
        </button>
      )}

      {state === "error" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/80 px-4 text-center text-sm text-white">
          <p role="status">No se pudo reproducir el video.</p>
          <button
            type="button"
            onClick={play}
            className="rounded-md border border-white/40 px-4 py-2 font-medium hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
          >
            Reintentar
          </button>
        </div>
      )}
    </figure>
  );
}
