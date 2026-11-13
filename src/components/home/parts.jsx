import React, { useEffect, useRef } from "react";
import { motion, useInView, useMotionValue, useSpring, useTransform } from "framer-motion";

// Peças compartilhadas pelas seções da Home (tema Aurora).

export const entrada = {
  initial: { opacity: 0, y: 36 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-80px" },
  transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] },
};

// Número que conta de 0 até `to` quando entra na tela.
export function Counter({ to, suffix = "", prefix = "" }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });
  const mv = useMotionValue(0);
  const spring = useSpring(mv, { duration: 2200, bounce: 0 });
  const display = useTransform(spring, (v) => prefix + Math.round(v) + suffix);

  useEffect(() => {
    if (inView) mv.set(to);
  }, [inView, mv, to]);

  return <motion.span ref={ref}>{display}</motion.span>;
}

// Guarda a posição do mouse em --sx/--sy; a classe .eco-spot usa as duas
// variáveis para desenhar o brilho que segue o ponteiro dentro do cartão.
export function aoMoverSpot(e) {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--sx", `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty("--sy", `${e.clientY - r.top}px`);
}

export function SectionHeader({ chip, title, subtitle, className = "" }) {
  return (
    <motion.div {...entrada} className={`text-center max-w-3xl mx-auto mb-14 md:mb-16 ${className}`}>
      {chip && (
        <span className="eco-chip mb-6">
          <span className="dot" />
          {chip}
        </span>
      )}
      <h2 className="font-outfit font-extrabold text-4xl md:text-6xl leading-[1.02] text-white">{title}</h2>
      {subtitle && <p className="mt-5 text-base md:text-lg text-white/60 leading-relaxed">{subtitle}</p>}
    </motion.div>
  );
}
