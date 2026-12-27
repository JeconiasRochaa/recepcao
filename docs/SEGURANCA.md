# Segurança e LGPD — HRPI Recepção

## Medidas implementadas no código

**Controle de acesso**
- Regras do Realtime Database fechadas por padrão. Cada nó é liberado apenas ao perfil necessário, com o cargo lido no servidor (`usuarios/{uid}`). Conta autenticada sem perfil ativo não lê nem grava nada.
- Todo campo é validado (tipo, tamanho, formato) e **campos desconhecidos são recusados**, o que impede gravar dados arbitrários nos registros.
- Ninguém altera o próprio cargo; ninguém exclui a própria conta; o Supervisor não gerencia Administradores.
- A tela é só conforto: mesmo que alguém contorne a interface, o banco recusa. Os perfis NIR, Nutrição e Secretaria Hospitalar têm limites próprios, cobertos por testes (`npm run rules:test`).
- O primeiro administrador só pode ser criado enquanto o sistema não foi inicializado; depois a porta se fecha.

**Autenticação e sessão**
- Senhas existem apenas no Firebase Authentication (hash com sal, gerenciado pelo Google). O sistema nunca grava, registra ou consegue ler senhas.
- Usuário novo recebe **senha inicial aleatória e individual**, exibida uma única vez ao administrador; a troca é obrigatória no primeiro acesso. Não existe senha padrão.
- Política de senha pessoal: mínimo de 10 caracteres, maiúsculas, minúsculas e número, sem palavras comuns nem o nome de usuário.
- Sessão encerrada após 30 minutos sem uso (com aviso de 60 s) e, mesmo com uso contínuo, após 12 horas (`VITE_SESSION_HOURS`). A sessão vale só para a aba do navegador.
- Bloqueio de 15 minutos após 5 tentativas erradas, mantido mesmo se a página for recarregada. Mensagens de erro genéricas, que não revelam se o usuário existe.

**Aplicação**
- Cabeçalhos HTTP (`vercel.json`): CSP restritiva, HSTS de 2 anos com preload, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy`, COOP e CORP, sem indexação por buscadores.
- Redirecionamento de HTTP para HTTPS em endereços públicos.
- Sem `innerHTML`, `eval` ou HTML montado por texto; o React escapa a saída. A exportação CSV neutraliza fórmulas.
- Sem consultas montadas por texto: o Realtime Database não usa SQL e os caminhos são fixos no código.
- `npm run build` executa `scripts/check-env.mjs`: falha se faltar variável obrigatória ou se alguma `VITE_*` parecer segredo ou chave privada.
- Nenhum dado pessoal em `localStorage` ou IndexedDB; apenas preferências (tema, menu, usuário lembrado a pedido).
- `.gitignore` bloqueia `.env*`, `serviceAccount*.json`, chaves e backups.

**Auditoria e LGPD**
- Trilha de auditoria imutável (`logs`): só cria; apagar exige Administrador e registro com mais de 30 dias. O autor é sempre quem está logado.
- Documento e telefone mascarados; revelar o documento é registrado. Logs usam iniciais do paciente.
- Retenção automática configurável (registros 60 dias, logs 180 dias por padrão).
- PDFs com aviso de confidencialidade; declarações não trazem documento, telefone nem informação clínica.

## O que precisa ser configurado nos painéis

1. **Firebase → Authentication:** habilite apenas E-mail/senha; em *Configurações → Política de senha*, imponha o mínimo de 8 caracteres com maiúscula e número.
2. **Chave de API** (Google Cloud → Credenciais): restrinja por referenciador HTTP ao domínio de produção e ao `*.firebaseapp.com`.
3. **App Check** (reCAPTCHA v3): preencha `VITE_APPCHECK_SITE_KEY` e, depois de testar, ative a imposição no Realtime Database e no Authentication.
4. **Publicar as regras** (`database.rules.json`) a cada versão.
5. **2FA** nas contas Google/Firebase, GitHub e Vercel dos administradores. Repositório privado.
6. **Backup:** exportação periódica do Realtime Database, guardada fora do projeto.
7. **Alerta de gasto** no Google Cloud, para detectar abuso.
8. **Vercel:** variáveis só no painel; proteção ativa nos deploys de pré-visualização.
9. Se um `.env` ou `serviceAccount.json` já foi enviado ao GitHub, troque as chaves: apagar o arquivo não basta.
10. Estações compartilhadas: sempre usar "Sair" e não marcar "lembrar usuário".

## Limites

- Nenhum sistema é impenetrável. Esta revisão cobre o código e a configuração entregues; ela não substitui um teste de invasão independente, recomendado antes de ampliar o uso.
- A chave do app web do Firebase é pública por desenho (identifica o projeto). Quem protege os dados são o login e as regras do banco.
- As regras foram testadas com o simulador `targaryen`; valide-as também no emulador oficial do Firebase antes de publicar.
- O Realtime Database não filtra por campo: o perfil Secretaria Hospitalar lê os registros inteiros (a tela exibe só o necessário). Para restringir ainda mais, seria preciso separar os dados em nós distintos.
- Contas excluídas aqui continuam no Firebase Authentication até serem apagadas no Console.

## LGPD — providências institucionais

Encarregado (DPO) designado e canal do titular; relatório de impacto (RIPD); política de privacidade; plano de resposta a incidentes (comunicação à ANPD e aos titulares em até 3 dias úteis); treinamento da equipe (não compartilhar login, não fotografar telas, não enviar dados por aplicativos de mensagem). Revise com o jurídico os prazos de retenção.
