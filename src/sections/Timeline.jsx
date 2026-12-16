import { useRef, useEffect, useState } from "react";
import { motion, useInView } from "framer-motion";

const TIMELINE_DATA = [
  {
    year: "2024",
    title: "Started Coding",
    desc: "First line of code in C++. Fell in love with problem-solving and logic.",
    icon: ">_",
    color: "#22c55e",
  },
  {
    year: "",
    title: "First Software Projects",
    desc: "Explored programming fundamentals and began building software.",
    icon: "{}",
    color: "#3b82f6",
  },
  {
    year: "",
    title: "Web Development",
    desc: "React, Node.js, databases. Built full-stack apps from scratch.",
    icon: "<>",
    color: "#eab308",
  },
  {
    year: "",
    title: "Machine Learning",
    desc: "PyTorch, scikit-learn. Built models for prediction, classification, NLP.",
    icon: "ML",
    color: "#8b5cf6",
  },
  {
    year: "",
    title: "LangChain & RAG",
    desc: "Building AI agents, RAG pipelines, and LLM-powered applications.",
    icon: "AI",
    color: "#d4607a",
  },
  {
    year: "2025",
    title: "Full-Stack + ML",
    desc: "Deploying intelligent systems end-to-end and shipping full-stack products.",
    icon: "∞",
    color: "#f97316",
  },
];

export default function Timeline() {
  const sectionRef = useRef(null);
  const scrollRef = useRef(null);
  const isInView = useInView(sectionRef, { once: true, amount: 0.15 });
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  // Mouse wheel → horizontal scroll
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onWheel = (e) => {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault();
        el.scrollLeft += e.deltaY;
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  return (
    <section
      ref={sectionRef}
      className="w-full bg-[#0a0a0a] relative overflow-hidden py-16 md:py-24"
    >
      <div className="max-w-8xl mx-auto px-4 md:px-12">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="mb-10 md:mb-14"
        >
          <div
            className="flex items-center gap-2.5 mb-5 text-[10px] tracking-[0.2em] uppercase text-white/30"
            style={{ fontFamily: "PPEditorialNew" }}
          >
            <div className="w-5 h-px bg-white/20" />
            Journey
          </div>
          <h2
            className="text-[clamp(36px,6vw,72px)] leading-[0.9] font-bold text-white"
            style={{ fontFamily: "Compacta" }}
          >
            THE PATH SO FAR
          </h2>
          <p
            className="mt-3 text-sm text-white/30 max-w-md"
            style={{ fontFamily: "PPEditorialNew" }}
          >
            Scroll horizontally to explore my journey from first code to
            building intelligent systems.
          </p>
        </motion.div>

        {/* Scroll hint */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={isInView ? { opacity: 1 } : {}}
          transition={{ delay: 0.5, duration: 0.5 }}
          className="flex items-center gap-2 mb-6 text-[10px] tracking-[0.15em] uppercase text-white/20"
          style={{ fontFamily: "PPEditorialNew" }}
        >
          <span>Scroll</span>
          <svg width="24" height="8" viewBox="0 0 24 8" fill="none">
            <path
              d="M0 4h20m0 0l-4-4m4 4l-4 4"
              stroke="currentColor"
              strokeWidth="1"
            />
          </svg>
        </motion.div>
      </div>

      {/* Horizontal scroll container */}
      <div
        ref={scrollRef}
        className="overflow-x-auto overflow-y-hidden scrollbar-hide"
        style={{
          scrollbarWidth: "none",
          msOverflowStyle: "none",
          WebkitOverflowScrolling: "touch",
        }}
      >
        <div
          className="flex gap-6 md:gap-8 px-4 md:px-12 pb-4"
          style={{ width: "max-content" }}
        >
          {TIMELINE_DATA.map((item, i) => (
            <motion.div
              key={item.year}
              initial={{ opacity: 0, x: 40 }}
              animate={isInView ? { opacity: 1, x: 0 } : {}}
              transition={{ delay: 0.2 + i * 0.1, duration: 0.6 }}
              className="group relative flex-shrink-0"
              style={{ width: isMobile ? 260 : 320 }}
            >
              {/* Card */}
              <div className="relative h-full border border-white/10 bg-white/[0.03] p-6 md:p-8 transition-all duration-300 group-hover:border-white/20 group-hover:bg-white/[0.06]">
                {/* Top accent */}
                <div
                  className="absolute top-0 left-0 w-full h-[2px] opacity-0 group-hover:opacity-100 transition-opacity"
                  style={{ background: item.color }}
                />

                {/* Year */}
                <div
                  className="text-[clamp(48px,6vw,64px)] leading-none font-bold text-white/[0.06] mb-4"
                  style={{ fontFamily: "Compacta" }}
                >
                  {item.year}
                </div>

                {/* Icon */}
                <div
                  className="w-10 h-10 rounded-sm flex items-center justify-center mb-4 text-sm font-bold"
                  style={{
                    background: `${item.color}15`,
                    color: item.color,
                    fontFamily: "Compacta",
                  }}
                >
                  {item.icon}
                </div>

                {/* Title */}
                <h3
                  className="text-lg text-white mb-2"
                  style={{ fontFamily: "Compacta" }}
                >
                  {item.title}
                </h3>

                {/* Desc */}
                <p
                  className="text-[13px] leading-relaxed text-white/40"
                  style={{ fontFamily: "PPEditorialNew" }}
                >
                  {item.desc}
                </p>

                {/* Bottom line */}
                <div className="mt-6 flex items-center gap-2">
                  <div
                    className="w-2 h-2 rounded-full"
                    style={{ background: item.color }}
                  />
                  <div className="flex-1 h-px bg-white/10" />
                </div>
              </div>

              {/* Connector line between cards */}
              {i < TIMELINE_DATA.length - 1 && (
                <div className="hidden md:block absolute top-1/2 -right-4 md:-right-6 w-6 md:w-8 h-px bg-white/10" />
              )}
            </motion.div>
          ))}
        </div>
      </div>

      {/* Fade edges */}
      <div className="pointer-events-none absolute top-0 left-0 w-16 md:w-24 h-full bg-gradient-to-r from-[#0a0a0a] to-transparent z-10" />
      <div className="pointer-events-none absolute top-0 right-0 w-16 md:w-24 h-full bg-gradient-to-l from-[#0a0a0a] to-transparent z-10" />
    </section>
  );
}
