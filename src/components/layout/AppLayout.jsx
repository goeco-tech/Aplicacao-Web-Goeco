import React from "react";
import { Outlet, useLocation } from "react-router-dom";
import { motion, useScroll, useSpring } from "framer-motion";
import Navbar from "./Navbar";

export default function AppLayout() {
  const { pathname } = useLocation();
  const { scrollYProgress } = useScroll();
  const progresso = useSpring(scrollYProgress, { stiffness: 140, damping: 26, mass: 0.3 });

  return (
    <div className="min-h-screen relative">
      {/* fundo branco com um brilho verde bem suave no topo */}
      <div
        aria-hidden="true"
        className="fixed inset-0 -z-10 pointer-events-none bg-[radial-gradient(90%_55%_at_50%_-8%,#d7f5e6_0%,transparent_62%),linear-gradient(180deg,#f7fbf8_0%,#eef5f0_100%)]"
      />

      {/* barra de progresso da rolagem */}
      <motion.div
        style={{ scaleX: progresso }}
        className="fixed top-0 left-0 right-0 h-[3px] origin-left z-[60] bg-gradient-to-r from-emerald-300 via-emerald-400 to-cyan-400 shadow-[0_0_14px_rgba(52,211,153,0.9)]"
      />

      <Navbar />

      {/* A troca de rota refaz a animação de entrada (key = caminho). Sem filter
          aqui: um filter no <main> viraria o bloco de referência de qualquer
          elemento position:fixed das páginas. */}
      <motion.main
        key={pathname}
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      >
        <Outlet />
      </motion.main>
    </div>
  );
}
