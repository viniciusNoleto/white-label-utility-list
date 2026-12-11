import type enUs from './en-us'

const esMX = {
  language: {
    label: 'Idioma',
    'pt-br': 'Português (Brasil)',
    'es-mx': 'Español (México)',
    'en-us': 'English (US)',
  },

  common: {
    actions: {
      save: 'Guardar',
      cancel: 'Cancelar',
      close: 'Cerrar',
      edit: 'Editar',
      delete: 'Eliminar',
      add: 'Agregar',
    },
    table: {
      emptyDefault: 'No se encontraron datos',
      actionsColumn: 'Acciones',
      perPage: 'Registros por página',
    },
    notifications: {
      errorTitle: 'Error',
    },
    words: {
      yes: 'Sí',
      no: 'No',
    },
    loading: 'Cargando...',
  },

  errorBoundary: {
    eyebrow: 'Falla del sistema',
    title: 'Algo salió mal.',
    description: 'Recarga la página o contacta al soporte.',
    retry: 'Intentar de nuevo',
    home: 'Volver al inicio',
    reference: 'Referencia',
  },

  notFound: {
    eyebrow: 'Dirección inválida',
    title: 'Página no encontrada',
    description: 'La dirección que abriste no existe o fue movida.',
    back: 'Volver al inicio',
  },

  home: {
    ctaPrimary: 'Iniciar sesión',
    ctaSecondary: 'Crear cuenta',
  },

  archive: {
    eyebrow: 'Sistema de registros',
    headline: 'Cada registro en su lugar.',
    description: 'Campos, columnas y listas de opciones definidos por la administración. Consulta con filtros por columna y exportación a hoja de cálculo.',
    facts: {
      approval: 'Acceso autorizado por un administrador',
      session: 'Sesión protegida en el servidor',
      export: 'Exportación a hoja de cálculo (.xlsx)',
    },
  },

  header: {
    menu: 'Menú',
    colorScheme: {
      label: 'Apariencia',
      light: 'Claro',
      dark: 'Oscuro',
      auto: 'Sistema',
    },
    logout: 'Cerrar sesión',
  },

  footer: {
    createdBy: 'Creado por',
  },

  nav: {
    list: 'Lista',
    users: 'Usuarios',
    settings: 'Configuración',
    recordsSection: 'Registros',
    dashboard: 'Panel',
    analyticsSection: 'Análisis',
    adminSection: 'Administración',
  },

  auth: {
    login: {
      title: 'Iniciar sesión',
      eyebrow: 'Acceso restringido',
      subtitle: 'Ingresa tus credenciales para acceder al sistema',
      email: { label: 'Correo electrónico', placeholder: 'Escribe tu correo electrónico' },
      password: { label: 'Contraseña', placeholder: 'Escribe tu contraseña' },
      submit: 'Iniciar sesión',
      registerPrompt: '¿Aún no tienes una cuenta?',
      registerLink: 'Regístrate',
      validation: {
        emailRequired: 'El correo electrónico es obligatorio',
        emailInvalid: 'Correo electrónico inválido',
        passwordRequired: 'La contraseña es obligatoria',
      },
      notifications: {
        error: 'No se pudo iniciar sesión. Inténtalo de nuevo.',
      },
    },
    register: {
      title: 'Crear cuenta',
      eyebrow: 'Solicitud de acceso',
      subtitle: 'Tu cuenta será revisada por un administrador',
      name: { label: 'Nombre', placeholder: 'Escribe tu nombre' },
      email: { label: 'Correo electrónico', placeholder: 'Escribe tu correo electrónico' },
      password: { label: 'Contraseña', placeholder: 'Escribe tu contraseña' },
      privacy: {
        label: 'Leí y acepto el aviso de privacidad',
        description: 'Tu nombre y correo se usan solo para controlar el acceso a este sistema. Puedes pedir la eliminación de tu cuenta a un administrador en cualquier momento.',
      },
      submit: 'Registrarme',
      loginPrompt: '¿Ya tienes una cuenta?',
      loginLink: 'Iniciar sesión',
      successTitle: '¡Registro enviado!',
      successDescription: 'Tu cuenta está esperando la aprobación de un administrador. Podrás iniciar sesión en cuanto sea aprobada.',
      backToLogin: 'Volver al inicio de sesión',
      validation: {
        nameRequired: 'El nombre es obligatorio',
        emailRequired: 'El correo electrónico es obligatorio',
        emailInvalid: 'Correo electrónico inválido',
        passwordRequired: 'La contraseña es obligatoria',
        passwordMin: 'La contraseña debe tener al menos 8 caracteres',
        privacyRequired: 'Debes aceptar el aviso de privacidad',
      },
      notifications: {
        error: 'No se pudo completar el registro. Inténtalo de nuevo.',
      },
    },
  },

  admin: {
    users: {
      page: {
        title: 'Usuarios',
        subtitle: 'Cuentas con acceso al sistema y solicitudes en espera de aprobación',
      },
      tabs: {
        users: 'Usuarios',
        pending: 'Solicitudes pendientes',
      },
      table: {
        empty: 'No se encontraron usuarios.',
        pendingEmpty: 'No hay solicitudes pendientes.',
        columns: {
          name: 'Nombre',
          email: 'Correo',
          role: 'Perfil',
          createdAt: 'Registro',
          requestedAt: 'Solicitado el',
        },
      },
      roles: {
        admin: 'Administrador',
        user: 'Usuario',
      },
      you: 'tú',
      actions: {
        approve: 'Aprobar',
        reject: 'Rechazar',
        delete: 'Eliminar',
      },
      reject: {
        title: 'Rechazar solicitud',
        confirm: '¿Rechazar la solicitud de acceso de "{{name}}"? La solicitud se elimina — si es necesario, la persona puede registrarse de nuevo.',
      },
      delete: {
        title: 'Eliminar usuario',
        confirm: '¿Eliminar definitivamente la cuenta de "{{name}}"? Las sesiones se cierran de inmediato y los datos personales de la cuenta se borran. Los registros que esta persona creó permanecen en la lista, sin autor.',
      },
      notifications: {
        approveError: 'No se pudo aprobar al usuario.',
        rejectError: 'No se pudo rechazar la solicitud.',
        deleteError: 'No se pudo eliminar al usuario.',
      },
    },

    settings: {
      page: {
        title: 'Configuración',
        subtitle: 'Configura los campos, columnas y listas de la tabla principal',
      },
      tabs: {
        fields: 'Campos',
        columns: 'Columnas',
        lists: 'Listas',
        objects: 'Objetos',
      },

      fields: {
        description: 'Define la información que compone cada registro de la lista.',
        actions: { new: 'Nuevo campo' },
        table: {
          empty: 'No hay campos registrados.',
          columns: {
            label: 'Etiqueta',
            key: 'Clave',
            type: 'Tipo',
            required: 'Obligatorio',
            order: 'Orden',
          },
        },
        types: {
          text: 'Texto corto',
          long_text: 'Texto largo',
          date: 'Fecha',
          select: 'Selección (lista)',
          object: 'Objeto',
          number: 'Número',
        },
        modals: {
          create: 'Nuevo campo',
          update: 'Editar campo',
          delete: 'Eliminar campo',
        },
        label: { label: 'Etiqueta', placeholder: 'Escribe una etiqueta' },
        key: { label: 'Clave', placeholder: 'Escribe una clave', description: 'Identificador interno, único, en minúsculas (a-z, 0-9, _). No se puede cambiar después.' },
        type: { label: 'Tipo' },
        required: { label: 'Campo obligatorio' },
        mask: { label: 'Máscara', placeholder: 'Ej.: 999.999.999-99', description: 'Opcional. Usa 9 para dígito, a para letra y * para letra o dígito; los demás caracteres son fijos y no se guardan.' },
        internalList: { label: 'Lista', placeholder: 'Elige una lista' },
        object: { label: 'Objeto', placeholder: 'Elige un objeto' },
        default: {
          label: 'Valor predeterminado',
          description: 'Opcional. Ya viene lleno al crear un registro y se puede cambiar.',
          placeholder: 'Escribe un valor predeterminado',
          selectPlaceholder: 'Elige un valor predeterminado',
          date: {
            description: 'Una fecha fija o una fecha contada a partir del día en que se crea el registro.',
            modes: { none: 'Sin valor predeterminado', absolute: 'Fecha fija', relative: 'Relativa al día de creación' },
            date: 'Fecha predeterminada',
            amount: 'Cantidad',
            amountDescription: 'Usa 0 para el mismo día de creación.',
            unit: 'Unidad',
            units: { day: 'Días después', week: 'Semanas después', month: 'Meses después' },
          },
          validation: {
            mask: 'El valor predeterminado debe seguir la máscara por completo',
            date: 'Elige la fecha predeterminada',
            amount: 'Usa un número entero de 0 a {{max}}',
          },
        },
        validation: {
          keyRequired: 'La clave es obligatoria',
          keyFormat: 'Usa solo letras minúsculas, números y "_"',
          labelRequired: 'La etiqueta es obligatoria',
          maskInvalid: 'La máscara necesita al menos un carácter editable (9, a, A, * o #) y como máximo 100 caracteres',
        },
        delete: {
          confirm: '¿Seguro que deseas eliminar el campo "{{label}}"? Los datos ya completados de este campo se conservarán en los registros existentes, pero dejará de aparecer en los formularios.',
        },
        notifications: {
          createError: 'No se pudo crear el campo.',
          updateError: 'No se pudo actualizar el campo.',
          deleteError: 'No se pudo eliminar el campo.',
        },
      },

      columns: {
        description: 'Define qué información aparece como columna en la tabla y en qué orden.',
        actions: { new: 'Nueva columna' },
        table: {
          empty: 'No hay columnas registradas.',
          columns: {
            label: 'Etiqueta',
            field: 'Campo',
            order: 'Orden',
          },
        },
        modals: {
          create: 'Nueva columna',
          update: 'Editar columna',
          delete: 'Eliminar columna',
        },
        field: { label: 'Campo', placeholder: 'Elige un campo' },
        subPath: { label: 'Subcampo', placeholder: 'Elige un subcampo' },
        kind: { field: 'Un campo', template: 'Compuesta (varios campos)' },
        template: {
          label: 'Formato',
          placeholder: 'Escribe un formato',
          description: 'Escribe el texto de la columna y usa {campo} o {campo.subcampo} donde debe aparecer cada valor. En la lista, cada campo citado se puede filtrar por separado.',
          insert: { label: 'Insertar campo', placeholder: 'Elige un campo para insertar en el formato' },
        },
        label: { label: 'Etiqueta de la columna', placeholder: 'Escribe una etiqueta' },
        validation: {
          fieldRequired: 'El campo es obligatorio',
          templateRequired: 'El formato es obligatorio',
          templateMax: 'El formato puede tener como máximo {{max}} caracteres',
          templateNoFields: 'Usa al menos un campo, como {campo} o {campo.subcampo}',
          labelRequired: 'La etiqueta es obligatoria',
        },
        delete: {
          confirm: '¿Seguro que deseas eliminar la columna "{{label}}"? Dejará de aparecer en la tabla.',
        },
        notifications: {
          createError: 'No se pudo crear la columna.',
          updateError: 'No se pudo actualizar la columna.',
          deleteError: 'No se pudo eliminar la columna.',
        },
      },

      lists: {
        description: 'Gestiona listas de opciones, como los nombres disponibles para "Responsable".',
        actions: { new: 'Nueva lista', edit: 'Editar', delete: 'Eliminar lista' },
        table: { empty: 'No hay listas registradas.' },
        item: {
          label: 'Nuevo elemento',
          placeholder: 'Escribe un nombre',
          empty: 'No hay elementos en esta lista.',
          count_one: '{{count}} elemento',
          count_other: '{{count}} elementos',
          color: {
            label: 'Color',
            placeholder: 'Elige un color',
            options: {
              gray: 'Gris',
              red: 'Rojo',
              pink: 'Rosa',
              grape: 'Morado',
              violet: 'Violeta',
              indigo: 'Índigo',
              blue: 'Azul',
              cyan: 'Cian',
              teal: 'Verde azulado',
              green: 'Verde',
              lime: 'Lima',
              yellow: 'Amarillo',
              orange: 'Naranja',
            },
          },
        },
        displayStyle: {
          label: 'Estilo de visualización',
          description: 'Define cómo aparecen los elementos de esta lista cuando se muestran.',
          options: {
            text: 'Texto',
            badge: 'Badge',
          },
        },
        modals: {
          create: 'Nueva lista',
          update: 'Editar lista',
          updateItem: 'Editar elemento',
          delete: 'Eliminar lista',
        },
        name: { label: 'Nombre de la lista', placeholder: 'Escribe un nombre' },
        key: { label: 'Clave', placeholder: 'Escribe una clave', description: 'Identificador interno, único, en minúsculas (a-z, 0-9, _).' },
        validation: {
          keyRequired: 'La clave es obligatoria',
          keyFormat: 'Usa solo letras minúsculas, números y "_"',
          nameRequired: 'El nombre es obligatorio',
          itemLabelRequired: 'La etiqueta es obligatoria',
        },
        delete: {
          confirm: '¿Seguro que deseas eliminar la lista "{{name}}"? Esta acción no se puede deshacer.',
        },
        notifications: {
          createError: 'No se pudo crear la lista.',
          updateListError: 'No se pudo actualizar la lista.',
          deleteError: 'No se pudo eliminar la lista.',
          updateError: 'No se pudo actualizar el elemento.',
          updateItemError: 'No se pudo actualizar el elemento.',
          createItemError: 'No se pudo agregar el elemento.',
          deleteItemError: 'No se pudo eliminar el elemento.',
        },
      },

      objects: {
        description: 'Gestiona objetos compuestos reutilizables, como "Persona", con campos totalmente personalizados.',
        actions: { new: 'Nuevo objeto', delete: 'Eliminar objeto' },
        table: { empty: 'No hay objetos registrados.' },
        modals: {
          create: 'Nuevo objeto',
          editParts: 'Editar partes — {{name}}',
          delete: 'Eliminar objeto',
        },
        name: { label: 'Nombre del objeto', placeholder: 'Escribe un nombre' },
        key: { label: 'Clave', placeholder: 'Escribe una clave', description: 'Identificador interno, único, en minúsculas (a-z, 0-9, _).' },
        validation: {
          keyRequired: 'La clave es obligatoria',
          keyFormat: 'Usa solo letras minúsculas, números y "_"',
          nameRequired: 'El nombre es obligatorio',
        },
        delete: {
          confirm: '¿Seguro que deseas eliminar el objeto "{{name}}"? Esta acción no se puede deshacer.',
        },
        notifications: {
          createError: 'No se pudo crear el objeto.',
          deleteError: 'No se pudo eliminar el objeto.',
        },
        fields: {
          table: { empty: 'No hay campos registrados.' },
          label: { placeholder: 'Escribe una etiqueta' },
          key: { placeholder: 'Escribe una clave' },
          required: { label: 'Campo obligatorio' },
          mask: { placeholder: 'Máscara (opcional), ej.: 999.999.999-99' },
        },
        parts: {
          label: 'Partes',
          width: { auto: 'Ancho automático', full: 'Ocupar toda la fila' },
          actions: { add: 'Parte', edit: 'Editar partes', save: 'Guardar objeto', reorder: 'Arrastrar para reordenar' },
          empty: 'Agrega la primera parte — por ejemplo "Nombre".',
          count_one: '{{count}} parte',
          count_other: '{{count}} partes',
          validation: {
            labelRequired: 'La etiqueta es obligatoria',
            keyRequired: 'La clave es obligatoria',
            keyFormat: 'Usa solo letras minúsculas, números y "_"',
            labelMax: 'Usa como máximo 150 caracteres',
            keyMax: 'Usa como máximo 100 caracteres',
            keyDuplicated: 'Ya existe una parte con esa clave',
            internalListRequired: 'Selecciona una lista',
          },
          notifications: {
            saveSuccess: 'Partes del objeto actualizadas con éxito.',
            saveError: 'No se pudieron guardar las partes del objeto.',
          },
        },
      },
    },
  },

  dashboard: {
    page: {
      title: 'Panel',
      subtitle: 'Cruza los campos de selección y ve cuántos registros hay en cada combinación',
    },
    builder: {
      groupBy: 'Agrupar por',
      groupByDescription: 'Hasta 3 campos, en el orden de la lista. El último define los colores del gráfico; con 3 campos, el primero separa un gráfico por valor.',
      addField: 'Agregar campo',
      moveUp: 'Subir',
      remove: 'Quitar',
      roles: {
        groups: 'grupos',
        rows: 'filas',
        colors: 'colores',
      },
      filters: 'Filtros',
      filterPlaceholder: 'Elige los valores',
      clearFilters: 'Limpiar',
      granularity: { label: 'Agrupar la fecha por', month: 'Mes', year: 'Año' },
      filterField: 'Elige un campo',
      addFilter: 'Agregar filtro',
      removeFilter: 'Quitar filtro',
    },
    total: 'Registros',
    chartTypes: {
      bar: 'Barras',
      column: 'Columnas',
      donut: 'Dona',
      heatmap: 'Mapa de calor',
    },
    chart: {
      title: 'Gráfico',
      titleBy: 'Registros por {{fields}}',
      empty: 'Agrega un campo en "Agrupar por" para ver el gráfico.',
      noData: 'No se encontraron registros con estos filtros.',
      emptyValue: 'Sin valor',
      others: 'Otros',
      modes: {
        count: 'Cant.',
        percent: '%',
      },
      records_one: '{{count}} registro',
      records_other: '{{count}} registros',
      recordsWord_one: 'registro',
      recordsWord_other: 'registros',
      shareOfTotal: '{{share}} del total',
      ofTotal: 'del total',
    },
    highlights: {
      title: 'Mayores concentraciones',
    },
    table: {
      title: 'Tabla cruzada',
      titlePercent: 'Tabla cruzada · % por fila',
      total: 'Total',
    },
    report: {
      open: 'Generar informe',
      modalTitle: 'Generar informe',
      formats: {
        pdf: 'PDF',
        xlsx: 'Excel',
      },
      formatDescriptions: {
        pdf: 'Abre la impresión con el gráfico, los destacados y la tabla cruzada. Elige "Guardar como PDF" para conservar el archivo.',
        xlsx: 'Descarga una hoja de cálculo con el resumen, la tabla cruzada y todas las combinaciones.',
      },
      title: 'Título',
      titlePlaceholder: 'Escribe un título',
      defaultTitle: 'Informe de registros',
      notes: 'Observaciones',
      notesPlaceholder: 'Escribe las observaciones',
      generate: 'Generar',
      generatedBy: 'Generado por {{author}} el {{date}}',
      groupedBy: 'Agrupado por',
      filters: 'Filtros',
      noFilters: 'Ningún filtro',
      count: 'Cantidad',
      share: '% del total',
      sheets: {
        overview: 'Resumen',
        crossTable: 'Tabla cruzada',
        crossTablePercent: 'Tabla cruzada (%)',
        combinations: 'Combinaciones',
      },
      validation: {
        titleRequired: 'Indica el título del informe.',
      },
      notifications: {
        downloaded: 'Informe {{filename}} descargado.',
        error: 'No fue posible generar el informe.',
      },
    },
  },

  list: {
    page: {
      eyebrow: 'Registros',
      title: 'Lista',
      subtitle: 'Gestiona los registros de la tabla principal',
    },
    actions: { new: 'Nuevo registro', export: 'Exportar' },
    filters: { column: 'Elige una columna', anyPart: 'Cualquier parte', value: 'Elige un valor', search: 'Buscar...', add: 'Agregar filtro', remove: 'Quitar filtro' },
    table: { empty: 'No se encontraron registros.', copy: { masked: 'Con máscara', raw: 'Sin máscara', copied: 'Copiado' } },
    modals: {
      create: 'Nuevo registro',
      update: 'Editar registro',
      delete: 'Eliminar registro',
      export: 'Exportar registros',
    },
    delete: {
      confirm: '¿Seguro que deseas eliminar este registro? Esta acción no se puede deshacer.',
    },
    export: {
      filterApplied: 'El filtro actual a continuación será considerado en la exportación.',
      filterIgnored: 'El filtro actual a continuación será ignorado — se exportarán todos los registros.',
      noFilter: 'No hay ningún filtro válido definido — se exportarán todos los registros.',
      applyFilter: 'Aplicar filtro actual a la exportación',
      estimatedSize: '{{rows}} registro(s) — tamaño estimado: {{size}}',
      tooLarge: 'Son más de {{max}} registros, el límite por exportación. Aplica filtros para reducir el volumen.',
      actions: {
        calculate: 'Ver tamaño estimado',
        confirm: 'Confirmar y descargar',
      },
      notifications: {
        title: 'Exportación',
        preparing: 'Generando el archivo de la hoja de cálculo...',
        success: 'Descarga de "{{filename}}" completada.',
        error: 'No se pudo generar el archivo de exportación.',
      },
    },
    form: {
      validation: {
        required: 'El campo "{{label}}" es obligatorio',
        mask: 'Completa el campo "{{label}}"',
      },
      objectBadge: 'Objeto',
    },
    notifications: {
      createError: 'No se pudo crear el registro.',
      updateError: 'No se pudo actualizar el registro.',
      deleteError: 'No se pudo eliminar el registro.',
    },
  },
} satisfies typeof enUs

export default esMX