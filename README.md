# Chamada Escolar Online

Este é um aplicativo Web Progressivo (PWA) simples e moderno para controle de frequência escolar.

## Funcionalidades
- **Offline-First**: Funciona sem internet. Os dados são salvos localmente e sincronizados quando online (simulado).
- **Controle Diário**: Chamada para Manhã e Tarde.
- **Auto-preenchimento**: Copia a presença da manhã para a tarde com um clique.
- **Gestão de Alunos**: Adicione ou remova alunos das listas de 2º e 3º EMTI.
- **Visual Premium**: Interface limpa, responsiva e com suporte a modo escuro.

## Como Usar
1. **Instalar Dependências**: `npm install`
2. **Rodar Localmente**: `npm run dev`
3. **Gerar Build**: `npm run build`

## Tecnologia
- React + Vite
- Vanilla CSS (Design System Moderno)
- Vite PWA Plugin (Offline Support)
- LocalStorage (Persistência de Dados)

## Notas
- A lista de alunos inicial é carregada automaticamente se não houver dados salvos.
- Para resetar os dados, limpe o armazenamento do navegador.
