import React, { useState } from "react";
import { Navigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import LixeirasAdmin from "@/components/admin/LixeirasAdmin";
import { Bot, ShieldCheck, KeyRound, CheckCircle2, XCircle, Loader2 } from "lucide-react";

const ORIGEM = {
  admin: "salva nesta tela",
  ambiente: "variável GEMINI_API_KEY da Vercel",
};

function AssistenteIA() {
  const queryClient = useQueryClient();
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState("");
  const [msg, setMsg] = useState(null); // { ok, texto }
  const [busy, setBusy] = useState(null); // 'save' | 'test' | 'remove'

  const { data: cfg, isLoading, error } = useQuery({
    queryKey: ["admin-llm"],
    queryFn: () => base44.admin.getLLM(),
  });

  const atualizar = (novo) => queryClient.setQueryData(["admin-llm"], novo);

  const executar = async (tipo, fn, sucesso) => {
    setBusy(tipo);
    setMsg(null);
    try {
      const r = await fn();
      if (r && r.configured !== undefined) atualizar(r);
      setMsg({ ok: true, texto: sucesso(r) });
      return r;
    } catch (e) {
      setMsg({ ok: false, texto: e.message });
    } finally {
      setBusy(null);
    }
  };

  const salvar = async () => {
    const dados = {};
    if (apiKey.trim()) dados.api_key = apiKey.trim();
    if (model.trim()) dados.model = model.trim();
    if (!Object.keys(dados).length) {
      setMsg({ ok: false, texto: "Preencha a chave ou o modelo para salvar." });
      return;
    }
    const r = await executar("save", () => base44.admin.saveLLM(dados), () => "Configuração salva.");
    if (r) {
      setApiKey(""); // a chave digitada some da tela depois de salva
      setModel("");
    }
  };

  const testar = () =>
    executar("test", async () => {
      const r = await base44.admin.testLLM();
      if (!r.ok) throw new Error(`O Gemini recusou: ${r.error}`);
      return r;
    }, () => "Funcionando: o Gemini respondeu ao teste.");

  const remover = () => {
    if (!window.confirm("Remover a chave salva nesta tela?")) return;
    executar("remove", () => base44.admin.removeLLMKey(), () => "Chave removida.");
  };

  if (isLoading) return <p className="text-sm text-muted-foreground">Carregando...</p>;
  if (error) return <p className="text-sm text-destructive">Erro: {error.message}</p>;

  return (
    <Card className="rounded-2xl">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-outfit">
          <Bot className="w-5 h-5 text-primary" /> Assistente de IA (Google Gemini)
        </CardTitle>
        <CardDescription>
          Chave usada pelo chat do app e pela página Assistente. Ela fica guardada no servidor e
          nunca é enviada de volta ao navegador.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          {cfg.configured ? (
            <>
              <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100">
                <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Configurada
              </Badge>
              <span className="text-muted-foreground">
                termina em <code>••••{cfg.last4}</code> · origem: {ORIGEM[cfg.source]}
              </span>
            </>
          ) : (
            <Badge variant="destructive">
              <XCircle className="w-3.5 h-3.5 mr-1" /> Sem chave — o assistente está desativado
            </Badge>
          )}
          <span className="text-muted-foreground">· modelo: <code>{cfg.model}</code></span>
        </div>

        <div className="space-y-2">
          <Label htmlFor="gemini-key" className="flex items-center gap-1.5">
            <KeyRound className="w-4 h-4" /> {cfg.configured ? "Substituir chave da API" : "Chave da API do Gemini"}
          </Label>
          <Input
            id="gemini-key"
            type="password"
            autoComplete="off"
            placeholder="Cole a chave aqui"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">
            Crie em aistudio.google.com/apikey. Depois de salvar, só os 4 últimos caracteres aparecem.
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="gemini-model">Modelo (opcional)</Label>
          <Input
            id="gemini-model"
            placeholder={cfg.model}
            value={model}
            onChange={(e) => setModel(e.target.value)}
          />
        </div>

        {msg && (
          <p className={`text-sm flex items-center gap-1.5 ${msg.ok ? "text-emerald-700" : "text-destructive"}`}>
            {msg.ok ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />} {msg.texto}
          </p>
        )}

        <div className="flex flex-wrap gap-2">
          <Button onClick={salvar} disabled={!!busy} className="rounded-xl btn-gradient">
            {busy === "save" && <Loader2 className="w-4 h-4 mr-2 animate-spin" />} Salvar
          </Button>
          <Button variant="outline" onClick={testar} disabled={!!busy || !cfg.configured} className="rounded-xl">
            {busy === "test" && <Loader2 className="w-4 h-4 mr-2 animate-spin" />} Testar conexão
          </Button>
          {cfg.source === "admin" && (
            <Button variant="ghost" onClick={remover} disabled={!!busy} className="rounded-xl text-destructive">
              Remover chave
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export default function Admin() {
  const { user } = useAuth();

  // O backend também confere o papel em toda chamada; isto só evita mostrar a tela.
  if (user && user.role !== "admin") return <Navigate to="/" replace />;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center gap-2 mb-6">
        <ShieldCheck className="w-6 h-6 text-primary" />
        <h1 className="text-2xl font-outfit font-bold">Administração</h1>
      </div>

      <Tabs defaultValue="ia">
        <TabsList className="mb-4">
          <TabsTrigger value="ia">Assistente de IA</TabsTrigger>
          <TabsTrigger value="lixeiras">Lixeiras</TabsTrigger>
        </TabsList>
        <TabsContent value="ia">
          <AssistenteIA />
        </TabsContent>
        <TabsContent value="lixeiras">
          <LixeirasAdmin />
        </TabsContent>
      </Tabs>
    </div>
  );
}
