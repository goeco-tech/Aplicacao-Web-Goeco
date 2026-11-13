import React, { useEffect, useRef, useState } from "react";
import { Navigate } from "react-router-dom";
import { Html5Qrcode } from "html5-qrcode";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { ScanLine, Camera, CameraOff, Loader2, CheckCircle2, AlertTriangle, Search } from "lucide-react";

const ID_LEITOR = "leitor-qr-descarte";

export default function ConfirmarDescarte() {
  const { user } = useAuth();
  const [codigo, setCodigo] = useState("");
  const [camera, setCamera] = useState(false);
  const [erroCamera, setErroCamera] = useState("");
  const [buscando, setBuscando] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const [dados, setDados] = useState(null);       // resposta de lookup
  const [codigoAtual, setCodigoAtual] = useState("");
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState(null);   // descarte confirmado
  const leitor = useRef(null);
  const lendo = useRef(false);

  const buscar = async (texto) => {
    const valor = (texto ?? codigo).trim();
    if (!valor || buscando) return;
    setBuscando(true);
    setErro("");
    setSucesso(null);
    setDados(null);
    try {
      const r = await base44.discards.lookup(valor);
      setDados(r);
      setCodigoAtual(r.discard.code);
      setCodigo("");
    } catch (e) {
      setErro(e.message);
    } finally {
      setBuscando(false);
    }
  };

  const confirmar = async () => {
    if (!dados || confirmando) return;
    setConfirmando(true);
    setErro("");
    try {
      const r = await base44.discards.confirm(codigoAtual);
      setSucesso({ ...r.discard, nome: dados.user?.display_name || dados.user?.full_name });
      setDados(null);
    } catch (e) {
      setErro(e.message);
    } finally {
      setConfirmando(false);
    }
  };

  // A câmera só liga quando o admin pede, e é desligada ao sair da tela.
  useEffect(() => {
    if (!camera) return undefined;
    let ativo = true;
    const qr = new Html5Qrcode(ID_LEITOR);
    leitor.current = qr;
    setErroCamera("");
    qr.start(
      { facingMode: "environment" },
      { fps: 10, qrbox: { width: 240, height: 240 } },
      (texto) => {
        if (lendo.current) return; // o leitor repete a leitura várias vezes por segundo
        lendo.current = true;
        setCamera(false);
        buscar(texto).finally(() => { lendo.current = false; });
      },
      () => {}
    ).then(() => {
      // A tela foi fechada (ou a câmera desligada) antes da câmera terminar de abrir.
      if (!ativo) qr.stop().then(() => qr.clear()).catch(() => {});
    }).catch(() => {
      if (!ativo) return;
      setErroCamera("Não foi possível abrir a câmera. Libere o acesso no navegador ou digite o código.");
      setCamera(false);
    });
    return () => {
      ativo = false;
      const parar = () => qr.clear();
      qr.isScanning ? qr.stop().then(parar).catch(parar) : parar();
    };
  }, [camera]);

  if (user && user.role !== "admin") return <Navigate to="/" replace />;

  return (
    <div className="max-w-xl mx-auto px-4 py-10 space-y-6">
      <div className="text-center">
        <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-primary/10 flex items-center justify-center">
          <ScanLine className="w-7 h-7 text-primary" />
        </div>
        <h1 className="font-space font-bold text-2xl mb-1">Confirmar descartes</h1>
        <p className="text-sm text-muted-foreground">
          Confirmação manual, para quando a lixeira não reconhecer um item. Leia o QR Code do usuário, confira o item entregue e confirme para liberar os pontos.
        </p>
      </div>

      <Card>
        <CardContent className="p-5 space-y-4">
          <div id={ID_LEITOR} className={camera ? "rounded-xl overflow-hidden" : "hidden"} />
          <Button
            variant={camera ? "outline" : "default"}
            className="w-full rounded-xl gap-2"
            onClick={() => setCamera((c) => !c)}
          >
            {camera ? <CameraOff className="w-4 h-4" /> : <Camera className="w-4 h-4" />}
            {camera ? "Desligar câmera" : "Ler QR Code com a câmera"}
          </Button>
          {erroCamera && <p className="text-xs text-destructive">{erroCamera}</p>}

          <form
            onSubmit={(e) => { e.preventDefault(); buscar(); }}
            className="space-y-1.5"
          >
            <Label htmlFor="codigo">Ou digite o código</Label>
            <div className="flex gap-2">
              <Input
                id="codigo"
                value={codigo}
                onChange={(e) => setCodigo(e.target.value)}
                placeholder="GOECO-XXXXXXXXXX"
                autoComplete="off"
                className="font-mono uppercase"
              />
              <Button type="submit" variant="outline" disabled={!codigo.trim() || buscando} className="gap-2">
                {buscando ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />} Buscar
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {erro && (
        <p className="flex items-start gap-2 text-sm text-destructive">
          <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" /> {erro}
        </p>
      )}

      {dados && (
        <Card className="border-primary/30">
          <CardContent className="p-5 space-y-4">
            <div>
              <p className="text-xs text-muted-foreground">Usuário</p>
              <p className="font-semibold">{dados.user?.display_name || dados.user?.full_name || "—"}</p>
              <p className="text-xs text-muted-foreground">{dados.user?.email}</p>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-xs text-muted-foreground">Item</p>
                <p className="font-medium">{dados.discard.quantity}x {dados.discard.item}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Pontos</p>
                <p className="font-space font-bold text-primary">+{dados.discard.points}</p>
              </div>
              {dados.discard.eco_point_name && (
                <div className="col-span-2">
                  <p className="text-xs text-muted-foreground">Ecoponto informado</p>
                  <p className="font-medium">{dados.discard.eco_point_name}</p>
                </div>
              )}
            </div>

            {dados.can_confirm ? (
              <Button className="w-full rounded-xl gap-2" onClick={confirmar} disabled={confirmando}>
                {confirmando ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                Confirmar descarte
              </Button>
            ) : (
              <Badge className="bg-red-100 text-red-700 whitespace-normal">{dados.reason}</Badge>
            )}
          </CardContent>
        </Card>
      )}

      {sucesso && (
        <div className="flex items-start gap-3 rounded-xl border border-primary/30 bg-primary/10 p-4">
          <CheckCircle2 className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-semibold">Descarte confirmado!</p>
            <p className="text-muted-foreground">
              {sucesso.nome ? `${sucesso.nome} recebeu` : "O usuário recebeu"} +{sucesso.points} pontos por {sucesso.quantity}x {sucesso.item}.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
