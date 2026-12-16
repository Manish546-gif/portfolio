import React from "react";
import { motion } from "framer-motion";
import { useRef, useState } from "react";
import bg23 from "../assets/homelanding.jpg";

const EXPO = [0.22, 1, 0.36, 1];

// Animated letters component for hero text
const AnimatedLetters = ({
  text,
  delay = 0,
  staggerDelay = 0.045,
  rotateFrom = 90,
}) => {
  const letters = text.split("");
  return (
    <span style={{ display: "inline-block" }}>
      {letters.map((char, i) => (
        <motion.span
          key={i}
          style={{
            display: "inline-block",
            whiteSpace: char === " " ? "pre" : "normal",
            transformOrigin: "bottom center",
          }}
          initial={{ opacity: 0, rotateX: rotateFrom, y: 20 }}
          whileInView={{ opacity: 1, rotateX: 0, y: 0 }}
          transition={{
            duration: 0.55,
            delay: delay + i * staggerDelay,
            ease: EXPO,
          }}
          viewport={{ once: true }}
        >
          {char}
        </motion.span>
      ))}
    </span>
  );
};

// Shuffle letters component - letters bounce left and right
const ShuffleLetters = ({ text, delay = 0, staggerDelay = 0.045 }) => {
  const letters = text.split("");
  return (
    <span style={{ display: "inline-block" }}>
      {letters.map((char, i) => (
        <motion.span
          key={i}
          style={{
            display: "inline-block",
            whiteSpace: char === " " ? "pre" : "normal",
          }}
          initial={{ opacity: 0, rotateX: 90, y: 20 }}
          whileInView={{ opacity: 1, rotateX: 0, y: 0 }}
          animate={{
            x: [0, -15, 0],
          }}
          transition={{
            rotateX: {
              duration: 0.55,
              delay: delay + i * staggerDelay,
              ease: EXPO,
            },
            opacity: {
              duration: 0.55,
              delay: delay + i * staggerDelay,
              ease: EXPO,
            },
            y: {
              duration: 0.55,
              delay: delay + i * staggerDelay,
              ease: EXPO,
            },
            x: {
              delay: delay + i * staggerDelay + 1.5 + Math.random() * 0.3,
              duration: 0.8,
              repeat: Infinity,
              repeatDelay: 2 + Math.random() * 1,
              ease: "easeInOut",
            },
          }}
          viewport={{ once: false }}
        >
          {char}
        </motion.span>
      ))}
    </span>
  );
};

function PondRippleImage({ src, onLoad, className = "" }) {
  const [ripples, setRipples] = useState([]);
  const [bounds, setBounds] = useState({ width: 1, height: 1 });
  const lastRippleAt = useRef(0);
  const nextRippleId = useRef(0);

  const addRipple = (event) => {
    if (event.pointerType === "touch") return;

    const now = performance.now();
    if (now - lastRippleAt.current < 180) return;
    lastRippleAt.current = now;

    const rect = event.currentTarget.getBoundingClientRect();
    const width = Math.max(rect.width, 1);
    const height = Math.max(rect.height, 1);
    setBounds({ width, height });
    setRipples((current) => [
      ...current.slice(-4),
      {
        id: nextRippleId.current++,
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
      },
    ]);
  };

  const removeRipple = (id) => {
    setRipples((current) => current.filter((ripple) => ripple.id !== id));
  };

  return (
    <div
      className={`relative overflow-hidden ${className}`}
      onPointerMove={addRipple}
    >
      <img
        src={src}
        alt=""
        aria-hidden="true"
        onLoad={onLoad}
        className="absolute inset-0 h-full w-full object-cover"
      />
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
        viewBox={`0 0 ${bounds.width} ${bounds.height}`}
        preserveAspectRatio="none"
      >
        {ripples.map((ripple) => (
          <g key={ripple.id}>
            <motion.circle
              cx={ripple.x}
              cy={ripple.y}
              fill="none"
              stroke="rgba(255,255,255,0.7)"
              strokeWidth="1.2"
              initial={{ r: 3, opacity: 0.45 }}
              animate={{ r: 48, opacity: 0 }}
              transition={{ duration: 1.25, ease: "easeOut" }}
            />
            <motion.circle
              cx={ripple.x}
              cy={ripple.y}
              fill="none"
              stroke="rgba(255,220,230,0.55)"
              strokeWidth="1"
              initial={{ r: 2, opacity: 0.35 }}
              animate={{ r: 68, opacity: 0 }}
              transition={{ duration: 1.3, delay: 0.14, ease: "easeOut" }}
              onAnimationComplete={() => removeRipple(ripple.id)}
            />
          </g>
        ))}
      </svg>
    </div>
  );
}

