# Perfis e permissões

A interface esconde o que o perfil não pode usar (`src/lib/permissions.ts`), mas quem impede o acesso de fato são as regras do banco (`database.rules.json`, gerado por `scripts/gerar-regras.mjs` e testado por `scripts/testar-regras.mjs`). As duas camadas usam as mesmas condições.

| Capacidade | Admin | Supervisor | Recepcionista | Serviço Social | Secretaria | NIR | Nutrição |
| --- | :-: | :-: | :-: | :-: | :-: | :-: | :-: |
| Registrar entrada, visita, troca, saída | ✔ | ✔ | ✔ | ✔ | | | |
| Acompanhantes ativos, pendências, plantão | ✔ | ✔ | ✔ | ✔ | | | |
| Mapa por setor | ✔ | ✔ | ✔ | ✔ | | ✔ | |
| Transferir setor/leito | ✔ | ✔ | ✔ | ✔ | | ✔ | |
| Lista para nutrição | ✔ | ✔ | ✔ | ✔ | | | ✔ |
| Histórico por paciente (consulta) | ✔ | ✔ | ✔ | ✔ | ✔ | | |
| Todos os registros (lista completa) e edição | ✔ | ✔ | ✔ | ✔ | | | |
| Declarações de acompanhamento | ✔ | ✔ | | ✔ | ✔ | | |
| Bloqueios de visita (gravar) | ✔ | ✔ | | ✔ | | | |
| Relatórios e exportações | ✔ | ✔ | | ✔ | | | |
| Excluir registro, indicadores | ✔ | ✔ | | | | | |
| Usuários e logs | ✔ | ✔ | | | | | |
| Configurações | ✔ | | | | | | |

A **Secretaria Hospitalar** só lê: as regras do banco recusam qualquer gravação, a leitura de bloqueios, de logs e de usuários. Cada declaração emitida é registrada na auditoria.

O **NIR** e a **Nutrição** só conseguem consultar quem está presente; o banco recusa a leitura do histórico completo.
