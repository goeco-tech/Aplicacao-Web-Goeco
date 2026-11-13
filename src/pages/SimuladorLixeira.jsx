import React, { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import QrDescarte from "@/components/descarte/QrDescarte";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Recycle, Wifi, Loader2, LogOut, Smartphone, QrCode, AlertTriangle, ExternalLink } from "lucide-react";

// Renova o QR um pouco antes de vencer (ele vale 60 s e só conecta uma conta).
const RENOVAR_EM_MS = 45000;

/*
  Tela da lixeira (simulador). É o que o dispositivo mostra:
    1. um QR Code (link /conectar#token) que o celular do usuário escaneia;
    2. quando alguém conecta, "Conectado: <nome>" e o andamento da sessão.
  A câmera que identifica o eletrônico abre no site, no celular do usuário.
*/
export default function SimuladorLixeira() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [ecoponto, setEcoponto] = useState("");
  const [qr, setQr] = useState(null);
  const [erro, setErro] = useState("");
  const [tick, setTick] = useState(0);
  const [encerrando, setEncerrando] = useState(false);

  const { data: ecopontos = [] } = useQuery({
    queryKey: ["ecopoints-ativos"],
    queryFn: () => base44.entities.EcoPoint.filter({ active: true }, null, 100),
  });
  useEffect(() => {
    if (!ecoponto && ecopontos.length) setEcoponto(ecopontos[0].id);
  }, [ecopontos, ecoponto]);

  // Pergunta de 2 em 2 segundos se alguém conectou a este dispositivo.
  const { data: atual } = useQuery({
    queryKey: ["bin-atual", ecoponto],
    queryFn: () => base44.bin.currentSession(ecoponto),
    enabled: !!ecoponto && user?.role === "admin",
    refetchInterval: 2000,
  });
  const sessao = atual?.session || null;
  const conectado = !!sessao;

  // QR de pareamento: novo ao escolher a lixeira, a cada ~45 s e quando a conta desconecta.
  useEffect(() => {
    if (!ecoponto || conectado || user?.role !== "admin") return undefined;
    let ativo = true;
    let timer;
    setErro("");
    base44.bin.pairing(ecoponto)
      .then((r) => {
        if (!ativo) return;
        setQr(r.token);
        timer = setTimeout(() => setTick((n) => n + 1), RENOVAR_EM_MS);
      })
      .catch((e) => ativo && setErro(e.message || "Não foi possível gerar o QR Code."));
    return () => { ativo = false; clearTimeout(timer); };
  }, [ecoponto, conectado, tick, user]);

  const encerrar = async () => {
    setEncerrando(true);
    try {
      await base44.bin.sessionEnd({ session_id: sessao.id, eco_point_id: ecoponto });
    } catch {
      // já encerrada ou expirada: o resultado para a lixeira é o mesmo
    } finally {
      setEncerrando(false);
      queryClient.invalidateQueries({ queryKey: ["bin-atual", ecoponto] });
    }
  };

  if (user && user.role !== "admin") return <Navigate to="/" replace />;

  const link = qr ? `${window.location.origin}/conectar#${qr}` : null;

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
      <div>
        <h1 className="font-space font-bold text-2xl flex items-center gap-2">
          <Recycle className="w-6 h-6 text-primary" /> Tela da lixeira (simulador)
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Simula o que a lixeira mostra: um QR Code para o usuário escanear com o celular. Ao conectar, a conta fica ligada a este dispositivo e a câmera abre no site da GO-ECO, no celular do usuário.
        </p>
      </div>

      <div className="space-y-1.5 max-w-xs">
        <Label>Lixeira simulada</Label>
        <Select value={ecoponto} onValueChange={setEcoponto}>
          <SelectTrigger><SelectValue placeholder="Escolha o ecoponto" /></SelectTrigger>
          <SelectContent>
            {ecopontos.map((ep) => <SelectItem key={ep.id} value={ep.id}>{ep.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardContent className="p-8">
          {!conectado ? (
            <div className="flex flex-col items-center text-center gap-4">
              <p className="font-space font-semibold text-lg flex items-center gap-2"><QrCode className="w-5 h-5 text-primary" /> Escaneie para conectar</p>
              <div className="min-h-[248px] flex items-center justify-center">
                {link ? <QrDescarte value={link} size={224} /> : (
                  erro
                    ? <p className="flex items-start gap-2 text-sm text-destructive"><AlertTriangle className="w-4 h-4 mt-0.5" /> {erro}</p>
                    : <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
                )}
              </div>
              <p className="text-sm text-muted-foreground max-w-sm flex items-start gap-2 text-left">
                <Smartphone className="w-4 h-4 mt-0.5 flex-shrink-0" />
                No celular, abra a câmera (ou a página <strong className="mx-1">Conectar à lixeira</strong> do site) e aponte para este QR Code. Ele muda sozinho a cada minuto.
              </p>
              {link && (
                <div className="w-full max-w-sm rounded-xl border border-dashed p-4 text-left space-y-2">
                  <p className="text-xs text-muted-foreground">
                    <strong>Testando só com este computador?</strong> Abra o link do QR em outra aba: a conta conecta e a câmera do site abre com a webcam do computador. A sessão fica na mesma conta que está logada aqui.
                  </p>
                  <Button asChild variant="outline" size="sm" className="rounded-xl gap-2">
                    <a href={link} target="_blank" rel="noopener noreferrer"><ExternalLink className="w-4 h-4" /> Conectar em outra aba (teste)</a>
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center text-center gap-4">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                <Wifi className="w-8 h-8 text-primary animate-pulse" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Conta conectada</p>
                <p className="font-space font-bold text-2xl">{sessao.user.name}</p>
              </div>
              <div className="flex gap-6">
                <div>
                  <p className="font-space font-bold text-xl">{sessao.items}</p>
                  <p className="text-xs text-muted-foreground">{sessao.items === 1 ? "item" : "itens"}</p>
                </div>
                <div>
                  <p className="font-space font-bold text-xl text-primary">+{sessao.points}</p>
                  <p className="text-xs text-muted-foreground">pontos na sessão</p>
                </div>
              </div>
              <p className="text-sm text-muted-foreground flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" /> Aguardando o usuário identificar o item no celular...
              </p>
              <Button variant="outline" className="rounded-xl gap-2" disabled={encerrando} onClick={encerrar}>
                <LogOut className="w-4 h-4" /> Encerrar sessão
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
