import React, { useState, useEffect, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import QrDescarte from "@/components/descarte/QrDescarte";
import { QrCode, Smartphone, ScanLine, CheckCircle2, Trophy, RefreshCw, Wifi, Loader2 } from "lucide-react";
import { getLevelInfo } from "@/lib/levels";
import { motion } from "framer-motion";

// O QR é um token assinado que vale ~90 s e só serve uma vez. A página pede um novo
// antes de vencer, então quem tira print dele não consegue reaproveitar.
const MARGEM_S = 20;

export default function QRCodePage() {
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [qr, setQr] = useState(null); // { token, expires_in }
  const [erro, setErro] = useState("");
  const [tick, setTick] = useState(0); // muda para forçar um QR novo
  const [dispensada, setDispensada] = useState(null); // id da sessão encerrada cujo resumo o usuário fechou
  const [desconectando, setDesconectando] = useState(false);

  useEffect(() => {
    base44.auth.isAuthenticated().then(async (authed) => {
      if (authed) setUser(await base44.auth.me());
    });
  }, []);

  // Pergunta de 2 em 2 segundos se a lixeira já leu o QR (e, depois, o que ela reconheceu).
  const { data: sessaoData } = useQuery({
    queryKey: ["bin-session"],
    queryFn: () => base44.discards.binSession(),
    enabled: !!user,
    refetchInterval: 2000,
  });
  const sessao = sessaoData?.session || null;
  const conectado = !!sessao?.active;
  const resumo = sessao && !sessao.active && sessao.items.length > 0 && sessao.id !== dispensada ? sessao : null;

  // O QR é de uso único: depois que a lixeira lê, ele já era. Ao voltar para a tela do QR, pede outro.
  const eraConectado = useRef(false);
  useEffect(() => {
    if (eraConectado.current && !conectado) setTick((n) => n + 1);
    eraConectado.current = conectado;
  }, [conectado]);

  // Cada item reconhecido muda os pontos do usuário: atualiza perfil e barra de navegação.
  const totalPontos = sessao?.total_points ?? 0;
  useEffect(() => {
    if (!sessao || totalPontos === 0) return;
    base44.auth.me().then(setUser).catch(() => {});
    queryClient.invalidateQueries({ queryKey: ["me"] });
    window.dispatchEvent(new Event("goeco:user-updated"));
  }, [totalPontos, sessao?.id]);

  useEffect(() => {
    if (!user || conectado) return undefined;
    let ativo = true;
    let timer;
    setErro("");
    base44.discards.qrToken()
      .then((r) => {
        if (!ativo) return;
        setQr(r);
        timer = setTimeout(() => setTick((n) => n + 1), Math.max(10, r.expires_in - MARGEM_S) * 1000);
      })
      .catch((e) => ativo && setErro(e.message || "Não foi possível gerar o QR Code."));
    return () => { ativo = false; clearTimeout(timer); };
  }, [user, tick, conectado]);

  const desconectar = async () => {
    setDesconectando(true);
    try {
      await base44.discards.endBinSession();
      queryClient.invalidateQueries({ queryKey: ["bin-session"] });
    } finally {
      setDesconectando(false);
    }
  };

  if (!user) return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="text-center">
        <QrCode className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
        <p className="text-muted-foreground">Faça login para ver seu QR Code</p>
        <Button className="mt-4" onClick={() => base44.auth.redirectToLogin()}>Entrar</Button>
      </div>
    </div>
  );

  const levelInfo = getLevelInfo(user.points || 0);

  return (
    <div className="max-w-lg mx-auto px-4 py-12">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="text-center mb-8">
          <h1 className="font-space font-bold text-2xl mb-1">Seu QR Code</h1>
          <p className="text-sm text-muted-foreground">Mostre para a câmera da lixeira para conectar sua conta</p>
        </div>

        <Card className="overflow-hidden">
          <div className={`h-2 bg-gradient-to-r ${levelInfo.color}`} />
          <CardContent className="p-8 flex flex-col items-center">
            {conectado ? (
              <div className="w-full text-center space-y-4">
                <div className="w-16 h-16 mx-auto rounded-full bg-primary/10 flex items-center justify-center">
                  <Wifi className="w-8 h-8 text-primary animate-pulse" />
                </div>
                <div>
                  <p className="font-space font-bold text-xl">QR Code lido!</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Você está conectado{sessao.eco_point_name ? <> à lixeira <strong>{sessao.eco_point_name}</strong></> : " à lixeira"}.
                    Agora mostre o item para a câmera dela.
                  </p>
                </div>

                <div className="rounded-xl bg-muted/40 p-4 text-left">
                  <p className="text-xs text-muted-foreground mb-2">Itens reconhecidos nesta sessão</p>
                  {sessao.items.length === 0 ? (
                    <p className="text-sm flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin text-primary" /> Aguardando o reconhecimento do item...</p>
                  ) : (
                    <ul className="space-y-1.5">
                      {sessao.items.map((i) => (
                        <li key={i.id} className="flex items-center justify-between text-sm">
                          <span className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-primary" /> {i.quantity}x {i.item}</span>
                          <span className="font-space font-bold text-primary">+{i.points}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  {sessao.total_points > 0 && (
                    <p className="text-sm font-semibold mt-3 pt-3 border-t flex justify-between">
                      <span>Total ganho</span><span className="text-primary font-space">+{sessao.total_points} pts</span>
                    </p>
                  )}
                </div>

                <Button variant="outline" size="sm" className="rounded-xl" disabled={desconectando} onClick={desconectar}>
                  Desconectar da lixeira
                </Button>
              </div>
            ) : resumo ? (
              <div className="w-full text-center space-y-3">
                <CheckCircle2 className="w-12 h-12 text-primary mx-auto" />
                <p className="font-space font-bold text-xl">Sessão encerrada</p>
                <p className="text-sm text-muted-foreground">
                  {resumo.items.length} {resumo.items.length === 1 ? "item registrado" : "itens registrados"}:{" "}
                  <strong className="text-primary">+{resumo.total_points} pontos</strong> na sua conta.
                </p>
                <Button size="sm" className="rounded-xl" onClick={() => setDispensada(resumo.id)}>Novo QR Code</Button>
              </div>
            ) : (
              <>
                <div className="mb-6 min-h-[248px] flex items-center justify-center">
                  {qr ? <QrDescarte value={`${window.location.origin}/qr#${qr.token}`} /> : <p className="text-sm text-muted-foreground">{erro || "Gerando..."}</p>}
                </div>

                <div className="text-center mb-4">
                  <p className="font-space font-bold text-lg">{user.display_name || user.full_name}</p>
                  <Badge className={`mt-2 ${levelInfo.bgColor} ${levelInfo.textColor}`}>
                    {levelInfo.badge} {levelInfo.name} • {user.points || 0} pts
                  </Badge>
                </div>

                <p className="text-xs text-muted-foreground text-center mb-3">
                  Por segurança, este QR Code muda a cada minuto e só vale uma vez. Quando a lixeira ler, esta tela avisa.
                </p>
                <Button variant="outline" size="sm" className="rounded-xl gap-2" onClick={() => setTick((n) => n + 1)}>
                  <RefreshCw className="w-4 h-4" /> Atualizar agora
                </Button>
              </>
            )}
          </CardContent>
        </Card>

        <div className="mt-8 space-y-4">
          <h2 className="font-space font-semibold text-lg text-center">Como funciona</h2>
          <div className="space-y-3">
            {[
              { step: 1, icon: Smartphone, text: "Abra esta página no celular, com o brilho alto" },
              { step: 2, icon: QrCode, text: "Mostre o QR Code para a câmera da lixeira" },
              { step: 3, icon: Wifi, text: "A lixeira identifica sua conta e esta tela mostra que você está conectado" },
              { step: 4, icon: ScanLine, text: "Mostre o item: a lixeira reconhece e confirma" },
              { step: 5, icon: Trophy, text: "O descarte é cadastrado e os pontos entram na hora" },
            ].map((item) => (
              <div key={item.step} className="flex items-center gap-4 bg-card border rounded-xl p-4">
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm flex-shrink-0">
                  {item.step}
                </div>
                <p className="text-sm font-medium">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
