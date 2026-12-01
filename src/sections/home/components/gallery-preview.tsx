"use client";

import { useState } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "motion/react";
import { useInView } from "react-intersection-observer";
import { useTranslation } from "react-i18next";

const PREWEDDING_IMAGES = Array.from(
  { length: 18 }, 
  (_, i) => `/assets/images/gallery/prewedding-${i + 1}.webp`,
);

export const GalleryPreview = () => {
  const { t } = useTranslation("home");
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [isFullOpen, setIsFullOpen] = useState(false);

  const [ref, inView] = useInView({
    triggerOnce: true,
    threshold: 0.15,
  });

  const previewImages = PREWEDDING_IMAGES.slice(0, 6);

  const handleNext = () => {
    if (selectedIndex === null) return;
    setSelectedIndex((selectedIndex + 1) % PREWEDDING_IMAGES.length);
  };

  const handlePrev = () => {
    if (selectedIndex === null) return;
    setSelectedIndex(
      (selectedIndex - 1 + PREWEDDING_IMAGES.length) % PREWEDDING_IMAGES.length,
    );
  };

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
              onClick={() => setSelectedIndex(index)}
              className="group relative aspect-[3/4] sm:aspect-square bg-rose-100/60 rounded-2xl shadow-md overflow-hidden border border-rose-100/80 hover:shadow-lg transition-all duration-300 cursor-pointer"
            >
              <Image
                src={src}
                alt={`Pre-wedding ${index + 1}`}
                fill
                sizes="(max-width: 768px) 50vw, 33vw"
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
        {selectedIndex !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
            onClick={() => setSelectedIndex(null)}
          >
            <button
              type="button"
              onClick={() => setSelectedIndex(null)}
              className="absolute top-5 right-5 text-white/80 hover:text-white text-2xl z-10 w-10 h-10 flex items-center justify-center rounded-full bg-white/10 cursor-pointer"
            >
              ✕
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handlePrev();
              }}
              className="absolute left-3 sm:left-8 text-white/80 hover:text-white text-xl z-10 w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 transition-all cursor-pointer"
            >
              ❮
            </button>

            <div
              className="relative max-w-4xl max-h-[85vh] flex flex-col items-center justify-center"
              onClick={(e) => e.stopPropagation()}
            >
              <img
                src={PREWEDDING_IMAGES[selectedIndex]}
                alt={`Pre-wedding ${selectedIndex + 1}`}
                className="max-w-full max-h-[80vh] object-contain rounded-xl shadow-2xl"
              />
              <p className="mt-3 text-xs sm:text-sm text-white/70">
                {selectedIndex + 1} / {PREWEDDING_IMAGES.length}
              </p>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleNext();
              }}
              className="absolute right-3 sm:right-8 text-white/80 hover:text-white text-xl z-10 w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 transition-all cursor-pointer"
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
                    onClick={() => setSelectedIndex(index)}
                    className="group relative aspect-[3/4] sm:aspect-square bg-gray-100 rounded-xl overflow-hidden cursor-pointer shadow-sm hover:shadow-md"
                  >
                    <Image
                      src={src}
                      alt={`Pre-wedding ${index + 1}`}
                      fill
                      sizes="(max-width: 768px) 50vw, 25vw"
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