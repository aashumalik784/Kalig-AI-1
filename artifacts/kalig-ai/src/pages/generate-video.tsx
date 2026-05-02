import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useGenerateVideo, getGetGalleryQueryKey, getGetGalleryStatsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Video, Sparkles, AlertCircle, Clock, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

const STYLES = [
  { id: "cinematic", label: "Cinematic", description: "Film-quality scenes" },
  { id: "cartoon", label: "Cartoon", description: "Animated fun" },
  { id: "anime", label: "Anime", description: "Japanese animation" },
  { id: "realistic", label: "Realistic", description: "True to life" },
  { id: "moral_story", label: "Moral Story", description: "Educational content" },
] as const;

const DURATIONS = [5, 10] as const;

type Style = typeof STYLES[number]["id"];

interface VideoResult {
  id?: number;
  status: string;
  message?: string;
  videoUrl?: string | null;
  taskId?: string;
  error?: string;
}

export default function GenerateVideo() {
  const queryClient = useQueryClient();
  const [prompt, setPrompt] = useState("");
  const [style, setStyle] = useState<Style>("cinematic");
  const [duration, setDuration] = useState<number>(5);
  const [result, setResult] = useState<VideoResult | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const generateMutation = useGenerateVideo({
    mutation: {
      onSuccess: (data) => {
        const res = data as VideoResult;
        setResult(res);
        queryClient.invalidateQueries({ queryKey: getGetGalleryQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetGalleryStatsQueryKey() });
        if (res.status === "processing" && res.taskId) {
          startPolling(res.taskId);
        }
      },
      onError: (err: unknown) => {
        const msg = (err as { message?: string })?.message ?? "Generation failed";
        setResult({ status: "failed", error: msg });
      },
    },
  });

  const startPolling = (taskId: string) => {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = setInterval(async () => {
      try {
        const res = await fetch(`/api/video/status/${taskId}`);
        const data = await res.json() as { status: string; videoUrl?: string | null };
        if (data.status === "completed" || data.status === "failed") {
          clearInterval(pollRef.current!);
          pollRef.current = null;
          setResult((prev) => ({ ...prev!, status: data.status, videoUrl: data.videoUrl ?? null }));
          queryClient.invalidateQueries({ queryKey: getGetGalleryQueryKey() });
        }
      } catch {
        // keep polling
      }
    }, 10000);
  };

  useEffect(() => {
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  const handleGenerate = () => {
    if (!prompt.trim()) return;
    setResult(null);
    if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
    generateMutation.mutate({ data: { prompt, style, duration } });
  };

  return (
    <div className="flex flex-col lg:flex-row h-full min-h-[calc(100vh-4rem)]">
      <div className="w-full lg:w-96 border-b lg:border-b-0 lg:border-r border-border/50 bg-card/30 p-6 overflow-y-auto flex-shrink-0">
        <div className="mb-5">
          <h1 className="text-2xl font-bold text-foreground mb-1">Video Generation</h1>
          <p className="text-sm text-muted-foreground">Create AI-powered videos from text</p>
        </div>

        <div className="mb-5 p-3 rounded-lg border border-green-500/30 bg-green-500/5 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-green-400 flex-shrink-0" />
          <div>
            <p className="text-xs font-medium text-green-400">Kling AI Connected</p>
            <p className="text-xs text-muted-foreground">Your API key is configured and ready</p>
          </div>
        </div>

        <div className="mb-5">
          <label className="text-sm font-medium text-foreground block mb-2">Video Prompt</label>
          <Textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="A child learning a moral lesson about honesty, cartoon style, bright and colorful..."
            className="min-h-[120px] bg-background/50 border-border/50 focus:border-primary/50 resize-none"
            disabled={generateMutation.isPending}
          />
        </div>

        <div className="mb-5">
          <label className="text-sm font-medium text-foreground block mb-3">Video Style</label>
          <div className="grid grid-cols-2 gap-2">
            {STYLES.map((s) => (
              <button
                key={s.id}
                onClick={() => setStyle(s.id)}
                disabled={generateMutation.isPending}
                className={cn(
                  "flex flex-col items-start p-3 rounded-lg border text-xs font-medium transition-all duration-200",
                  style === s.id
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border/40 bg-background/30 text-muted-foreground hover:border-primary/30 hover:bg-primary/5"
                )}
              >
                <span className="font-semibold">{s.label}</span>
                <span className="text-[10px] opacity-70 mt-0.5">{s.description}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="mb-8">
          <label className="text-sm font-medium text-foreground block mb-3">Duration</label>
          <div className="flex gap-2">
            {DURATIONS.map((d) => (
              <button
                key={d}
                onClick={() => setDuration(d)}
                disabled={generateMutation.isPending}
                className={cn(
                  "flex-1 p-2 rounded-lg border text-xs font-semibold transition-all duration-200",
                  duration === d
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border/40 bg-background/30 text-muted-foreground hover:border-primary/30"
                )}
              >
                {d}s
              </button>
            ))}
          </div>
          <p className="text-[11px] text-muted-foreground mt-1.5">Kling AI v1 supports 5s and 10s videos</p>
        </div>

        <Button
          onClick={handleGenerate}
          disabled={generateMutation.isPending || !prompt.trim()}
          className="w-full bg-primary hover:bg-primary/90 text-primary-foreground h-12 text-base font-semibold shadow-lg shadow-primary/20 transition-all duration-300"
        >
          {generateMutation.isPending ? (
            <><Video className="mr-2 h-5 w-5 animate-pulse" />Submitting to Kling AI...</>
          ) : (
            <><Video className="mr-2 h-5 w-5" />Generate Video</>
          )}
        </Button>

        {generateMutation.isError && (
          <div className="mt-4 flex items-start gap-2 p-3 rounded-lg bg-destructive/10 border border-destructive/20">
            <AlertCircle className="h-4 w-4 text-destructive flex-shrink-0 mt-0.5" />
            <p className="text-xs text-destructive">Generation failed. Please try again.</p>
          </div>
        )}
      </div>

      <div className="flex-1 flex items-center justify-center p-8 bg-background/50">
        {generateMutation.isPending ? (
          <div className="flex flex-col items-center gap-4 text-center">
            <div className="relative w-72 h-40 rounded-2xl overflow-hidden border border-primary/20">
              <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-secondary/30 to-accent/10 animate-pulse" />
              <div className="flex items-center justify-center h-full">
                <Video className="h-12 w-12 text-primary/40 animate-pulse" />
              </div>
            </div>
            <p className="text-foreground font-medium">Submitting to Kling AI...</p>
            <p className="text-sm text-muted-foreground">This takes a moment</p>
          </div>
        ) : result ? (
          <div className="flex flex-col items-center gap-6 max-w-lg w-full">
            <div className={cn(
              "w-full p-6 rounded-2xl border text-center",
              result.status === "failed" ? "border-destructive/30 bg-destructive/5"
              : result.status === "processing" ? "border-primary/30 bg-primary/5"
              : result.status === "completed" ? "border-green-500/30 bg-green-500/5"
              : "border-accent/30 bg-accent/5"
            )}>
              {result.status === "processing" ? (
                <>
                  <div className="w-16 h-16 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto mb-4">
                    <Clock className="h-7 w-7 text-primary animate-pulse" />
                  </div>
                  <h3 className="text-lg font-semibold text-foreground mb-2">Video Processing</h3>
                  <p className="text-sm text-muted-foreground mb-3">Kling AI is generating your video. This takes 2-3 minutes.</p>
                  <div className="w-full bg-background/50 rounded-full h-2 overflow-hidden">
                    <div className="h-full bg-primary rounded-full animate-[pulse_2s_ease-in-out_infinite] w-1/2" />
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">Auto-checking status every 10 seconds...</p>
                </>
              ) : result.status === "completed" ? (
                <>
                  <Sparkles className="h-7 w-7 text-green-500 mx-auto mb-3" />
                  <h3 className="text-lg font-semibold text-foreground mb-2">Video Ready!</h3>
                  {result.videoUrl && (
                    <video src={result.videoUrl} controls className="w-full rounded-lg mt-3" />
                  )}
                </>
              ) : result.status === "failed" ? (
                <>
                  <AlertCircle className="h-7 w-7 text-destructive mx-auto mb-3" />
                  <h3 className="text-lg font-semibold text-foreground mb-2">Generation Failed</h3>
                  <p className="text-sm text-muted-foreground">{result.error ?? "Kling AI returned an error. Please try again."}</p>
                </>
              ) : (
                <>
                  <Clock className="h-7 w-7 text-accent mx-auto mb-3" />
                  <h3 className="text-lg font-semibold text-foreground mb-2">Request Saved</h3>
                  <p className="text-sm text-muted-foreground">{result.message}</p>
                </>
              )}
            </div>
            <div className="flex gap-2">
              <Badge variant="secondary" className="capitalize">{style}</Badge>
              <Badge variant="secondary">{duration}s</Badge>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4 text-center max-w-sm">
            <div className="w-20 h-20 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center">
              <Video className="h-8 w-8 text-primary" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-foreground mb-1">Create Your Video</h3>
              <p className="text-sm text-muted-foreground">
                Generate cinematic videos, moral stories, cartoon animations using Kling AI.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 w-full mt-2">
              {["Moral Story", "Cinematic Scene", "Cartoon Animation", "Anime Video"].map((ex) => (
                <button
                  key={ex}
                  onClick={() => setPrompt(`Create a ${ex.toLowerCase()}: `)}
                  className="p-3 rounded-lg border border-border/40 text-xs text-muted-foreground hover:border-primary/30 hover:text-primary hover:bg-primary/5 transition-all text-left"
                >
                  {ex}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
