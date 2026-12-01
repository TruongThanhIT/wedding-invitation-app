"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Image from "next/image";
import { motion, AnimatePresence, type PanInfo } from "motion/react";
import { useInView } from "react-intersection-observer";
import { useTranslation } from "react-i18next";

const PREWEDDING_IMAGES = Array.from(
  { length: 18 },
  (_, i) => `/assets/images/gallery/prewedding-${i + 1}.webp`,
);

const SWIPE_OFFSET_THRESHOLD = 60;
const SWIPE_VELOCITY_THRESHOLD = 500;
const LOADING_SHOW_DELAY = 160;
const MIN_LOADING_DURATION = 160;

const preloadImage = (src: string, onDone?: () => void) => {
  if (typeof window === "undefined") return;
  const img = new window.Image();
  img.decoding = "async";
  if (onDone) {
    img.onload = onDone;
    img.onerror = onDone;
  }
  img.src = src;
  if (img.complete && onDone) {
    onDone();
  }
};

export const GalleryPreview = () => {
  const { t } = useTranslation("home");
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [isFullOpen, setIsFullOpen] = useState(false);
  const [showSpinner, setShowSpinner] = useState(false);

  const loadedUrlsRef = useRef<Set<string>>(new Set());
  const didDragRef = useRef(false);
  const showTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const spinnerShownAtRef = useRef<number | null>(null);

  const [ref, inView] = useInView({
    triggerOnce: true,
    threshold: 0.15,
  });

  const previewImages = PREWEDDING_IMAGES.slice(0, 6);

  const clearLoadingTimers = useCallback(() => {
    if (showTimerRef.current) {
      clearTimeout(showTimerRef.current);
      showTimerRef.current = null;
    }
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  }, []);

  const markAsLoaded = useCallback((src: string) => {
    loadedUrlsRef.current.add(src);
  }, []);

  const prepareForImage = useCallback(
    (src: string) => {
      clearLoadingTimers();
      spinnerShownAtRef.current = null;

      // Ảnh đã từng load rồi -> không cần hiện loading nữa
      if (loadedUrlsRef.current.has(src)) {
        setShowSpinner(false);
        return;
      }

      showTimerRef.current = setTimeout(() => {
        spinnerShownAtRef.current = Date.now();
        setShowSpinner(true);
      }, LOADING_SHOW_DELAY);
    },
    [clearLoadingTimers],
  );

  const handleImageSettled = useCallback(
    (src: string) => {
      markAsLoaded(src);
      clearLoadingTimers();

      if (spinnerShownAtRef.current === null) {
        setShowSpinner(false);
        return;
      }

      const elapsed = Date.now() - spinnerShownAtRef.current;
      const remaining = Math.max(0, MIN_LOADING_DURATION - elapsed);

      hideTimerRef.current = setTimeout(() => {
        spinnerShownAtRef.current = null;
        setShowSpinner(false);
      }, remaining);
    },
    [clearLoadingTimers, markAsLoaded],
  );

  const openLightbox = useCallback(
    (index: number) => {
      const targetSrc = PREWEDDING_IMAGES[index];
      prepareForImage(targetSrc);
      setSelectedIndex(index);
    },
    [prepareForImage],
  );

  const closeLightbox = useCallback(() => {
    clearLoadingTimers();
    spinnerShownAtRef.current = null;
    setShowSpinner(false);
    setSelectedIndex(null);
  }, [clearLoadingTimers]);

  const handleNext = useCallback(() => {
    setSelectedIndex((prev) => {
      if (prev === null) return null;
      const nextIndex = (prev + 1) % PREWEDDING_IMAGES.length;
      if (nextIndex !== prev) {
        prepareForImage(PREWEDDING_IMAGES[nextIndex]);
      }
      return nextIndex;
    });
  }, [prepareForImage]);

  const handlePrev = useCallback(() => {
    setSelectedIndex((prev) => {
      if (prev === null) return null;
      const prevIndex =
        (prev - 1 + PREWEDDING_IMAGES.length) % PREWEDDING_IMAGES.length;
      if (prevIndex !== prev) {
        prepareForImage(PREWEDDING_IMAGES[prevIndex]);
      }
      return prevIndex;
    });
  }, [prepareForImage]);

  useEffect(() => {
    return () => clearLoadingTimers();
  }, [clearLoadingTimers]);

  // Preload trước ảnh 1 và ảnh 2 khi vào khu vực gallery
  useEffect(() => {
    if (!inView) return;

    [PREWEDDING_IMAGES[0], PREWEDDING_IMAGES[1]].filter(Boolean).forEach((src) => {
      preloadImage(src, () => markAsLoaded(src));
    });
  }, [inView, markAsLoaded]);

  // Preload trước ảnh tiếp theo (và ảnh liền trước) khi đang mở lightbox
  useEffect(() => {
    if (selectedIndex === null) return;

    const nextIdx = (selectedIndex + 1) % PREWEDDING_IMAGES.length;
    const prevIdx =
      (selectedIndex - 1 + PREWEDDING_IMAGES.length) % PREWEDDING_IMAGES.length;

    [nextIdx, prevIdx].forEach((idx) => {
      const src = PREWEDDING_IMAGES[idx];
      preloadImage(src, () => markAsLoaded(src));
    });
  }, [selectedIndex, markAsLoaded]);

  useEffect(() => {
    if (selectedIndex === null) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        handleNext();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        handlePrev();
      } else if (e.key === "Escape") {
        e.preventDefault();
        closeLightbox();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedIndex, handleNext, handlePrev, closeLightbox]);

  const handleDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo,
  ) => {
    const { offset, velocity } = info;

    if (
      offset.x < -SWIPE_OFFSET_THRESHOLD ||
      velocity.x < -SWIPE_VELOCITY_THRESHOLD
    ) {
      didDragRef.current = true;
      handleNext();
    } else if (
      offset.x > SWIPE_OFFSET_THRESHOLD ||
      velocity.x > SWIPE_VELOCITY_THRESHOLD
    ) {
      didDragRef.current = true;
      handlePrev();
    }

    setTimeout(() => {
      didDragRef.current = false;
    }, 50);
  };

  const currentSrc =
    selectedIndex !== null ? PREWEDDING_IMAGES[selectedIndex] : null;
  const isCurrentCached = currentSrc ? loadedUrlsRef.current.has(currentSrc) : false;

  return (
    <div
      id="gallery-section"
      ref={ref}
      className="py-12 sm:py-16 px-3 sm:px-6 bg-gradient-to-br from-gray-50 to-rose-50 scroll-mt-24"
    >
      <div className="max-w-5xl mx-auto">
        {/* Tiêu đề */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: inView ? 1 : 0, y: inView ? 0 : 20 }}
          transition={{ duration: 0.7 }}
          className="text-center mb-8 sm:mb-10"
        >
          <h2 className="text-2xl sm:text-4xl font-serif text-gray-900 mb-2 font-bold">
            {t("gallery.journeyTitle")}
          </h2>
          <div className="w-16 h-px bg-rose-400 mx-auto mb-2.5"></div>
          <p className="text-xs sm:text-sm md:text-base text-gray-600 max-w-xl mx-auto">
            {t("gallery.journeySubtitle")}
          </p>
        </motion.div>

        {/* Lưới 6 ảnh nổi bật */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-5">
          {previewImages.map((src, index) => (
            <motion.div
              key={src}
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: inView ? 1 : 0, scale: inView ? 1 : 0.94 }}
              transition={{ duration: 0.5, delay: index * 0.08 }}
              onClick={() => openLightbox(index)}
              className="group relative aspect-[3/4] sm:aspect-square bg-rose-100/60 rounded-2xl shadow-md overflow-hidden border border-rose-100/80 hover:shadow-lg transition-all duration-300 cursor-pointer"
            >
              <Image
                src={src}
                alt={`Pre-wedding ${index + 1}`}
                fill
                sizes="(max-width: 768px) 50vw, 33vw"
                onLoad={() => markAsLoaded(src)}
                className="object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-black/15 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end justify-end p-3">
                <span className="w-8 h-8 rounded-full bg-white/30 backdrop-blur-md flex items-center justify-center text-white text-xs">
                  🔍
                </span>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Nút Xem Toàn Bộ Album */}
        {PREWEDDING_IMAGES.length > 6 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: inView ? 1 : 0, y: inView ? 0 : 20 }}
            transition={{ duration: 0.7, delay: 0.25 }}
            className="text-center mt-8 sm:mt-10"
          >
            <button
              type="button"
              onClick={() => setIsFullOpen(true)}
              className="bg-white text-gray-700 px-6 py-2.5 rounded-full font-medium shadow-md hover:shadow-lg transition-all duration-300 border border-gray-200 hover:border-rose-300 group text-xs sm:text-sm inline-flex items-center space-x-2 cursor-pointer"
            >
              <span>
                {t("gallery.viewFull")} ({PREWEDDING_IMAGES.length})
              </span>
              <span className="group-hover:translate-x-1 transition-transform duration-300">
                📸
              </span>
            </button>
          </motion.div>
        )}
      </div>

      {/* LIGHTBOX PHÓNG TO */}
      <AnimatePresence>
        {selectedIndex !== null && currentSrc && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-md flex items-center justify-center p-4 select-none"
            onClick={() => {
              if (!didDragRef.current) closeLightbox();
            }}
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                closeLightbox();
              }}
              aria-label="Close lightbox"
              className="absolute top-5 right-5 text-white/80 hover:text-white text-2xl z-20 w-10 h-10 flex items-center justify-center rounded-full bg-white/10 cursor-pointer"
            >
              ✕
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handlePrev();
              }}
              aria-label="Previous image"
              className="hidden sm:flex absolute left-8 text-white/80 hover:text-white text-xl z-20 w-12 h-12 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 transition-all cursor-pointer"
            >
              ❮
            </button>

            <div
              className="relative w-full max-w-4xl h-[82vh] flex flex-col items-center justify-center touch-pan-y"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="relative w-full flex-1 min-h-0 flex items-center justify-center">
                {showSpinner && !isCurrentCached && (
                  <div className="absolute inset-0 z-10 flex flex-col items-center justify-center rounded-xl bg-white/5 backdrop-blur-xs">
                    <div className="w-9 h-9 border-2 border-white/25 border-t-rose-300 rounded-full animate-spin" />
                    <span className="mt-2.5 text-xs text-white/75 tracking-wide">
                      Loading...
                    </span>
                  </div>
                )}

                <motion.img
                  key={currentSrc}
                  src={currentSrc}
                  alt={`Pre-wedding ${selectedIndex + 1}`}
                  drag="x"
                  dragConstraints={{ left: 0, right: 0 }}
                  dragElastic={0.25}
                  onDragStart={() => {
                    didDragRef.current = true;
                  }}
                  onDragEnd={handleDragEnd}
                  onLoad={() => handleImageSettled(currentSrc)}
                  onError={() => handleImageSettled(currentSrc)}
                  initial={{ opacity: isCurrentCached ? 0.92 : 0.65 }}
                  animate={{
                    opacity: showSpinner && !isCurrentCached ? 0.45 : 1,
                  }}
                  transition={{ duration: 0.14, ease: "easeOut" }}
                  draggable={false}
                  className="max-w-full max-h-full w-auto h-auto object-contain rounded-xl shadow-2xl cursor-grab active:cursor-grabbing"
                />
              </div>

              <div className="pt-3 shrink-0 text-center">
                <p className="text-xs sm:text-sm text-white/70">
                  {selectedIndex + 1} / {PREWEDDING_IMAGES.length}
                </p>
                <p className="mt-1 text-[11px] text-white/45 sm:hidden">
                  ← Vuốt trái hoặc phải để chuyển ảnh →
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleNext();
              }}
              aria-label="Next image"
              className="hidden sm:flex absolute right-8 text-white/80 hover:text-white text-xl z-20 w-12 h-12 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 transition-all cursor-pointer"
            >
              ❯
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* FULL ALBUM MODAL */}
      <AnimatePresence>
        {isFullOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            className="fixed inset-0 z-50 bg-white overflow-y-auto"
          >
            <div className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-gray-100 shadow-sm px-4 sm:px-6 py-3.5">
              <div className="max-w-5xl mx-auto flex justify-between items-center">
                <div>
                  <h3 className="text-lg sm:text-2xl font-serif font-bold text-gray-800">
                    {t("gallery.fullAlbumTitle")}
                  </h3>
                  <p className="text-xs sm:text-sm text-gray-500">
                    {t("gallery.fullAlbumSubtitle")}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsFullOpen(false)}
                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gray-100 text-gray-600 hover:bg-rose-100 hover:text-rose-600 flex items-center justify-center font-bold transition-all shadow-sm cursor-pointer"
                  title="Đóng"
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="max-w-5xl mx-auto p-3 sm:p-6">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
                {PREWEDDING_IMAGES.map((src, index) => (
                  <div
                    key={src}
                    onClick={() => openLightbox(index)}
                    className="group relative aspect-[3/4] sm:aspect-square bg-gray-100 rounded-xl overflow-hidden cursor-pointer shadow-sm hover:shadow-md"
                  >
                    <Image
                      src={src}
                      alt={`Pre-wedding ${index + 1}`}
                      fill
                      sizes="(max-width: 768px) 50vw, 25vw"
                      onLoad={() => markAsLoaded(src)}
                      className="object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};