# Sugestões de evolução do Eventure

Hoje o app tem: listagem e busca de eventos, página do evento, login, criação de eventos e atividades, inscrição com checkout demonstrativo e "Meus Ingressos". As sugestões abaixo estão em ordem de prioridade.

## 1. Participação no evento (maior valor)
- **Avaliação de atividades**: o participante inscrito dá nota (1–5) e comentário em cada atividade, uma vez só. Usa a tabela `evaluations` e alimenta o ranking das 5 atividades mais avaliadas, exibido na página do evento.
- **Certificado digital em PDF**: depois do fim do evento, com inscrição confirmada, botão "Baixar certificado" em Meus Ingressos, com nome, evento, carga horária e código de validação.
- **Página pública de validação**: `/certificado/:codigo` confirma se um certificado é autêntico.
- **Check-in por QR code**: o comprovante mostra um QR code; o organizador lê na entrada e marca presença. A presença pode ser exigida para emitir o certificado.

## 2. Gestão para administradores
- **Painel do administrador** (`/admin`): totais de inscrições, receita por evento, ingressos vendidos por tipo e lista de pagamentos pendentes.
- **Editar e excluir eventos e atividades** pela interface (a API já tem rotas de edição e exclusão de eventos).
- **Cadastro de palestrantes** (especialista ou celebridade) e vínculo com atividades.
- **Exportar inscritos em CSV**.
- **Papel organizador_evento**: perfil com permissão de criar e editar eventos, atividades e inscrições, mas só leitura de participantes, palestrantes e avaliações (enunciado 10).

## 3. Experiência do participante
- **Filtros na página inicial**: por tipo (presencial, online, híbrido), data, faixa de preço e "com celebridades".
- **Controle de estoque de ingressos**: mostrar "esgotado" e bloquear a compra quando a quantidade acabar.
- **Inscrição em oficinas** com contagem de vagas restantes.
- **Cancelamento de inscrição** antes do evento.
- **Adicionar à agenda** (arquivo de calendário) e compartilhar o evento.
- **Perfil do participante**: editar dados de estudante ou profissional.

## 4. Qualidade e operação (DevOps/QAOps)
- Testes novos para cada recurso acima (Vitest e Playwright), entrando nos quality gates da CI.
- Corrigir as permissões da API: hoje todo usuário logado é tratado como admin na interface; validar o papel no backend.
- Remover os logs de depuração do backend.
- Validação dos dados recebidos pela API (ex.: com zod).
- Relatório de cobertura mínima como gate na CI.

## Detalhes técnicos
- Backend Express + SQLite: novas rotas `evaluations`, `certificates`, `checkin`, `admin/stats`, `speakers` (CRUD).
- Nova coluna `checked_in_at` em `enrollments`; `certificate_code` gerado na emissão.
- PDF gerado no navegador (jsPDF) e QR com biblioteca já usada no checkout.
- Papel do usuário vindo da API no lugar do valor fixo `'admin'` em `useUserRole`.

## Ordem sugerida
1. Corrigir permissões de admin no backend
2. Avaliações + ranking
3. Certificado + validação
4. Painel do administrador
5. Filtros e estoque de ingressos
