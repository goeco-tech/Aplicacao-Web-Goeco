import React, { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowRight, MapPin, Recycle, Leaf, Cpu, Trophy, Sparkles, Users, QrCode, BarChart3 } from "lucide-react";
import { Counter, aoMoverSpot } from "./parts";

const STATS = [
  { to: 10, suffix: "K+", label: "Usuários ativos",  icon: Users,   tom: "from-emerald-300 to-emerald-500" },
  { to: 50, suffix: "T",  label: "Lixo reciclado",   icon: Recycle, tom: "from-cyan-300 to-sky-500" },
  { to: 200, suffix: "+", label: "Ecopontos",        icon: MapPin,  tom: "from-lime-300 to-emerald-500" },
  { to: 25, suffix: "T",  label: "CO₂ evitado",      icon: Leaf,    tom: "from-teal-300 to-cyan-500" },
];

const FAIXA = [
  { icon: MapPin, texto: "Ecopontos inteligentes" },
  { icon: Trophy, texto: "Gamificação" },
  { icon: Sparkles, texto: "Assistente com IA" },
  { icon: Users, texto: "Comunidade" },
  { icon: QrCode, texto: "QR Code pessoal" },
  { icon: BarChart3, texto: "Painel de impacto" },
  { icon: Cpu, texto: "Sensores IoT" },
  { icon: Recycle, texto: "Economia circular" },
];

const TITULO = ["Vencer", "com"];

export default function HeroSection() {
  const ref = useRef(null);
  const videoRef = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const subir = useTransform(scrollYProgress, [0, 1], ["0%", "22%"]);
  const sumir = useTransform(scrollYProgress, [0, 0.75], [1, 0]);
  const escala = useTransform(scrollYProgress, [0, 1], [1, 1.25]);

  // O vídeo de fundo não toca sozinho: o quadro exibido acompanha a rolagem.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.pause();
    return scrollYProgress.on("change", (p) => {
      video.pause();
      if (video.readyState >= 1 && video.duration) video.currentTime = p * video.duration;
    });
  }, [scrollYProgress]);

  return (
    <section ref={ref} className="relative overflow-hidden -mt-[76px] pt-[76px] min-h-[100svh] flex flex-col">
      {/* vídeo guiado pela rolagem, bem apagado, só como textura */}
      <motion.video
        ref={videoRef}
        muted
        playsInline
        preload="metadata"
        style={{ scale: escala }}
        className="absolute inset-0 w-full h-full object-cover opacity-25 mix-blend-screen"
      >
        <source src="/goeco-bg.mp4" type="video/mp4" />
      </motion.video>
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_40%,transparent_10%,#03100c_78%)]" />
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#03100c] to-transparent" />

      {/* anéis orbitando atrás do título */}
      <motion.div style={{ y: subir }} className="absolute inset-0 pointer-events-none">
        <div className="eco-orbit spin w-[520px] h-[520px] md:w-[760px] md:h-[760px]"><span /></div>
        <div className="eco-orbit spin-rev w-[340px] h-[340px] md:w-[520px] md:h-[520px]">
          <span style={{ background: "#22d3ee", boxShadow: "0 0 18px 4px rgba(34,211,238,0.75)" }} />
        </div>
        <div className="eco-orbit w-[900px] h-[900px] md:w-[1080px] md:h-[1080px] opacity-50" />
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[420px] h-[420px] rounded-full bg-emerald-400/20 blur-[110px]" />
      </motion.div>

      {/* conteúdo */}
      <motion.div
        style={{ opacity: sumir }}
        className="relative z-10 flex-1 flex flex-col justify-center max-w-7xl w-full mx-auto px-4 sm:px-6 py-16 md:py-20 text-center"
      >
        <motion.div
          initial={{ opacity: 0, y: 16, scale: 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="mb-8"
        >
          <span className="eco-chip">
            <span className="dot" />
            Plataforma de sustentabilidade digital
          </span>
        </motion.div>

        <h1 className="font-outfit font-black tracking-[-0.045em] leading-[0.88] text-[15vw] sm:text-[13vw] lg:text-[10.5rem]">
          <span className="block overflow-hidden pb-[0.08em]">
            <motion.span
              initial={{ y: "105%" }}
              animate={{ y: 0 }}
              transition={{ duration: 1, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
              className="block"
            >
              <span className="text-white">GO</span>
              <span className="text-gradient">-ECO</span>
            </motion.span>
          </span>
        </h1>

        <p className="mt-6 font-outfit font-light text-2xl md:text-4xl text-white/85 flex flex-wrap justify-center gap-x-3">
          {TITULO.map((palavra, i) => (
            <motion.span
              key={palavra}
              initial={{ opacity: 0, y: 20, filter: "blur(8px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ duration: 0.6, delay: 0.55 + i * 0.1 }}
            >
              {palavra}
            </motion.span>
          ))}
          <motion.span
            initial={{ opacity: 0, y: 20, filter: "blur(8px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ duration: 0.6, delay: 0.78 }}
            className="font-semibold text-gradient"
          >
            sustentabilidade
          </motion.span>
        </p>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.9 }}
          className="mt-6 text-base md:text-lg text-white/55 max-w-2xl mx-auto leading-relaxed"
        >
          Promovemos uma nova cultura de descarte consciente, conectando tecnologia,
          educação ambiental e incentivo social para tornar a sustentabilidade parte do seu dia a dia.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 1.05 }}
          className="mt-10 flex flex-col sm:flex-row gap-4 justify-center"
        >
          <Link to="/comunidade" className="eco-btn text-base">
            Começar agora <ArrowRight className="w-5 h-5" />
          </Link>
          <Link to="/mapa" className="eco-btn-ghost text-base">
            <MapPin className="w-5 h-5 text-emerald-300" /> Ver ecopontos
          </Link>
        </motion.div>

        {/* números */}
        <div className="mt-16 md:mt-20 grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 max-w-5xl w-full mx-auto">
          {STATS.map((s, i) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 1.2 + i * 0.09, ease: [0.22, 1, 0.36, 1] }}
              whileHover={{ y: -6 }}
              onMouseMove={aoMoverSpot}
              className="eco-panel eco-spot p-5 md:p-6 text-left"
            >
              <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${s.tom} flex items-center justify-center mb-4 shadow-[0_8px_24px_-8px_rgba(52,211,153,0.7)]`}>
                <s.icon className="w-5 h-5 text-[#03100c]" strokeWidth={2.3} />
              </div>
              <p className="font-outfit font-black text-3xl md:text-4xl text-white tabular-nums">
                <Counter to={s.to} suffix={s.suffix} />
              </p>
              <p className="text-xs md:text-sm text-white/50 mt-1">{s.label}</p>
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* faixa rolando */}
      <div className="relative z-10 border-y border-white/[0.07] bg-white/[0.02] backdrop-blur-sm overflow-hidden py-4">
        <div className="eco-marquee">
          {[...FAIXA, ...FAIXA].map((f, i) => (
            <span key={i} className="flex items-center gap-2.5 px-7 text-sm font-medium text-white/55 whitespace-nowrap">
              <f.icon className="w-4 h-4 text-emerald-300" />
              {f.texto}
              <span className="ml-7 w-1 h-1 rounded-full bg-emerald-400/60" />
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
