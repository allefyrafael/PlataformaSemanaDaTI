# 📋 Sistema de Controle de Presença - Semana da TI

Sistema completo para controle de presença desenvolvido para a **Semana da TI da UCB**, um evento universitário de 2 dias com aproximadamente 80 atividades distribuídas em turnos matutino e noturno.

## 🎯 Visão Geral

O sistema oferece uma solução completa para:
- ✅ Gerenciamento de atividades e usuários
- ✅ Controle de presença via QR Code e entrada manual  
- ✅ Importação/exportação de dados CSV
- ✅ Sistema de lista de espera para novos alunos
- ✅ Relatórios e análises de presença
- ✅ Interface responsiva e moderna

## 👥 Perfis de Usuário

### 🔑 **Administrador**
- CRUD completo de atividades
- Gerenciamento de usuários e voluntários
- Scanner universal (todas as atividades)
- Importação/exportação de CSV
- Aprovação de lista de espera
- Relatórios completos

### 👨‍💼 **Voluntário**
- Scanner de presença para atividades atribuídas
- Registro manual de presença
- Visualização de listas de inscritos
- Relatórios das suas atividades

### 🎓 **Aluno**
- Consulta de atividades por matrícula
- QR Code personalizado para cada atividade
- Cadastro na lista de espera
- Download/impressão de QR Codes

## 🛠️ Tecnologias Utilizadas

### Frontend
- **Next.js 14** - Framework React com App Router
- **TypeScript** - Tipagem estática
- **Tailwind CSS** - Estilização
- **Lucide React** - Ícones

### Backend
- **Supabase** - Backend as a Service
- **PostgreSQL** - Banco de dados
- **Row Level Security (RLS)** - Segurança
- **Supabase Storage** - Armazenamento de arquivos

### Bibliotecas Especializadas
- **html5-qrcode** - Scanner de QR Code
- **qrcode** - Geração de QR Codes
- **bcryptjs** - Hash de senhas
- **csv-parser** - Processamento de CSV

## 🗄️ Estrutura do Banco de Dados

### Tabelas Principais

#### `usuarios`
- Administradores e voluntários do sistema
- Autenticação com bcrypt
- Tipos: 'admin' | 'voluntario'

#### `atividades`
- Atividades da Semana da TI
- Horários, salas, dias e turnos
- Controle de vagas

#### `alunos`
- Estudantes cadastrados
- Matrícula única (formato UC12345678)
- Curso e dados pessoais

#### `inscricoes`
- Relacionamento aluno-atividade
- Controle automático de vagas ocupadas

#### `presencas`
- Registro de presenças
- Vinculação com voluntário responsável
- Timestamp de registro

#### `lista_espera`
- Solicitações de cadastro
- Status: pendente/aprovado/rejeitado
- Aprovação administrativa

## 📊 Fluxo de Dados CSV

### Importação
1. **Formato**: CSV com separador `;` (ponto e vírgula)
2. **Encoding**: Latin-1 (compatível com exports brasileiros)
3. **Estrutura**: RA na coluna 8, Nome na coluna 24
4. **Processamento**: Deduplica automaticamente
5. **Storage**: Arquivos salvos no Supabase Storage

### Exportação
- Estudantes cadastrados
- Inscrições por atividade (com status de presença)
- Relatório completo de presenças
- Formato brasileiro (DD/MM/AAAA)

## 🔍 Sistema de QR Code

