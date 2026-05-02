import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useGenerateVideo, getGetGalleryQueryKey, getGetGalleryStatsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Video, Sparkles, AlertCircle, Clock, Info } from "lucide-react";
import { cn } from "@/lib/utils";

const STYLES = [
  { id: "cinematic", label: "Cinematic", description: "Film-quality scenes" },
  { id: "cartoon", label: "Cartoon", description: "Animated fun" },
  { id: "anime", label: "Anime", description: "Japanese animation" },
  { id: "realistic", label: "Realistic", description: "True to life" },
  { id: "moral_story", label: "Moral Story", description: "Educational content" },
] as const;

const DURATIONS = [5, 10, 30, 60] as const;

type Style = typeof STYLES[number]["id"];

export default function GenerateVideo() {
  const queryClient = useQueryClient();
  const [prompt, setPrompt] = useState("");
  const [style, setStyle] = useState<Style>("cinematic");
  const [duration, setDuration] = useState<number>(5);
  const [apiKey, setApiKey] = useState("");
  const [result, setResult] = useState<{ status: string; message?: string; videoUrl?: string | null } | null>(null);

  const generateMutation = useGenerateVideo({
    mutation: {
      onSuccess: (data) => {
        setResult({ status: data.status, message: data.message ?? undefined, videoUrl: data.videoUrl ?? null });
        queryClient.invalidateQueries({ queryKey: getGetGalleryQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetGalleryStatsQueryKey() });
      },
    },
  });

  const handleGenerate = () => {
    if (!prompt.trim()) return;
    setResult(null);
    generateMutation.mutate({
      data: {
        prompt,
        style,
        duration,
        apiKey: apiKey.trim() || undefined,
      },
    });
  };

  return (
    <div className="flex flex-col lg:flex-row h-full min-h-[calc(100vh-4rem)]">
      {/* Controls Panel */}
      <div className="w-full lg:w-96 border-b lg:border-b-0 lg:border-r border-border/50 bg-card/30 p-6 overflow-y-auto flex-shrink-0">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-foreground mb-1">Video Generation</h1>
          <p className="text-sm text-muted-foreground">Create AI-powered videos from text</p>
        </div>

        {/* Kling API Key Notice */}
        <div className="mb-6 p-4 rounded-lg border border-accent/20 bg-accent/5">
          <div className="flex items-start gap-2">
            <Info className="h-4 w-4 text-accent flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-medium text-accent mb-1">Kling AI Required</p>
              <p className="text-xs text-muted-foreground">
                Real video generation uses Kling AI. Add your API key below for actual video output, or generate a demo request.
              </p>
            </div>
          </div>
        </div>

        {/* Prompt */}
        <div className="mb-6">
          <label className="text-sm font-medium text-foreground block mb-2">Video Prompt</label>
          <Textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="A child learning a moral lesson about honesty, cartoon style, bright and colorful..."
            className="min-h-[120px] bg-background/50 border-border/50 focus:border-primary/50 resize-none"
            disabled={generateMutation.isPending}
          />
        </div>

        {/* Style */}
        <div className="mb-6">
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

        {/* Duration */}
        <div className="mb-6">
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
        </div>

        {/* Kling API Key */}
        <div className="mb-8">
          <label className="text-sm font-medium text-foreground block mb-2">
            Kling AI API Key <span className="text-muted-foreground font-normal">(optional)</span>
          </label>
          <Input
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="sk-kling-..."
            className="bg-background/50 border-border/50 focus:border-primary/50"
            disabled={generateMutation.isPending}
          />
          <p className="text-[11px] text-muted-foreground mt-1">
            Get your key from <span className="text-accent">klingai.com</span>
          </p>
        </div>

        {/* Generate Button */}
        <Button
          onClick={handleGenerate}
          disabled={generateMutation.isPending || !prompt.trim()}
          className="w-full bg-primary hover:bg-primary/90 text-primary-foreground h-12 text-base font-semibold shadow-lg shadow-primary/20 transition-all duration-300"
        >
          {generateMutation.isPending ? (
            <>
              <Video className="mr-2 h-5 w-5 animate-pulse" />
              Processing...
            </>
          ) : (
            <>
              <Video className="mr-2 h-5 w-5" />
              Generate Video
            </>
          )}
        </Button>

        {generateMutation.isError && (
          <div className="mt-4 flex items-start gap-2 p-3 rounded-lg bg-destructive/10 border border-destructive/20">
            <AlertCircle className="h-4 w-4 text-destructive flex-shrink-0 mt-0.5" />
            <p className="text-xs text-destructive">
              Generation failed. Please check your API key or try again.
            </p>
          </div>
        )}
      </div>

      {/* Preview Area */}
      <div className="flex-1 flex items-center justify-center p-8 bg-background/50">
        {generateMutation.isPending ? (
          <div className="flex flex-col items-center gap-4 text-center">
            <div className="relative w-72 h-40 rounded-2xl overflow-hidden border border-primary/20">
              <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-secondary/30 to-accent/10 animate-pulse" />
              <div className="flex items-center justify-center h-full">
                <Video className="h-12 w-12 text-primary/40 animate-pulse" />
              </div>
            </div>
            <div>
              <p className="text-foreground font-medium mb-1">Processing your video request...</p>
              <p className="text-sm text-muted-foreground">Video generation takes 2-3 minutes</p>
            </div>
          </div>
        ) : result ? (
          <div className="flex flex-col items-center gap-6 max-w-lg w-full">
            <div
              className={cn(
                "w-full p-6 rounded-2xl border text-center",
                result.status === "demo"
                  ? "border-accent/30 bg-accent/5"
                  : result.status === "processing"
                  ? "border-primary/30 bg-primary/5"
                  : "border-green-500/30 bg-green-500/5"
              )}
            >
              {result.status === "demo" ? (
                <>
                  <div className="w-16 h-16 rounded-full bg-accent/10 border border-accent/20 flex items-center justify-center mx-auto mb-4">
                    <Info className="h-7 w-7 text-accent" />
                  </div>
                  <h3 className="text-lg font-semibold text-foreground mb-2">Request Saved</h3>
                  <p className="text-sm text-muted-foreground mb-4">{result.message}</p>
                  <p className="text-sm text-foreground font-medium mb-3">To generate real videos:</p>
                  <ol className="text-sm text-muted-foreground text-left space-y-2 bg-background/30 rounded-lg p-4">
                    <li className="flex gap-2">
                      <span className="text-primary font-bold">1.</span>
                      <span>Visit <span className="text-accent">klingai.com</span> and create an account</span>
                    </li>
                    <li className="flex gap-2">
                      <span className="text-primary font-bold">2.</span>
                      <span>Get your API key from the developer dashboard</span>
                    </li>
                    <li className="flex gap-2">
                      <span className="text-primary font-bold">3.</span>
                      <span>Add the API key in the field and generate again</span>
                    </li>
                  </ol>
                </>
              ) : result.status === "processing" ? (
                <>
                  <div className="w-16 h-16 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto mb-4">
                    <Clock className="h-7 w-7 text-primary animate-pulse" />
                  </div>
                  <h3 className="text-lg font-semibold text-foreground mb-2">Video Processing</h3>
                  <p className="text-sm text-muted-foreground">{result.message}</p>
                </>
              ) : (
                <>
                  <Sparkles className="h-7 w-7 text-green-500 mx-auto mb-3" />
                  <h3 className="text-lg font-semibold text-foreground mb-2">Video Ready!</h3>
                  {result.videoUrl && (
                    <video
                      src={result.videoUrl}
                      controls
                      className="w-full rounded-lg mt-3"
                    />
                  )}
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
                Generate cinematic videos, moral stories, cartoon animations, and more using advanced AI.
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
