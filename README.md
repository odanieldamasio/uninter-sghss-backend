# Projeto Multidisciplinar - SGHSS Backend

Sistema de Gestao Hospitalar e de Servicos de Saude (SGHSS) desenvolvido com enfase em **Back-end**, baseado no estudo de caso da disciplina de Projeto Multidisciplinar.

## Identificacao Academica

- Curso: `ANÁLISE E DESENVOLVIMENTO DE SISTEMAS`
- Disciplina: `Projeto: Desenvolvimento Back-end`
- Aluno(a): `Daniel Damasio Gabriel`
- RU: `3794071`
- Polo de apoio presencial: `PAP JAÚ`
- Semestre: `2026 A1`
- Professor(a): `LUCIANE KANASHIRO`

## Sumario

1. [Introducao](#introducao)
2. [Escopo do Estudo de Caso](#escopo-do-estudo-de-caso)
3. [Requisitos](#requisitos)
4. [Modelagem e Arquitetura](#modelagem-e-arquitetura)
5. [Implementacao (MVP Funcional)](#implementacao-mvp-funcional)
6. [Plano de Testes (Resumo Back-end)](#plano-de-testes-resumo-back-end)
7. [Conformidade com o Roteiro da Atividade](#conformidade-com-o-roteiro-da-atividade)
8. [Conclusao](#conclusao)
9. [Materiais Suplementares (Anexos)](#materiais-suplementares-anexos)
10. [Referencias](#referencias)

## Introducao

A instituicao ficticia **VidaPlus** demanda um sistema para centralizar operacoes de atendimento, profissionais de saude e seguranca de acesso. Este repositorio implementa um MVP de API REST para o SGHSS com foco em:

- cadastro e autenticacao de usuarios;
- gerenciamento de pacientes e medicos;
- agendamento/cancelamento de consultas presenciais e online;
- registro e consulta de prontuarios medicos;
- controle de acesso por perfil (RBAC).

## Escopo do Estudo de Caso

No escopo do roteiro, o sistema deveria cobrir pacientes, profissionais, administracao hospitalar, telemedicina e compliance. Nesta entrega Back-end, o escopo implementado prioriza:

- **Pacientes**: cadastro administrativo, consulta de perfil, atualizacao de dados, historico via prontuarios.
- **Profissionais (medicos)**: cadastro administrativo e consulta de perfis.
- **Agenda clinica**: criacao e cancelamento de consultas com prevencao de conflito por medico/horario.
- **Telemedicina (parcial)**: suporte ao tipo de consulta `ONLINE` no dominio de agendamento.
- **Seguranca**: autenticacao JWT, autorizacao por papeis, hash de senha com bcrypt.

## Requisitos

### Requisitos funcionais

| Requisito | Status | Evidencia tecnica |
| --- | --- | --- |
| Cadastrar e autenticar usuarios | Implementado | `POST /auth/register`, `POST /auth/login` |
| Gerenciar pacientes | Implementado | `POST /patients`, `GET /patients`, `GET /patients/:id`, `PUT /patients/:id` |
| Gerenciar medicos | Implementado | `POST /doctors`, `GET /doctors`, `GET /doctors/:id` |
| Agendar/cancelar consultas | Implementado | `POST /appointments`, `GET /appointments`, `DELETE /appointments/:id` |
| Registrar/consultar prontuarios | Implementado | `POST /records`, `GET /records/:patientId` |
| Videochamada segura | Nao implementado (fora do MVP atual) | Pode ser evolucao no modulo de telemedicina |
| Notificacoes de consulta | Nao implementado (fora do MVP atual) | Pode ser evolucao com fila/eventos |
| Relatorios administrativos e internacoes | Nao implementado (fora do MVP atual) | Pode ser evolucao com novos modulos |

### Requisitos nao funcionais

| Requisito | Status | Evidencia |
| --- | --- | --- |
| Controle de acesso por perfil | Implementado | `JwtAuthGuard` global + `RolesGuard` + decorator `@Roles` |
| Protecao de credenciais | Implementado | Hash de senha com `bcrypt` |
| Validacao de entrada | Implementado | `ValidationPipe` global com `whitelist` e DTOs com `class-validator` |
| Documentacao de API | Implementado | Swagger em `/api` |
| Conformidade LGPD (parcial) | Parcial | Controle de acesso e minimizacao de retorno de senha; faltam trilhas de auditoria e politicas de retencao |
| Escalabilidade multiunidade | Parcial | Base relacional preparada; sem modelagem de unidades hospitalares |
| Disponibilidade 99,5% e backup | Nao implementado no codigo | Depende de infraestrutura/DevOps |
| Acessibilidade WCAG | Nao aplicavel ao Back-end | Item direcionado ao Front-end |

## Modelagem e Arquitetura

### Stack tecnologica

- **Runtime:** Node.js 20+
- **Framework:** NestJS 10
- **Linguagem:** TypeScript
- **Banco de dados:** PostgreSQL 16
- **ORM:** Prisma
- **Auth:** JWT + Passport
- **Documentacao:** Swagger/OpenAPI
- **Testes:** Jest

### Arquitetura logica

- `controllers`: camada HTTP e definicao de rotas.
- `services`: regras de negocio, ownership e validacoes de dominio.
- `prisma`: acesso a dados e ciclo de vida da conexao.
- `common`: guards, decorators, constantes e interfaces de autenticacao.

### Diagrama de Entidade-Relacionamento (DER)
![Diagrama](imgs/der-diagram.png)

### Regras de negocio principais

- Email, CPF e CRM sao unicos.
- Consultas nao podem conflitar para o mesmo medico no mesmo horario (se nao estiverem canceladas).
- Pacientes e medicos so podem visualizar/alterar recursos proprios (exceto ADMIN).
- Prontuario e unico por consulta (`appointmentId` unico).

### Endpoints principais da API

| Metodo | Rota | Acesso | Descricao |
| --- | --- | --- | --- |
| POST | `/auth/register` | Publico | Registra usuario com papel `PATIENT` |
| POST | `/auth/login` | Publico | Login e emissao de JWT |
| GET | `/users` | ADMIN | Lista usuarios |
| GET | `/users/:id` | ADMIN, DOCTOR, PATIENT (com ownership) | Busca usuario por id |
| POST | `/patients` | ADMIN | Cria paciente + usuario vinculado |
| GET | `/patients` | ADMIN, DOCTOR | Lista pacientes |
| GET | `/patients/:id` | ADMIN, DOCTOR, PATIENT (com ownership) | Busca paciente |
| PUT | `/patients/:id` | ADMIN, PATIENT (com ownership) | Atualiza paciente |
| POST | `/doctors` | ADMIN | Cria medico + usuario vinculado |
| GET | `/doctors` | ADMIN, DOCTOR, PATIENT | Lista medicos |
| GET | `/doctors/:id` | ADMIN, DOCTOR, PATIENT (com ownership para DOCTOR) | Busca medico |
| POST | `/appointments` | ADMIN, DOCTOR, PATIENT (com ownership) | Cria consulta |
| GET | `/appointments` | ADMIN, DOCTOR, PATIENT | Lista consultas por contexto do usuario |
| DELETE | `/appointments/:id` | ADMIN, DOCTOR, PATIENT (com ownership) | Cancela consulta |
| POST | `/records` | ADMIN, DOCTOR (com ownership para DOCTOR) | Cria prontuario |
| GET | `/records/:patientId` | ADMIN, DOCTOR, PATIENT (com ownership) | Lista prontuarios do paciente |

## Implementacao (MVP Funcional)
![Print 1](imgs/sghss-1.png)
![Print 2](imgs/sghss-2.png)
![Print 3](imgs/sghss-3.png)
![Print 4](imgs/tests.png)

### Estrutura do projeto

```text
src/
  auth/
  users/
  patients/
  doctors/
  appointments/
  medical-records/
  common/
  prisma/
prisma/
  schema.prisma
  seed.ts
```

### Configuracao de ambiente

1. Copie o arquivo de ambiente:

```bash
cp .env.example .env
```

2. Variaveis esperadas:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/sghss?schema=public"
JWT_SECRET="change-this-secret"
JWT_EXPIRES_IN="1d"
PORT=3000
```

### Execucao local

1. Suba o PostgreSQL:

```bash
docker compose up -d
```

2. Instale dependencias:

```bash
npm install
```

3. Gere o client Prisma e aplique migracoes:

```bash
npm run prisma:generate
npm run prisma:migrate
```

4. (Opcional) Popule dados iniciais:

```bash
npm run prisma:seed
```

5. Rode a API:

```bash
npm run start:dev
```

### Swagger

Com a API em execucao, acessar:

- `http://localhost:3000/api`

### Credenciais de seed

- `admin@sghss.com` / `Admin@123`
- `doctor@sghss.com` / `Doctor@123`
- `patient@sghss.com` / `Patient@123`

## Plano de Testes (Resumo Back-end)

### Testes automatizados existentes

- `src/auth/auth.service.spec.ts`
- `src/patients/patients.service.spec.ts`
- `src/doctors/doctors.service.spec.ts`
- `src/appointments/appointments.service.spec.ts`
- `src/medical-records/medical-records.service.spec.ts`
- `test/app.e2e-spec.ts`

### Como executar

```bash
npm test
npm run test:cov
npm run test:e2e
```

### Casos de teste cobertos (funcionais)

| Modulo | Cenarios cobertos |
| --- | --- |
| Auth | registro com hash, login valido e login com senha invalida |
| Patients | criacao, atualizacao por dono/admin, bloqueio de acesso indevido, conflito de CPF |
| Doctors | criacao, listagem e conflito de email |
| Appointments | criacao, conflito de horario e cancelamento com ownership |
| Medical Records | criacao, bloqueio de duplicidade e restricao de acesso por perfil |

### Criterios de aceitacao (resumo)

- somente usuarios autenticados acessam endpoints protegidos;
- cada perfil acessa apenas os recursos permitidos;
- operacoes invalidas retornam erro HTTP coerente (`403`, `404`, `409`);
- regras de dominio sao respeitadas (ex.: conflito de agenda e prontuario unico).

### Estrategia sugerida para evolucao de qualidade

- **Nao funcionais (carga):** testes com k6/JMeter para `POST /appointments` e `GET /appointments`.
- **Seguranca:** scans com OWASP ZAP, revisao de JWT secret, politica de expiracao e rotacao.
- **Observabilidade:** adicionar logs estruturados, correlation id e trilha de auditoria.

## Conclusao

O MVP do SGHSS entrega um nucleo funcional e seguro para gestao clinica basica, com autenticacao, controle de acesso por perfil, agendamento e prontuarios. O projeto esta alinhado aos objetivos de uma entrega Back-end da atividade, com oportunidades claras de evolucao para compliance avancado (auditoria/LGPD), telemedicina completa e requisitos operacionais de alta disponibilidade.

## Referencias

- NestJS Docs: https://docs.nestjs.com/
- Prisma Docs: https://www.prisma.io/docs
- PostgreSQL Docs: https://www.postgresql.org/docs/
- Swagger/OpenAPI: https://swagger.io/specification/
- OWASP ASVS: https://owasp.org/www-project-application-security-verification-standard/
- Lei Geral de Protecao de Dados (Lei no 13.709/2018): https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm
