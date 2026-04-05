# UIGen - Claude Code in Action Course

Proyecto desarrollado como parte del curso **[Claude Code in Action](https://academy.anthropic.com/)** de Anthropic Academy. UIGen es un generador de componentes React impulsado por IA con preview en vivo.

## Sobre el curso

Este repositorio contiene el proyecto práctico del curso, donde se exploran las capacidades de **Claude Code** como herramienta de desarrollo asistido por IA, incluyendo:

- Uso de Claude Code como co-programador autónomo
- Integración de **MCP Servers** (Model Context Protocol) para extender las capacidades de Claude
- Uso del **Playwright MCP Server** para control de navegador e inspección visual
- Iteración sobre prompts de generación basándose en resultados visuales reales
- Flujo de desarrollo completo: desde la generación de código hasta testing y deployment

## Qué es UIGen

UIGen es una aplicación web donde los usuarios describen componentes React en un chat y la IA los genera en tiempo real. Los componentes se renderizan en un preview en vivo usando un sistema de archivos virtual en memoria.

### Flujo de trabajo

1. El usuario describe el componente deseado en el chat
2. Claude genera los archivos (JSX/TSX, CSS) usando herramientas de edición
3. Los archivos se almacenan en un **Virtual File System** en memoria
4. Un iframe con **Babel standalone** + **import maps** renderiza el resultado en vivo
5. El usuario puede iterar sobre el diseño conversando con la IA

### Características

- Generación de componentes React con IA (Claude Haiku 4.5)
- Preview en vivo con hot reload
- Sistema de archivos virtual (nada se escribe a disco)
- Editor de código con syntax highlighting (Monaco)
- Persistencia de proyectos para usuarios registrados
- Modo anónimo con migración de trabajo al registrarse
- Soporte para imports de terceros via esm.sh

## Tech Stack

| Tecnología | Uso |
|---|---|
| Next.js 15 | Framework full-stack (App Router + Turbopack) |
| React 19 | UI |
| TypeScript | Tipado estático |
| Tailwind CSS v4 | Estilos |
| Prisma + SQLite | Base de datos |
| Claude (Anthropic) | Modelo de IA para generación |
| Vercel AI SDK | Streaming de respuestas de IA |
| Babel Standalone | Transformación JSX en el browser |
| Jose (JWT) | Autenticación |

## Requisitos

- Node.js 18+
- npm

## Setup

1. Clonar el repositorio:

```bash
git clone https://github.com/romenter/uigen-claude-code-in-action-course.git
cd uigen-claude-code-in-action-course
```

2. (Opcional) Crear un archivo `.env` con tu API key de Anthropic:

```
ANTHROPIC_API_KEY=tu-api-key-aqui
```

> El proyecto funciona sin API key. En ese caso, se usa un modelo mock que retorna código estático en vez de generar con IA.

3. Instalar dependencias e inicializar la base de datos:

```bash
npm run setup
```

## Desarrollo

```bash
npm run dev
```

Abrir [http://localhost:3000](http://localhost:3000)

## Comandos disponibles

| Comando | Descripción |
|---|---|
| `npm run setup` | Instalar deps + generar Prisma client + migraciones |
| `npm run dev` | Servidor de desarrollo (Turbopack) |
| `npm run build` | Build de producción |
| `npm run lint` | ESLint |
| `npm test` | Correr todos los tests (Vitest + jsdom) |
| `npm run db:reset` | Resetear base de datos (destructivo) |

## Arquitectura

```
MainContent
├── FileSystemProvider   (estado del VFS + handleToolCall)
│   └── ChatProvider     (useAIChat, reenvía tool calls al FileSystemProvider)
│       ├── ChatInterface / MessageList / MessageInput
│       └── Panel derecho
│           ├── PreviewFrame   (iframe con import-map + Babel transform)
│           └── Vista de código: FileTree + CodeEditor (Monaco)
```

## Licencia

Proyecto educativo desarrollado durante el curso Claude Code in Action de Anthropic Academy.