### Geração
- **Dados**: `{ matricula, atividadeId, timestamp }`
- **Formato**: JSON em Base64
- **Cores**: Paleta da Semana da TI (#FF6B35, #004E98)
- **Correção de erro**: Nível M

### Scanner
- **Biblioteca**: html5-qrcode
- **Funcionalidades**: 
  - Lanterna automática
  - Zoom dinâmico
  - Múltiplas câmeras
- **Validação**: Permissões por voluntário

## 🎨 Design System

### Paleta de Cores
```css
:root {
  --ti-orange: #FF6B35;      /* Primária */
  --ti-blue: #004E98;        /* Secundária */
  --ti-success: #10B981;     /* Sucesso */
  --ti-warning: #F59E0B;     /* Aviso */
  --ti-gray: #6B7280;        /* Neutro */
}
```

### Componentes
- **Cards**: Altura fixa (380px desktop)
- **Gradiente**: Linear de laranja para azul
- **Status**: Verde (finalizada), Laranja (ao vivo), Cinza (em breve)
- **Responsivo**: Grid flexível + coluna única mobile

## 🚀 Instalação e Configuração

### 1. Pré-requisitos
```bash
Node.js 18+
npm ou yarn
Conta no Supabase
```

### 2. Clonar o Repositório
```bash
git clone <repository-url>
cd semana-ti-controle-presenca
```

### 3. Instalar Dependências
```bash
npm install
```

### 4. Configurar Variáveis de Ambiente
Crie um arquivo `.env.local`:
```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://seu-projeto.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sua-chave-anonima
SUPABASE_SERVICE_ROLE_KEY=sua-chave-service-role

# JWT Secret
JWT_SECRET=sua-chave-secreta-muito-forte

# Environment
NODE_ENV=development
```

### 5. Configurar Banco de Dados
Execute o script SQL em `database/init.sql` no Supabase:
```sql
-- Cria todas as tabelas, triggers e políticas RLS
-- Insere dados de exemplo
-- Configura usuário admin padrão
```

### 6. Executar o Projeto
```bash
npm run dev
```

Acesse: `http://localhost:3000`

## 👤 Credenciais de Teste

### Administrador
- **Email**: admin@semanati.com
- **Senha**: admin123

## 📱 Funcionalidades por Tela

### 🏠 **Página Inicial**
- Seleção de perfil (Admin/Voluntário/Aluno)
- Design responsivo com cards informativos
- Redirecionamento inteligente baseado no tipo de usuário

### 🔐 **Login**
- Autenticação segura com bcrypt
- Validação de tipo de usuário
- Mensagens de erro contextuais

### 👨‍💼 **Dashboard Admin**
- Estatísticas em tempo real
- Ações rápidas (Scanner, Atividades, Relatórios)
- Presenças recentes
- Métricas do dia

### 📋 **Gerenciamento de Atividades**
- CRUD completo
- Filtros avançados (dia, turno, texto)
- Status em tempo real (ao vivo, finalizada, em breve)
- Estatísticas de inscrições

### 📄 **Import/Export CSV**
- Upload com validação de formato
- Processamento em lote
- Feedback detalhado (processados, duplicatas)
- Múltiplos formatos de exportação

### 📱 **Scanner**
- QR Code + entrada manual
- Validação de permissões
- Histórico de presenças
- Feedback visual imediato

### 🎓 **Interface do Aluno**
- Busca por matrícula
- QR Codes individuais ou em lote
- Status de presença em tempo real
- Download/impressão facilitada

### 📝 **Lista de Espera**
- Cadastro simplificado
- Validação de dados
- Status de solicitação
- Aprovação administrativa

## 🔒 Segurança

### Autenticação
- Hash bcrypt para senhas
- Sessões seguras
- Validação de tipo de usuário

### Autorização (RLS)
- Políticas por tipo de usuário
- Isolamento de dados por voluntário
- Operações restritas por permissão

### Validação
- Formato de matrícula (UC + 8 dígitos)
- Email RFC compliant
- Sanitização de inputs
- Proteção contra duplicatas

## 📊 Relatórios e Analytics

### Métricas Disponíveis
- Total de atividades/alunos/presenças
- Presenças por dia/turno
- Taxa de comparecimento por atividade
- Relatório de voluntários

### Exportações
- CSV formatado brasileiro
- Dados filtráveis por período
- Informações completas de contato

## 🔧 Configurações Avançadas

### Supabase Storage
- Bucket: `csv-files`
- Estrutura: `atividade-{id}/inscricoes.csv`
- Políticas públicas para leitura

### Performance
- Índices otimizados
- Triggers para atualizações automáticas
- Cache de componentes React
- Lazy loading de imagens

### Tolerâncias de Horário
- 30 minutos antes da atividade
- 15 minutos após o término
- Configurável por atividade

## 🐛 Troubleshooting

### Problemas Comuns

#### Scanner não funciona
- Verificar permissões de câmera
- Testar em HTTPS (produção)
- Limpar cache do browser

#### Erro de importação CSV
- Verificar encoding (Latin-1)
- Confirmar separador (`;`)
- Validar estrutura de colunas

#### Usuário não consegue logar
- Verificar tipo de usuário correto
- Confirmar credenciais no banco
- Checar políticas RLS

## 📈 Roadmap Futuro

- [ ] Notificações por email/SMS
- [ ] Integração com Microsoft Teams
- [ ] API REST documentada
- [ ] App mobile nativo
- [ ] Dashboard analytics avançado
- [ ] Integração com sistemas acadêmicos

## 🤝 Contribuição

1. Fork o projeto
2. Crie uma branch para sua feature (`git checkout -b feature/AmazingFeature`)
3. Commit suas mudanças (`git commit -m 'Add some AmazingFeature'`)
4. Push para a branch (`git push origin feature/AmazingFeature`)
5. Abra um Pull Request

## 📄 Licença

Este projeto está sob a licença MIT. Veja o arquivo [LICENSE](LICENSE) para detalhes.

## 👨‍💻 Desenvolvido para

**Universidade Católica de Brasília (UCB)**  
Semana da TI 2025  
22 e 23 de Setembro

---

<div align="center">

**Sistema desenvolvido com ❤️ para a comunidade acadêmica da UCB**

</div>
