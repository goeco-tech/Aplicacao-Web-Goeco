import React, { useState } from "react";
import QRCode from "qrcode";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import QrDescarte from "@/components/descarte/QrDescarte";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Download, KeyRound, Copy, Loader2, AlertTriangle, Check } from "lucide-react";

// O que a lixeira imprime no QR: abre o site já com o ecoponto escolhido.
const linkDaLixeira = (id) => `${window.location.origin}/descarte?ecoponto=${encodeURIComponent(id)}`;

export default function LixeirasAdmin() {
  const queryClient = useQueryClient();
  const [novaChave, setNovaChave] = useState(null); // { id, nome, key }
  const [gerando, setGerando] = useState(null);
  const [copiado, setCopiado] = useState(false);
  const [erro, setErro] = useState("");

  const { data: lixeiras = [], isLoading, error } = useQuery({
    queryKey: ["admin-lixeiras"],
    queryFn: () => base44.bin.ecopoints(),
  });

  const baixarQr = async (l) => {
    const url = await QRCode.toDataURL(linkDaLixeira(l.id), { width: 800, margin: 2, errorCorrectionLevel: "M" });
    const a = document.createElement("a");
    a.href = url;
    a.download = `qr-lixeira-${l.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.png`;
    a.click();
  };

  const gerarChave = async (l) => {
    if (l.has_key && !window.confirm("Gerar uma nova chave desativa a atual: a lixeira para de funcionar até receber a nova. Continuar?")) return;
    setGerando(l.id);
    setErro("");
    setCopiado(false);
    try {
      const { key } = await base44.bin.createKey(l.id);
      setNovaChave({ id: l.id, nome: l.name, key });
      queryClient.invalidateQueries({ queryKey: ["admin-lixeiras"] });
    } catch (e) {
      setErro(e.message);
    } finally {
      setGerando(null);
    }
  };

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(novaChave.key);
      setCopiado(true);
    } catch {
      setErro("Não foi possível copiar. Selecione a chave e copie manualmente.");
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-outfit">Lixeiras</CardTitle>
        <CardDescription>
          Cada lixeira tem um QR Code que leva o usuário direto ao registro daquele ecoponto, e uma chave que a lixeira usa para avisar o site quando reconhece um item.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading && <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />}
        {error && <p className="text-sm text-destructive">{error.message}</p>}
        {erro && <p className="text-sm text-destructive">{erro}</p>}

        {novaChave && (
          <div className="rounded-xl border border-yellow-300/40 bg-yellow-400/10 p-4 space-y-2">
            <p className="text-sm font-semibold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-yellow-500" /> Chave da lixeira "{novaChave.nome}"
            </p>
            <p className="text-xs text-muted-foreground">
              Copie agora e grave no dispositivo. Por segurança ela não será mostrada de novo.
            </p>
            <div className="flex gap-2">
              <code className="flex-1 min-w-0 break-all rounded-lg bg-black/30 px-3 py-2 text-xs select-all">{novaChave.key}</code>
              <Button variant="outline" size="sm" onClick={copiar} className="gap-1.5">
                {copiado ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />} {copiado ? "Copiada" : "Copiar"}
              </Button>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setNovaChave(null)}>Já guardei</Button>
          </div>
        )}

        {!isLoading && lixeiras.length === 0 && (
          <p className="text-sm text-muted-foreground">Nenhum ecoponto cadastrado.</p>
        )}

        <div className="space-y-4">
          {lixeiras.map((l) => (
            <div key={l.id} className="flex flex-col sm:flex-row gap-4 items-start border rounded-2xl p-4">
              <QrDescarte value={linkDaLixeira(l.id)} size={120} />
              <div className="flex-1 min-w-0 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold">{l.name}</p>
                  <Badge className={l.has_key ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}>
                    {l.has_key ? "Lixeira conectada" : "Sem chave"}
                  </Badge>
                </div>
                {l.address && <p className="text-xs text-muted-foreground">{l.address}</p>}
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button variant="outline" size="sm" className="gap-1.5 rounded-xl" onClick={() => baixarQr(l)}>
                    <Download className="w-4 h-4" /> Baixar QR
                  </Button>
                  <Button variant="outline" size="sm" className="gap-1.5 rounded-xl" disabled={gerando === l.id} onClick={() => gerarChave(l)}>
                    {gerando === l.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
                    {l.has_key ? "Trocar chave" : "Gerar chave"}
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
