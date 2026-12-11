import type enUs from './en-us'

const ptBR = {
  language: {
    label: 'Idioma',
    'pt-br': 'Português (Brasil)',
    'es-mx': 'Español (México)',
    'en-us': 'English (US)',
  },

  common: {
    actions: {
      save: 'Salvar',
      cancel: 'Cancelar',
      close: 'Fechar',
      edit: 'Editar',
      delete: 'Excluir',
      add: 'Adicionar',
    },
    table: {
      emptyDefault: 'Nenhum dado encontrado',
      actionsColumn: 'Ações',
      perPage: 'Registros por página',
    },
    notifications: {
      errorTitle: 'Erro',
    },
    words: {
      yes: 'Sim',
      no: 'Não',
    },
    loading: 'Carregando...',
  },

  errorBoundary: {
    eyebrow: 'Falha no sistema',
    title: 'Algo deu errado.',
    description: 'Recarregue a página ou entre em contato com o suporte.',
    retry: 'Tentar novamente',
    home: 'Voltar ao início',
    reference: 'Referência',
  },

  notFound: {
    eyebrow: 'Endereço inválido',
    title: 'Página não encontrada',
    description: 'O endereço que você abriu não existe ou foi movido.',
    back: 'Voltar ao início',
  },

  home: {
    ctaPrimary: 'Entrar',
    ctaSecondary: 'Criar conta',
  },

  archive: {
    eyebrow: 'Sistema de registros',
    headline: 'Cada registro no seu lugar.',
    description: 'Campos, colunas e listas de opções definidos pela administração. Consulta com filtros por coluna e exportação em planilha.',
    facts: {
      approval: 'Acesso liberado por um administrador',
      session: 'Sessão protegida no servidor',
      export: 'Exportação em planilha (.xlsx)',
    },
  },

  header: {
    menu: 'Menu',
    colorScheme: {
      label: 'Aparência',
      light: 'Claro',
      dark: 'Escuro',
      auto: 'Sistema',
    },
    logout: 'Sair',
  },

  footer: {
    createdBy: 'Criado por',
  },

  nav: {
    list: 'Lista',
    users: 'Usuários',
    settings: 'Configurações',
    recordsSection: 'Registros',
    dashboard: 'Dashboard',
    analyticsSection: 'Análise',
    adminSection: 'Administração',
  },

  auth: {
    login: {
      title: 'Entrar',
      eyebrow: 'Acesso restrito',
      subtitle: 'Informe suas credenciais para acessar o sistema',
      email: { label: 'E-mail', placeholder: 'Escreva seu e-mail' },
      password: { label: 'Senha', placeholder: 'Escreva sua senha' },
      submit: 'Entrar',
      registerPrompt: 'Ainda não tem uma conta?',
      registerLink: 'Cadastre-se',
      validation: {
        emailRequired: 'E-mail é obrigatório',
        emailInvalid: 'E-mail inválido',
        passwordRequired: 'Senha é obrigatória',
      },
      notifications: {
        error: 'Não foi possível entrar. Tente novamente.',
      },
    },
    register: {
      title: 'Criar conta',
      eyebrow: 'Solicitação de acesso',
      subtitle: 'Sua conta será revisada por um administrador',
      name: { label: 'Nome', placeholder: 'Escreva seu nome' },
      email: { label: 'E-mail', placeholder: 'Escreva seu e-mail' },
      password: { label: 'Senha', placeholder: 'Escreva sua senha' },
      privacy: {
        label: 'Li e aceito o aviso de privacidade',
        description: 'Seu nome e e-mail são usados apenas para controlar o acesso a este sistema. Você pode pedir a exclusão da sua conta a um administrador a qualquer momento.',
      },
      submit: 'Cadastrar',
      loginPrompt: 'Já tem uma conta?',
      loginLink: 'Entrar',
      successTitle: 'Cadastro enviado!',
      successDescription: 'Sua conta está aguardando aprovação de um administrador. Você poderá entrar assim que ela for aprovada.',
      backToLogin: 'Voltar para o login',
      validation: {
        nameRequired: 'Nome é obrigatório',
        emailRequired: 'E-mail é obrigatório',
        emailInvalid: 'E-mail inválido',
        passwordRequired: 'Senha é obrigatória',
        passwordMin: 'Senha deve ter no mínimo 8 caracteres',
        privacyRequired: 'É preciso aceitar o aviso de privacidade',
      },
      notifications: {
        error: 'Não foi possível concluir o cadastro. Tente novamente.',
      },
    },
  },

  admin: {
    users: {
      page: {
        title: 'Usuários',
        subtitle: 'Contas com acesso ao sistema e solicitações aguardando aprovação',
      },
      tabs: {
        users: 'Usuários',
        pending: 'Solicitações pendentes',
      },
      table: {
        empty: 'Nenhum usuário encontrado.',
        pendingEmpty: 'Nenhuma solicitação pendente.',
        columns: {
          name: 'Nome',
          email: 'E-mail',
          role: 'Perfil',
          createdAt: 'Cadastro',
          requestedAt: 'Solicitado em',
        },
      },
      roles: {
        admin: 'Administrador',
        user: 'Usuário',
      },
      you: 'você',
      actions: {
        approve: 'Aprovar',
        reject: 'Rejeitar',
        delete: 'Excluir',
      },
      reject: {
        title: 'Rejeitar solicitação',
        confirm: 'Rejeitar a solicitação de acesso de "{{name}}"? A solicitação é apagada — se precisar, a pessoa pode se cadastrar de novo.',
      },
      delete: {
        title: 'Excluir usuário',
        confirm: 'Excluir definitivamente a conta de "{{name}}"? As sessões são encerradas na hora e os dados pessoais da conta são apagados. Os registros que essa pessoa criou continuam na lista, sem o autor.',
      },
      notifications: {
        approveError: 'Não foi possível aprovar o usuário.',
        rejectError: 'Não foi possível rejeitar a solicitação.',
        deleteError: 'Não foi possível excluir o usuário.',
      },
    },

    settings: {
      page: {
        title: 'Configurações',
        subtitle: 'Configure os campos, colunas e listas da tabela principal',
      },
      tabs: {
        fields: 'Campos',
        columns: 'Colunas',
        lists: 'Listas',
        objects: 'Objetos',
      },

      fields: {
        description: 'Defina as informações que compõem cada registro da lista.',
        actions: { new: 'Novo campo' },
        table: {
          empty: 'Nenhum campo cadastrado.',
          columns: {
            label: 'Rótulo',
            key: 'Chave',
            type: 'Tipo',
            required: 'Obrigatório',
            order: 'Ordem',
          },
        },
        types: {
          text: 'Texto curto',
          long_text: 'Texto longo',
          date: 'Data',
          select: 'Seleção (lista)',
          object: 'Objeto',
          number: 'Número',
        },
        modals: {
          create: 'Novo campo',
          update: 'Editar campo',
          delete: 'Excluir campo',
        },
        label: { label: 'Rótulo', placeholder: 'Escreva um rótulo' },
        key: { label: 'Chave', placeholder: 'Escreva uma chave', description: 'Identificador interno, único, em minúsculas (a-z, 0-9, _). Não pode ser alterado depois.' },
        type: { label: 'Tipo' },
        required: { label: 'Campo obrigatório' },
        mask: { label: 'Máscara', placeholder: 'Ex.: 999.999.999-99', description: 'Opcional. Use 9 para dígito, a para letra e * para letra ou dígito; os demais caracteres são fixos e não são salvos.' },
        internalList: { label: 'Lista', placeholder: 'Escolha uma lista' },
        object: { label: 'Objeto', placeholder: 'Escolha um objeto' },
        default: {
          label: 'Valor padrão',
          description: 'Opcional. Já vem preenchido ao criar um registro e pode ser alterado.',
          placeholder: 'Escreva um valor padrão',
          selectPlaceholder: 'Escolha um valor padrão',
          date: {
            description: 'Uma data fixa ou uma data contada a partir do dia em que o registro é criado.',
            modes: { none: 'Sem valor padrão', absolute: 'Data fixa', relative: 'Relativa ao dia da criação' },
            date: 'Data padrão',
            amount: 'Quantidade',
            amountDescription: 'Use 0 para o próprio dia da criação.',
            unit: 'Unidade',
            units: { day: 'Dias depois', week: 'Semanas depois', month: 'Meses depois' },
          },
          validation: {
            mask: 'O valor padrão precisa seguir a máscara por completo',
            date: 'Escolha a data padrão',
            amount: 'Use um número inteiro de 0 a {{max}}',
          },
        },
        validation: {
          keyRequired: 'Chave é obrigatória',
          keyFormat: 'Use apenas letras minúsculas, números e "_"',
          labelRequired: 'Rótulo é obrigatório',
          maskInvalid: 'A máscara precisa ter ao menos um caractere editável (9, a, A, * ou #) e no máximo 100 caracteres',
        },
        delete: {
          confirm: 'Tem certeza que deseja excluir o campo "{{label}}"? Os dados já preenchidos deste campo serão preservados nos registros existentes, mas ele deixará de aparecer nos formulários.',
        },
        notifications: {
          createError: 'Não foi possível criar o campo.',
          updateError: 'Não foi possível atualizar o campo.',
          deleteError: 'Não foi possível excluir o campo.',
        },
      },

      columns: {
        description: 'Defina quais informações aparecem como colunas na tabela e em que ordem.',
        actions: { new: 'Nova coluna' },
        table: {
          empty: 'Nenhuma coluna cadastrada.',
          columns: {
            label: 'Rótulo',
            field: 'Campo',
            order: 'Ordem',
          },
        },
        modals: {
          create: 'Nova coluna',
          update: 'Editar coluna',
          delete: 'Excluir coluna',
        },
        field: { label: 'Campo', placeholder: 'Escolha um campo' },
        subPath: { label: 'Subcampo', placeholder: 'Escolha um subcampo' },
        kind: { field: 'Um campo', template: 'Composta (vários campos)' },
        template: {
          label: 'Formato',
          placeholder: 'Escreva um formato',
          description: 'Escreva o texto da coluna e use {campo} ou {campo.subcampo} onde cada valor deve aparecer. Na lista, cada campo citado pode ser filtrado separadamente.',
          insert: { label: 'Inserir campo', placeholder: 'Escolha um campo para inserir no formato' },
        },
        label: { label: 'Rótulo da coluna', placeholder: 'Escreva um rótulo' },
        validation: {
          fieldRequired: 'Campo é obrigatório',
          templateRequired: 'Formato é obrigatório',
          templateMax: 'Formato pode ter no máximo {{max}} caracteres',
          templateNoFields: 'Use ao menos um campo, como {campo} ou {campo.subcampo}',
          labelRequired: 'Rótulo é obrigatório',
        },
        delete: {
          confirm: 'Tem certeza que deseja excluir a coluna "{{label}}"? Ela deixará de aparecer na tabela.',
        },
        notifications: {
          createError: 'Não foi possível criar a coluna.',
          updateError: 'Não foi possível atualizar a coluna.',
          deleteError: 'Não foi possível excluir a coluna.',
        },
      },

      lists: {
        description: 'Gerencie listas de opções, como os nomes disponíveis para "Responsável".',
        actions: { new: 'Nova lista', edit: 'Editar', delete: 'Excluir lista' },
        table: { empty: 'Nenhuma lista cadastrada.' },
        item: {
          label: 'Novo item',
          placeholder: 'Escreva um nome',
          empty: 'Nenhum item nesta lista.',
          count_one: '{{count}} item',
          count_other: '{{count}} itens',
          color: {
            label: 'Cor',
            placeholder: 'Escolha uma cor',
            options: {
              gray: 'Cinza',
              red: 'Vermelho',
              pink: 'Rosa',
              grape: 'Roxo',
              violet: 'Violeta',
              indigo: 'Índigo',
              blue: 'Azul',
              cyan: 'Ciano',
              teal: 'Verde-azulado',
              green: 'Verde',
              lime: 'Lima',
              yellow: 'Amarelo',
              orange: 'Laranja',
            },
          },
        },
        displayStyle: {
          label: 'Estilo de exibição',
          description: 'Define como os itens desta lista aparecem quando exibidos.',
          options: {
            text: 'Texto',
            badge: 'Badge',
          },
        },
        modals: {
          create: 'Nova lista',
          update: 'Editar lista',
          updateItem: 'Editar item',
          delete: 'Excluir lista',
        },
        name: { label: 'Nome da lista', placeholder: 'Escreva um nome' },
        key: { label: 'Chave', placeholder: 'Escreva uma chave', description: 'Identificador interno, único, em minúsculas (a-z, 0-9, _).' },
        validation: {
          keyRequired: 'Chave é obrigatória',
          keyFormat: 'Use apenas letras minúsculas, números e "_"',
          nameRequired: 'Nome é obrigatório',
          itemLabelRequired: 'Rótulo é obrigatório',
        },
        delete: {
          confirm: 'Tem certeza que deseja excluir a lista "{{name}}"? Esta ação não pode ser desfeita.',
        },
        notifications: {
          createError: 'Não foi possível criar a lista.',
          updateListError: 'Não foi possível atualizar a lista.',
          deleteError: 'Não foi possível excluir a lista.',
          updateError: 'Não foi possível atualizar o item.',
          updateItemError: 'Não foi possível atualizar o item.',
          createItemError: 'Não foi possível adicionar o item.',
          deleteItemError: 'Não foi possível remover o item.',
        },
      },

      objects: {
        description: 'Gerencie objetos compostos reutilizáveis, como "Pessoa", com campos totalmente personalizados.',
        actions: { new: 'Novo objeto', delete: 'Excluir objeto' },
        table: { empty: 'Nenhum objeto cadastrado.' },
        modals: {
          create: 'Novo objeto',
          editParts: 'Editar partes — {{name}}',
          delete: 'Excluir objeto',
        },
        name: { label: 'Nome do objeto', placeholder: 'Escreva um nome' },
        key: { label: 'Chave', placeholder: 'Escreva uma chave', description: 'Identificador interno, único, em minúsculas (a-z, 0-9, _).' },
        validation: {
          keyRequired: 'Chave é obrigatória',
          keyFormat: 'Use apenas letras minúsculas, números e "_"',
          nameRequired: 'Nome é obrigatório',
        },
        delete: {
          confirm: 'Tem certeza que deseja excluir o objeto "{{name}}"? Esta ação não pode ser desfeita.',
        },
        notifications: {
          createError: 'Não foi possível criar o objeto.',
          deleteError: 'Não foi possível excluir o objeto.',
        },
        fields: {
          table: { empty: 'Nenhum campo cadastrado.' },
          label: { placeholder: 'Escreva um rótulo' },
          key: { placeholder: 'Escreva uma chave' },
          required: { label: 'Campo obrigatório' },
          mask: { placeholder: 'Máscara (opcional), ex.: 999.999.999-99' },
        },
        parts: {
          label: 'Partes',
          width: { auto: 'Largura automática', full: 'Ocupar a linha inteira' },
          actions: { add: 'Parte', edit: 'Editar partes', save: 'Salvar objeto', reorder: 'Arrastar para reordenar' },
          empty: 'Adicione a primeira parte — por exemplo "Nome".',
          count_one: '{{count}} parte',
          count_other: '{{count}} partes',
          validation: {
            labelRequired: 'Rótulo é obrigatório',
            keyRequired: 'Chave é obrigatória',
            keyFormat: 'Use apenas letras minúsculas, números e "_"',
            labelMax: 'Use no máximo 150 caracteres',
            keyMax: 'Use no máximo 100 caracteres',
            keyDuplicated: 'Já existe uma parte com essa chave',
            internalListRequired: 'Selecione uma lista',
          },
          notifications: {
            saveSuccess: 'Partes do objeto atualizadas com sucesso.',
            saveError: 'Não foi possível salvar as partes do objeto.',
          },
        },
      },
    },
  },

  dashboard: {
    page: {
      title: 'Dashboard',
      subtitle: 'Cruze os campos de seleção e veja quantos registros há em cada combinação',
    },
    builder: {
      groupBy: 'Agrupar por',
      groupByDescription: 'Até 3 campos, na ordem da lista. O último vira as cores do gráfico; com 3 campos, o primeiro separa um gráfico por valor.',
      addField: 'Adicionar campo',
      moveUp: 'Subir',
      remove: 'Remover',
      roles: {
        groups: 'grupos',
        rows: 'linhas',
        colors: 'cores',
      },
      filters: 'Filtros',
      filterPlaceholder: 'Escolha os valores',
      clearFilters: 'Limpar',
      granularity: { label: 'Agrupar a data por', month: 'Mês', year: 'Ano' },
      filterField: 'Escolha um campo',
      addFilter: 'Adicionar filtro',
      removeFilter: 'Remover filtro',
    },
    total: 'Registros',
    chartTypes: {
      bar: 'Barras',
      column: 'Colunas',
      donut: 'Rosca',
      heatmap: 'Mapa de calor',
    },
    chart: {
      title: 'Gráfico',
      titleBy: 'Registros por {{fields}}',
      empty: 'Adicione um campo em "Agrupar por" para ver o gráfico.',
      noData: 'Nenhum registro encontrado com esses filtros.',
      emptyValue: 'Sem valor',
      others: 'Outros',
      modes: {
        count: 'Qtd.',
        percent: '%',
      },
      records_one: '{{count}} registro',
      records_other: '{{count}} registros',
      recordsWord_one: 'registro',
      recordsWord_other: 'registros',
      shareOfTotal: '{{share}} do total',
      ofTotal: 'do total',
    },
    highlights: {
      title: 'Maiores concentrações',
    },
    table: {
      title: 'Tabela cruzada',
      titlePercent: 'Tabela cruzada · % por linha',
      total: 'Total',
    },
    report: {
      open: 'Gerar relatório',
      modalTitle: 'Gerar relatório',
      formats: {
        pdf: 'PDF',
        xlsx: 'Excel',
      },
      formatDescriptions: {
        pdf: 'Abre a impressão com o gráfico, os destaques e a tabela cruzada. Escolha "Salvar como PDF" para guardar o arquivo.',
        xlsx: 'Baixa uma planilha com o resumo, a tabela cruzada e todas as combinações.',
      },
      title: 'Título',
      titlePlaceholder: 'Escreva um título',
      defaultTitle: 'Relatório de registros',
      notes: 'Observações',
      notesPlaceholder: 'Escreva as observações',
      generate: 'Gerar',
      generatedBy: 'Gerado por {{author}} em {{date}}',
      groupedBy: 'Agrupado por',
      filters: 'Filtros',
      noFilters: 'Nenhum filtro',
      count: 'Quantidade',
      share: '% do total',
      sheets: {
        overview: 'Resumo',
        crossTable: 'Tabela cruzada',
        crossTablePercent: 'Tabela cruzada (%)',
        combinations: 'Combinações',
      },
      validation: {
        titleRequired: 'Informe o título do relatório.',
      },
      notifications: {
        downloaded: 'Relatório {{filename}} baixado.',
        error: 'Não foi possível gerar o relatório.',
      },
    },
  },

  list: {
    page: {
      eyebrow: 'Registros',
      title: 'Lista',
      subtitle: 'Gerencie os registros da tabela principal',
    },
    actions: { new: 'Novo registro', export: 'Exportar' },
    filters: { column: 'Escolha uma coluna', anyPart: 'Qualquer parte', value: 'Escolha um valor', search: 'Pesquisar...', add: 'Adicionar filtro', remove: 'Remover filtro' },
    table: { empty: 'Nenhum registro encontrado.', copy: { masked: 'Com máscara', raw: 'Sem máscara', copied: 'Copiado' } },
    modals: {
      create: 'Novo registro',
      update: 'Editar registro',
      delete: 'Excluir registro',
      export: 'Exportar registros',
    },
    delete: {
      confirm: 'Tem certeza que deseja excluir este registro? Esta ação não pode ser desfeita.',
    },
    export: {
      filterApplied: 'O filtro atual abaixo será considerado na exportação.',
      filterIgnored: 'O filtro atual abaixo será ignorado — todos os registros serão exportados.',
      noFilter: 'Nenhum filtro válido está definido — todos os registros serão exportados.',
      applyFilter: 'Considerar filtro atual na exportação',
      estimatedSize: '{{rows}} registro(s) — tamanho estimado: {{size}}',
      tooLarge: 'São mais de {{max}} registros — o limite por exportação. Aplique filtros para reduzir o volume.',
      actions: {
        calculate: 'Ver tamanho estimado',
        confirm: 'Confirmar e baixar',
      },
      notifications: {
        title: 'Exportação',
        preparing: 'Gerando o arquivo da planilha...',
        success: 'Download de "{{filename}}" concluído.',
        error: 'Não foi possível gerar o arquivo de exportação.',
      },
    },
    form: {
      validation: {
        required: 'O campo "{{label}}" é obrigatório',
        mask: 'Preencha o campo "{{label}}" por completo',
      },
      objectBadge: 'Objeto',
    },
    notifications: {
      createError: 'Não foi possível criar o registro.',
      updateError: 'Não foi possível atualizar o registro.',
      deleteError: 'Não foi possível excluir o registro.',
    },
  },
} satisfies typeof enUs

export default ptBR