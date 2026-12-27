# Arquitetura

## Estrutura
```
src/
  components/   layout (menu, cabeçalho), ui (base), shared (componentes de domínio)
  context/      Auth (sessão e perfil), Data (assinaturas do banco), Theme
  features/     diálogos globais (histórico, saída, troca, transferência, crachá)
  hooks/        formulário e inatividade
  lib/          regras de negócio puras (estatísticas, pendências, plantão, declaração), PDFs, permissões
  pages/        telas
  services/     gravações no Realtime Database (sempre com registro de auditoria)
  natal/        decoração sazonal
scripts/        geração e teste das regras, verificação de ambiente, criação do primeiro administrador
```

## Dados (Realtime Database)
- `usuarios/{uid}`: perfil e cargo (lidos no servidor pelas regras).
- `acompanhantes/{id}`: registros de acompanhantes e visitas; datas em `DD-MM-AAAA`; transferências e trocas só se acrescentam.
- `bloqueios/{id}`, `logs/{id}` (imutáveis), `configuracoes`, `sistema/inicializado`.

## Carregamento
Primeiro os presentes (consulta indexada), depois o histórico completo em segundo plano. Perfis restritos (NIR, Nutrição) só assinam os presentes. Nenhum dado pessoal é guardado no navegador.

## Visitas
Duração fixa de 60 minutos; o encerramento automático roda em qualquer sessão de recepção aberta.
