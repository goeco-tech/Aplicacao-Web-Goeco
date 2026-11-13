import React, { useEffect, useRef } from "react";

// Fundo animado do tema Aurora: orbes de luz em CSS, uma malha fina e um
// canvas com "vaga-lumes" que sobem devagar e se ligam por linhas quando
// passam perto um do outro ou do ponteiro. Tudo fica atrás do conteúdo
// (z-index negativo) e não recebe cliques.
export default function AuroraBackground() {
  const rootRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas) return;

    const semMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ctx = canvas.getContext("2d");
    const ponteiro = { x: -9999, y: -9999 };
    let largura = 0;
    let altura = 0;
    let pontos = [];
    let quadro = 0;

    const criarPontos = () => {
      // densidade proporcional à área, com teto para não pesar em telas grandes
      const total = Math.min(70, Math.round((largura * altura) / 26000));
      pontos = Array.from({ length: total }, () => ({
        x: Math.random() * largura,
        y: Math.random() * altura,
        vx: (Math.random() - 0.5) * 0.18,
        vy: -(Math.random() * 0.22 + 0.05),
        r: Math.random() * 1.6 + 0.5,
        fase: Math.random() * Math.PI * 2,
        ciano: Math.random() > 0.72,
      }));
    };

    const ajustar = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      largura = window.innerWidth;
      altura = window.innerHeight;
      canvas.width = largura * dpr;
      canvas.height = altura * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      criarPontos();
    };

    const desenhar = (t) => {
      ctx.clearRect(0, 0, largura, altura);

      for (const p of pontos) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -10) { p.y = altura + 10; p.x = Math.random() * largura; }
        if (p.x < -10) p.x = largura + 10;
        if (p.x > largura + 10) p.x = -10;

        const pisca = 0.45 + 0.55 * Math.sin(t * 0.0012 + p.fase);
        const cor = p.ciano ? "34, 211, 238" : "110, 231, 183";
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${cor}, ${0.25 + pisca * 0.55})`;
        ctx.shadowColor = `rgba(${cor}, 0.9)`;
        ctx.shadowBlur = 8;
        ctx.fill();
      }
      ctx.shadowBlur = 0;

      // linhas entre pontos próximos
      for (let i = 0; i < pontos.length; i++) {
        const a = pontos[i];
        for (let j = i + 1; j < pontos.length; j++) {
          const b = pontos[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < 130) {
            ctx.strokeStyle = `rgba(110, 231, 183, ${(1 - d / 130) * 0.13})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
        const dp = Math.hypot(a.x - ponteiro.x, a.y - ponteiro.y);
        if (dp < 190) {
          ctx.strokeStyle = `rgba(52, 211, 153, ${(1 - dp / 190) * 0.4})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(ponteiro.x, ponteiro.y);
          ctx.stroke();
        }
      }

      quadro = requestAnimationFrame(desenhar);
    };

    const aoMover = (e) => {
      ponteiro.x = e.clientX;
      ponteiro.y = e.clientY;
      root.style.setProperty("--mx", `${e.clientX}px`);
      root.style.setProperty("--my", `${e.clientY}px`);
    };

    // não gasta bateria com a aba em segundo plano
    const aoMudarVisibilidade = () => {
      cancelAnimationFrame(quadro);
      if (!document.hidden && !semMovimento) quadro = requestAnimationFrame(desenhar);
    };

    ajustar();
    if (semMovimento) desenhar(0), cancelAnimationFrame(quadro);
    else quadro = requestAnimationFrame(desenhar);

    window.addEventListener("resize", ajustar);
    window.addEventListener("pointermove", aoMover, { passive: true });
    document.addEventListener("visibilitychange", aoMudarVisibilidade);

    return () => {
      cancelAnimationFrame(quadro);
      window.removeEventListener("resize", ajustar);
      window.removeEventListener("pointermove", aoMover);
      document.removeEventListener("visibilitychange", aoMudarVisibilidade);
    };
  }, []);

  return (
    <div ref={rootRef} className="aurora-root" aria-hidden="true">
      <div className="aurora-orb a" />
      <div className="aurora-orb b" />
      <div className="aurora-orb c" />
      <div className="aurora-orb d" />
      <div className="aurora-grid" />
      <canvas ref={canvasRef} className="aurora-canvas" />
      <div className="aurora-cursor" />
      <div className="aurora-vignette" />
      <div className="aurora-noise" />
    </div>
  );
}
