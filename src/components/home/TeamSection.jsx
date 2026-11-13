import React from "react";
import { motion } from "framer-motion";
import { GraduationCap } from "lucide-react";
import { entrada } from "./parts";

export default function TeamSection() {
  return (
    <section className="relative py-24 md:py-32">
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        <motion.div {...entrada} className="eco-panel p-9 md:p-16 text-center">
          <div className="absolute -top-28 left-1/2 -translate-x-1/2 w-[520px] h-[260px] bg-emerald-400/20 rounded-full blur-[100px]" />

          <motion.div
            animate={{ y: [0, -8, 0] }}
            transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
            className="relative w-20 h-20 rounded-[1.6rem] bg-gradient-to-br from-emerald-300 to-cyan-500 flex items-center justify-center mx-auto mb-8 shadow-[0_0_40px_rgba(52,211,153,0.55),inset_0_1px_0_rgba(255,255,255,0.5)]"
          >
            <GraduationCap className="w-10 h-10 text-[#03100c]" strokeWidth={2} />
          </motion.div>

          <span className="relative eco-chip mb-6"><span className="dot" />Quem somos</span>
          <h2 className="relative font-outfit font-extrabold text-4xl md:text-6xl leading-[1.02] text-white">
            Estudantes transformando <span className="text-gradient">o futuro</span>
          </h2>
          <p className="relative mt-7 text-white/60 leading-relaxed max-w-2xl mx-auto">
            O GO-ECO é uma iniciativa criada por estudantes do <strong className="text-white">IFSP Campus Pirituba</strong>,
            com a missão de transformar a forma como a sociedade lida com o descarte de eletrônicos.
            Acreditamos que a tecnologia e a educação podem ser as maiores aliadas do meio ambiente.
          </p>
          <p className="relative mt-4 text-white/60 leading-relaxed max-w-2xl mx-auto">
            Nossa visão é criar uma rede colaborativa onde cada descarte consciente
            gera impacto positivo — para o planeta e para quem participa.
          </p>
        </motion.div>
      </div>
    </section>
  );
}
