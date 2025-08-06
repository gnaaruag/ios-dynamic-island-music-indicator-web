"use client";
import { useEffect, useState, useRef } from "react";
import { getGradientFromImage } from "@/utils/getDominantColor";
import Image from "next/image";

type Props = {
  albumSrc: string;
  audioSrc: string;
  songTitle: string;
  artistName: string;
};

export default function MusicIndicator({
  albumSrc,
  audioSrc,
  songTitle,
  artistName,
}: Props) {
  const [hovered, setHovered] = useState(false);
  const [gradientStyle, setGradientStyle] = useState<string>(
    "linear-gradient(to right, #facc15, #fbbf24)"
  );
  const audioRef = useRef<HTMLAudioElement>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const barHeights = useRef<number[]>(new Array(6).fill(4));
  const [, setTick] = useState(0);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const animationIdRef = useRef<number | null>(null);
  const hasSetupAudioCtx = useRef(false);

  useEffect(() => {
    getGradientFromImage(albumSrc).then(setGradientStyle);
  }, [albumSrc]);

  useEffect(() => {
    return () => {
      if (audioCtxRef.current) audioCtxRef.current.close();
      if (animationIdRef.current) cancelAnimationFrame(animationIdRef.current);
    };
  }, []);

  const setupAudioContext = () => {
    if (!audioCtxRef.current && audioRef.current) {
      const AudioCtxClass =
        window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtxClass();
      audioCtxRef.current = ctx;

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.85;

      const source = ctx.createMediaElementSource(audioRef.current);
      source.connect(analyser);
      analyser.connect(ctx.destination);

      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      const animate = () => {
        analyser.getByteFrequencyData(dataArray);

        const barCount = 6;
        const overlapWidth = 3;
        const step = bufferLength / (barCount + 1);
        const spring = 0.9; // ← how “snappy” the bars will spring toward target

        for (let i = 0; i < barCount; i++) {
          const centerIndex = Math.floor((i + 1) * step);
          const start = Math.max(0, centerIndex - overlapWidth);
          const end = Math.min(bufferLength - 1, centerIndex + overlapWidth);

          let sum = 0;
          for (let j = start; j <= end; j++) {
            sum += dataArray[j];
          }

          const avg = sum / (end - start + 1 || 1);
          const scaleFactor = 40 - Math.abs(i - (barCount - 1) / 2) * 5;
          const targetHeight = Math.max(8, (avg / 255) ** 0.85 * scaleFactor);

          // spring interpolation toward new target
          barHeights.current[i] +=
            (targetHeight - barHeights.current[i]) * spring;
        }

        setTick((t) => t + 1);
        animationIdRef.current = requestAnimationFrame(animate);
      };

      animate();
    }
  };

  const handleHoverEnter = () => {
    setHovered(true);
    if (!hasSetupAudioCtx.current) {
      setupAudioContext();
      hasSetupAudioCtx.current = true;
    }
  };

  const togglePlay = async () => {
    if (!audioRef.current) return;

    if (!audioCtxRef.current) {
      setupAudioContext();
    }

    if (audioCtxRef.current?.state === "suspended") {
      await audioCtxRef.current.resume();
    }

    if (isPlaying) {
      audioRef.current.pause();
    } else {
      await audioRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
      setDuration(audioRef.current.duration);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = Number(e.target.value);
    if (audioRef.current) {
      audioRef.current.currentTime = time;
      setCurrentTime(time);
    }
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  };

  const progressPercent = (currentTime / duration) * 100 || 0;

  return (
    <div
      className={`transition-all duration-200 overflow-hidden bg-black shadow-md cursor-pointer ${
        hovered ? "w-96 h-48 rounded-4xl p-4" : "w-64 h-12 rounded-full"
      }`}
      onMouseEnter={handleHoverEnter}
      onMouseLeave={() => setHovered(false)}
    >
      <div className="flex items-center h-full p-2">
        {!hovered ? (
          <>
            <div className="w-8 h-8 relative rounded-md overflow-hidden mx-2 transition-all duration-500">
              <Image
                src={albumSrc}
                alt="Album Art"
                fill
                className="object-cover"
              />
            </div>
            <div className="ml-auto mr-2 flex items-center justify-center gap-[2px] h-full">
              {barHeights.current.map((height, i) => (
                <div
                  key={i}
                  className="bar"
                  style={{
                    width: "2px",
                    height: `${barHeights.current[i]}px`,
                    background: gradientStyle,
                    borderRadius: "2px",
                  }}
                />
              ))}
            </div>
          </>
        ) : (
          <div className="flex flex-col justify-between h-full w-full ml-2">
            <div className="flex justify-between items-start">
              <div className="flex items-start gap-3">
                <div className="w-16 h-16 relative rounded-md overflow-hidden">
                  <Image
                    src={albumSrc}
                    alt="Album Art"
                    fill
                    className="object-cover"
                  />
                </div>
                <div className="flex flex-col justify-center">
                  <p className="text-white font-bold">{songTitle}</p>
                  <p className="text-gray-400 text-sm">{artistName}</p>
                </div>
              </div>

              <div className="flex items-center gap-[2px] mt-1 mr-2">
                {barHeights.current.map((height, i) => (
                  <div
                    key={i}
                    style={{
                      width: "2px",
                      height: `${height}px`,
                      background: gradientStyle,
                      borderRadius: "2px",
                      transition: "height 0.2s",
                    }}
                  />
                ))}
              </div>
            </div>

            <div className="w-full mt-2">
              <div className="flex justify-between text-gray-400 text-xs mb-1">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration - currentTime)}</span>
              </div>
              <input
                type="range"
                min={0}
                max={duration || 0}
                value={currentTime}
                onChange={handleSeek}
                className="w-full h-2 rounded-full appearance-none"
                style={{
                  background: `linear-gradient(to right, #8e8d92 ${progressPercent}%, #252527 ${progressPercent}%)`,
                  outline: "none",
                }}
              />
              <style jsx>{`
                input[type="range"] {
                  appearance: none;
                  -webkit-appearance: none;
                  width: 100%;
                  height: 6px;
                  border-radius: 9999px;
                  outline: none;
                }
                input[type="range"]::-webkit-slider-thumb {
                  appearance: none;
                  width: 0;
                  height: 0;
                  background: transparent;
                  border: none;
                }
                input[type="range"]::-moz-range-thumb {
                  width: 0;
                  height: 0;
                  background: transparent;
                  border: none;
                }
                input[type="range"]:focus {
                  outline: none;
                }
              `}</style>
            </div>

            <div className="flex justify-center gap-8 items-center mt-3 text-white text-2xl mb-2">
              <button className="mb-4 cursor-pointer">
                <Image
                  src="/backward.fill.png"
                  alt="Previous"
                  width={28}
                  height={28}
                />
              </button>
              <button onClick={togglePlay} className="mb-4 cursor-pointer">
                <Image
                  src={isPlaying ? "/pause.fill.png" : "/play.fill.png"}
                  alt={isPlaying ? "Pause" : "Play"}
                  width={32}
                  height={32}
                />
              </button>
              <button className="mb-4 cursor-pointer">
                <Image
                  src="/forward.fill.png"
                  alt="Next"
                  width={28}
                  height={28}
                />
              </button>
            </div>
          </div>
        )}
      </div>

      <audio
        src={audioSrc}
        ref={audioRef}
        onTimeUpdate={handleTimeUpdate}
        onEnded={() => setIsPlaying(false)}
      />
    </div>
  );
}
