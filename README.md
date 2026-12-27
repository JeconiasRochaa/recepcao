# HRPI · Recepção

Sistema de controle de acompanhantes e visitas do Hospital Regional de Palmeira dos Índios. Faz parte da família ExaGestão.

**Tecnologia:** React 18 · TypeScript · Vite · Tailwind CSS · Radix UI · Firebase Authentication e Realtime Database · jsPDF.

## Funcionalidades

- **Atendimento:** entrada de acompanhante, registro de visita (duração de 1 hora, encerramento automático), troca de acompanhante, saída e crachá.
- **Acompanhamento:** mapa por setor e leito, acompanhantes ativos, central de pendências, passagem de plantão (07h–19h e 19h–07h) com PDF, lista para a nutrição, transferência de setor/leito.
- **Consulta:** histórico por paciente com linha do tempo e PDF, histórico por pessoa, busca global (`Ctrl+K`), declarações de acompanhamento em PDF.
- **Gestão:** bloqueios de visita, relatórios, indicadores, usuários e perfis, logs de auditoria, diagnóstico de dados, retenção automática (LGPD).

## Perfis de acesso

| Perfil | Acesso |
| --- | --- |
| Administrador | Tudo, incluindo usuários, configurações e logs |
| Supervisor | Operação completa, relatórios, bloqueios, usuários (exceto administradores) e logs |
| Recepcionista | Atendimento, acompanhamento e histórico |
| Serviço Social | Operação de recepção, bloqueios, relatórios e declarações |
| Secretaria Hospitalar | Somente consulta do histórico por paciente e emissão de declarações |
| NIR | Mapa por setor e transferência de setor/leito (vê apenas quem está presente) |
| Nutrição | Somente a lista para nutrição (vê apenas quem está presente) |

Detalhes em [`docs/PERFIS_E_PERMISSOES.md`](docs/PERFIS_E_PERMISSOES.md).

## Instalação

```bash
npm install
cp .env.example .env.local   # preencha com os dados do app web do seu projeto Firebase
npm run dev
```

Comandos úteis: `npm run build` (confere as variáveis e gera `dist/`), `npm test`, `npm run rules:test` (regras do banco), `node scripts/gerar-regras.mjs` (regenera `database.rules.json`).

## Implantação

1. **Firebase:** ative *Authentication → E-mail/senha*, publique `database.rules.json` (Realtime Database → Regras) e adicione o domínio de produção em *Authentication → Configurações → Domínios autorizados*.
2. **Primeiro administrador:** crie a conta em *Authentication → Usuários* (por exemplo `admin@recepcao.hrpi.local`), entre com o usuário `admin` e conclua a *Configuração inicial*. Depois disso ninguém mais consegue se promover.
3. **Vercel:** importe o repositório (framework Vite) e cadastre as variáveis de `.env.example` em *Settings → Environment Variables*. O `vercel.json` já define os cabeçalhos de segurança.
4. **Novos usuários:** em *Administração → Usuários*. O sistema gera uma senha inicial aleatória, exibida uma única vez; a pessoa é obrigada a trocá-la no primeiro acesso.

## Segurança e privacidade

As medidas aplicadas e o que precisa ser configurado nos painéis do Firebase, Google Cloud, Vercel e GitHub estão em [`docs/SEGURANCA.md`](docs/SEGURANCA.md). Resumo:

- Regras do banco fechadas por padrão, com validação de todos os campos; o cargo é lido no servidor.
- Senhas apenas no Firebase Authentication; senha inicial aleatória e troca obrigatória.
- Sessão com encerramento por inatividade (30 min) e duração máxima (12 h).
- Trilha de auditoria imutável; documentos mascarados; retenção configurável.
- Cabeçalhos HTTP restritivos (CSP, HSTS, anti-clickjacking) e verificação de segredos antes do build.

## Documentação

- [`docs/ARQUITETURA.md`](docs/ARQUITETURA.md) — estrutura do código e modelo de dados
- [`docs/PERFIS_E_PERMISSOES.md`](docs/PERFIS_E_PERMISSOES.md)
- [`docs/SEGURANCA.md`](docs/SEGURANCA.md)
- [`CHANGELOG.md`](CHANGELOG.md)
