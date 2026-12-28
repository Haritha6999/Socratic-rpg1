import React, { useEffect, useRef, useState } from "react";
import { Camera, Eraser, PenTool, Trash2, X } from "lucide-react";

interface SketchModalProps {
  open: boolean;
  diagramHint?: string;
  onClose: () => void;
  onSendSketch: (jpegBase64: string, previewDataUrl: string) => void;
}

export const SketchModal: React.FC<SketchModalProps> = ({
  open,
  diagramHint,
  onClose,
  onSendSketch,
}) => {
  const [mode, setMode] = useState<"draw" | "camera">("draw");
  const [penColor, setPenColor] = useState<string>("#111625");
  const [isEraser, setIsEraser] = useState(false);
  const [camError, setCamError] = useState<string | null>(null);
  const [camActive, setCamActive] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCamActive(false);
  };

  useEffect(() => {
    if (!open) {
      stopCamera();
      setCamError(null);
      return;
    }
    if (mode === "draw") {
      stopCamera();
      requestAnimationFrame(() => initCanvas());
    } else {
      startCamera();
    }
    return () => stopCamera();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, mode]);

  const initCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#FAF9F5";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "rgba(17, 22, 37, 0.06)";
    ctx.lineWidth = 1;
    for (let x = 24; x < canvas.width; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = 24; y < canvas.height; y += 24) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }
  };

  const startCamera = async () => {
    setCamError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "environment",
          width: { ideal: 768 },
          height: { ideal: 576 },
        },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCamActive(true);
    } catch {
      setCamError(
        "Camera access was blocked or unavailable. Switch to Draw Diagram to sketch directly."
      );
      setCamActive(false);
    }
  };

  const getPointerPos = (
    e: React.PointerEvent<HTMLCanvasElement>
  ): { x: number; y: number } => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const { x, y } = getPointerPos(e);
    drawingRef.current = true;
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const { x, y } = getPointerPos(e);
    ctx.strokeStyle = isEraser ? "#FAF9F5" : penColor;
    ctx.lineWidth = isEraser ? 18 : 3.2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
  };

  const handleSubmit = () => {
    if (mode === "draw") {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
      const base64 = dataUrl.split(",")[1] || "";
      onSendSketch(base64, dataUrl);
      onClose();
      return;
    }

    const video = videoRef.current;
    if (!video || !camActive) return;
    const offscreen = document.createElement("canvas");
    offscreen.width = Math.min(768, video.videoWidth || 640);
    offscreen.height = Math.min(576, video.videoHeight || 480);
    const ctx = offscreen.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, offscreen.width, offscreen.height);
    const dataUrl = offscreen.toDataURL("image/jpeg", 0.85);
    const base64 = dataUrl.split(",")[1] || "";
    stopCamera();
    onSendSketch(base64, dataUrl);
    onClose();
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Submit diagram sketch"
    >
      <div className="w-full max-w-2xl rounded-xl border border-line-strong bg-surface p-5 shadow-2xl sm:p-6">
        <div className="flex items-start justify-between gap-4 border-b border-line pb-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-ink">
              Verify a Diagram or Equation
            </h2>
            {diagramHint && (
              <p className="mt-1 text-sm text-ink-muted">Suggested sketch: {diagramHint}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            aria-label="Close sketch verification"
            className="rounded-lg p-2 text-ink-muted transition-colors hover:bg-elevated hover:text-ink focus-visible:outline-2 focus-visible:outline-accent"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 flex items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 rounded-lg border border-line bg-canvas p-1">
            <button
              type="button"
              onClick={() => setMode("draw")}
              className={`inline-flex items-center gap-2 whitespace-nowrap rounded-md px-3.5 py-2 text-xs font-medium transition-colors ${
                mode === "draw"
                  ? "bg-elevated text-ink"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              <PenTool className="h-3.5 w-3.5" />
              Draw Diagram
            </button>
            <button
              type="button"
              onClick={() => setMode("camera")}
              className={`inline-flex items-center gap-2 whitespace-nowrap rounded-md px-3.5 py-2 text-xs font-medium transition-colors ${
                mode === "camera"
                  ? "bg-elevated text-ink"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              <Camera className="h-3.5 w-3.5" />
              Use Camera
            </button>
          </div>

          {mode === "draw" && (
            <div className="flex items-center gap-2">
              {[
                { color: "#111625", label: "Dark ink" },
                { color: "#B87A1E", label: "Amber ink" },
                { color: "#C23B4B", label: "Crimson ink" },
                { color: "#1A7F5A", label: "Emerald ink" },
              ].map((swatch) => (
                <button
                  key={swatch.color}
                  type="button"
                  aria-label={swatch.label}
                  onClick={() => {
                    setIsEraser(false);
                    setPenColor(swatch.color);
                  }}
                  className={`h-6 w-6 rounded-full border transition-transform ${
                    !isEraser && penColor === swatch.color
                      ? "scale-110 border-ink"
                      : "border-line-strong"
                  }`}
                  style={{ backgroundColor: swatch.color }}
                />
              ))}
              <button
                type="button"
                onClick={() => setIsEraser((prev) => !prev)}
                aria-label="Toggle eraser"
                className={`rounded-md p-1.5 text-xs transition-colors ${
                  isEraser
                    ? "bg-accent/20 text-accent"
                    : "text-ink-muted hover:bg-elevated hover:text-ink"
                }`}
              >
                <Eraser className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={initCanvas}
                aria-label="Clear canvas"
                className="rounded-md p-1.5 text-ink-muted transition-colors hover:bg-elevated hover:text-ink"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>

        <div className="mt-4 overflow-hidden rounded-lg border border-line bg-canvas">
          {mode === "draw" ? (
            <canvas
              ref={canvasRef}
              width={720}
              height={400}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={handlePointerUp}
              className="block h-[260px] w-full cursor-crosshair touch-none bg-[#FAF9F5] sm:h-[320px]"
            />
          ) : (
            <div className="flex h-[260px] w-full items-center justify-center sm:h-[320px]">
              {camError ? (
                <p className="max-w-sm px-6 text-center text-sm text-danger-ink">{camError}</p>
              ) : (
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="h-full w-full object-cover"
                />
              )}
            </div>
          )}
        </div>

        <div className="mt-5 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium text-ink-muted transition-colors hover:bg-elevated hover:text-ink"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={mode === "camera" && !camActive}
            onClick={handleSubmit}
            className="whitespace-nowrap rounded-lg bg-accent px-5 py-2 text-sm font-semibold text-accent-ink transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-45"
          >
            Send Sketch
          </button>
        </div>
      </div>
    </div>
  );
};