const Home = ({ onImageLoaded }) => {
  return (
    <div id="home" className="w-full bg-white">
      {/* DESKTOP VERSION */}
      <div
        className="hidden md:block"
        style={{
          width: "100%",
          minHeight: "min(100vh, 600px)",
          height: "100vh",
          position: "relative",
          overflow: "hidden",
        }}
      >
        <PondRippleImage
          src={bg23}
          onLoad={onImageLoaded}
          className="absolute inset-0 h-full w-full object-cover"
        />

        {/* Hero Text Overlay */}
        <div className="absolute inset-0 flex flex-col justify-between z-10 p-12 lg:p-16 pointer-events-none">
          {/* Main Content - Centered */}
          <div className="flex-1 flex items-center">
            <div className="w-full">
              {/* Main heading */}
              <motion.div
                className="w-full"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.1, ease: EXPO }}
                viewport={{ once: true }}
              >
                <h1
                  style={{ fontFamily: "Compacta", letterSpacing: "0.001em" }}
                  className="text-white text-7xl lg:text-[10vw] xl:text-[12vw] font-[#1A0A14] leading-none mb-2"
                >
                  <span>
                    <AnimatedLetters
                      text="I SOLVE COMPLEX "
                      delay={0}
                      staggerDelay={0.04}
                      rotateFrom={90}
                    />
                  </span>
                  <br />

                  <span className="text-[#1A0A14] ml-0 md:ml-140">
                    <AnimatedLetters
                      text="PROBLEMS"
                      delay={0.4}
                      staggerDelay={0.04}
                      rotateFrom={90}
                    />
                  </span>
                  <br />
                  <span className="flex justify-end items-center underline">
                    <AnimatedLetters
                      text="WITH CODE"
                      delay={0.7}
                      staggerDelay={0.04}
                      rotateFrom={90}
                    />
                  </span>
                </h1>
              </motion.div>
            </div>
          </div>

          {/* Bottom - About Section */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 1, ease: EXPO }}
            viewport={{ once: true }}
            className="flex flex-col md:flex-row items-end justify-between gap-0"
          >
            <div>
              <h3
                style={{ fontFamily: "PPEditorialNew", letterSpacing: "0.1em" }}
                className="text-white text-sm uppercase tracking-widest mb-4"
              >
                About
              </h3>
              <p
                style={{
                  fontFamily: "PPEditorialNew",
                  letterSpacing: "0.02em",
                }}
                className="text-white/70 text-sm max-w-md leading-relaxed"
              >
                I'm a software developer and ML engineer who builds scalable
                systems and intelligent applications. From LangChain agents and
                RAG pipelines to full-stack products — I craft solutions that
                are thoughtful, efficient, and engineered to last.
              </p>
              <motion.a
                whileHover={{ x: 5 }}
                href="#"
                style={{
                  fontFamily: "PPEditorialNew",
                  letterSpacing: "0.08em",
                }}
                className="text-green-400 text-sm tracking-widest inline-block mt-6 hover:text-green-300 transition-colors pointer-events-auto"
              >
                Learn more ↗
              </motion.a>
            </div>
          </motion.div>
        </div>
      </div>

      {/* MOBILE VERSION */}
      <div className="md:hidden w-full">
        {/* Mobile Hero Background */}
        <div
          style={{
            width: "100%",
            height: "50vh",
            position: "relative",
            overflow: "hidden",
          }}
          className="flex items-center justify-center bg-gradient-to-b from-gray-900 to-gray-800"
        >
          <PondRippleImage
            src={bg23}
            onLoad={onImageLoaded}
            className="absolute inset-0 h-full w-full object-cover"
          />

          {/* Mobile Hero Text - Centered & Simpler */}
          <div className="absolute inset-0 flex items-center justify-center z-10 px-6 pointer-events-none">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.1, ease: EXPO }}
              viewport={{ once: true }}
              className="text-center"
            >
              <h1
                style={{ fontFamily: "Compacta", letterSpacing: "0.001em" }}
                className="text-white text-3xl sm:text-4xl font-bold leading-tight"
              >
                <AnimatedLetters
                  text="SOLVE PROBLEMS WITH CODE"
                  delay={0}
                  staggerDelay={0.04}
                  rotateFrom={90}
                />
              </h1>
            </motion.div>
          </div>

          {/* Scroll Indicator */}
          <motion.div
            animate={{ y: [0, 8, 0] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="absolute bottom-4 left-1/2 transform -translate-x-1/2 z-10"
          >
            <svg
              className="w-5 h-5 text-white"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 14l-7 7m0 0l-7-7m7 7V3"
              />
            </svg>
          </motion.div>
        </div>

        {/* Mobile About Section */}
        <div className="bg-white px-6 py-12 flex flex-col justify-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2, ease: EXPO }}
            viewport={{ once: true }}
          >
            <h2
              style={{ fontFamily: "Compacta", letterSpacing: "0.001em" }}
              className="text-black text-2xl font-bold mb-4 leading-tight"
            >
              Hey, I'm <span className="text-black">Manish</span>
            </h2>

            <h3
              style={{ fontFamily: "PPEditorialNew", letterSpacing: "0.1em" }}
              className="text-gray-700 text-xs uppercase tracking-widest mb-6 font-semibold"
            >
              Developer · ML Engineer · AI Builder
            </h3>

            <p
              style={{ fontFamily: "PPEditorialNew", letterSpacing: "0.02em" }}
              className="text-gray-600 text-sm leading-relaxed mb-6"
            >
              I craft intelligent systems — from building RAG pipelines and
              LangChain agents to creating scalable full-stack applications.
            </p>

            <p
              style={{ fontFamily: "PPEditorialNew", letterSpacing: "0.02em" }}
              className="text-gray-500 text-xs leading-relaxed mb-8"
            >
              I focus on clean code, thoughtful engineering, and building
              systems that scale — from machine learning to full-stack
              development.
            </p>

            <motion.a
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              as="button"
              onClick={() => {
                const el = document.getElementById("work");
                if (el)
                  window.__lenis?.scrollTo(el, { offset: 0, duration: 1.5 });
              }}
              style={{ fontFamily: "PPEditorialNew", letterSpacing: "0.08em" }}
              className="bg-black text-white text-xs font-semibold py-3 px-6 rounded-full inline-block hover:bg-gray-800 transition-colors pointer-events-auto uppercase"
            >
              Explore My Work ↗
            </motion.a>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default Home;
