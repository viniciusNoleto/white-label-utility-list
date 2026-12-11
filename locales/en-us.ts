const enUS = {
  language: {
    label: 'Language',
    'pt-br': 'Português (Brasil)',
    'es-mx': 'Español (México)',
    'en-us': 'English (US)',
  },

  common: {
    actions: {
      save: 'Save',
      cancel: 'Cancel',
      close: 'Close',
      edit: 'Edit',
      delete: 'Delete',
      add: 'Add',
    },
    table: {
      emptyDefault: 'No data found',
      actionsColumn: 'Actions',
      perPage: 'Rows per page',
    },
    notifications: {
      errorTitle: 'Error',
    },
    words: {
      yes: 'Yes',
      no: 'No',
    },
    loading: 'Loading...',
  },

  errorBoundary: {
    eyebrow: 'System failure',
    title: 'Something went wrong.',
    description: 'Reload the page or contact support.',
    retry: 'Try again',
    home: 'Back to home',
    reference: 'Reference',
  },

  notFound: {
    eyebrow: 'Invalid address',
    title: 'Page not found',
    description: 'The address you opened does not exist or was moved.',
    back: 'Back to home',
  },

  home: {
    ctaPrimary: 'Sign in',
    ctaSecondary: 'Create account',
  },

  archive: {
    eyebrow: 'Records system',
    headline: 'Every record in its place.',
    description: 'Fields, columns and option lists defined by the administrators. Search with per-column filters and export to a spreadsheet.',
    facts: {
      approval: 'Access granted by an administrator',
      session: 'Session protected on the server',
      export: 'Spreadsheet export (.xlsx)',
    },
  },

  header: {
    menu: 'Menu',
    colorScheme: {
      label: 'Appearance',
      light: 'Light',
      dark: 'Dark',
      auto: 'System',
    },
    logout: 'Sign out',
  },

  footer: {
    createdBy: 'Created by',
  },

  nav: {
    list: 'List',
    users: 'Users',
    settings: 'Settings',
    recordsSection: 'Records',
    dashboard: 'Dashboard',
    analyticsSection: 'Analytics',
    adminSection: 'Administration',
  },

  auth: {
    login: {
      title: 'Sign in',
      eyebrow: 'Restricted access',
      subtitle: 'Enter your credentials to access the system',
      email: { label: 'Email', placeholder: 'Enter your email' },
      password: { label: 'Password', placeholder: 'Enter your password' },
      submit: 'Sign in',
      registerPrompt: "Don't have an account yet?",
      registerLink: 'Sign up',
      validation: {
        emailRequired: 'Email is required',
        emailInvalid: 'Invalid email',
        passwordRequired: 'Password is required',
      },
      notifications: {
        error: 'Could not sign in. Please try again.',
      },
    },
    register: {
      title: 'Create account',
      eyebrow: 'Access request',
      subtitle: 'Your account will be reviewed by an administrator',
      name: { label: 'Name', placeholder: 'Enter your name' },
      email: { label: 'Email', placeholder: 'Enter your email' },
      password: { label: 'Password', placeholder: 'Enter your password' },
      privacy: {
        label: 'I have read and accept the privacy notice',
        description: 'Your name and email are used only to control access to this system. You can ask an administrator to delete your account at any time.',
      },
      submit: 'Sign up',
      loginPrompt: 'Already have an account?',
      loginLink: 'Sign in',
      successTitle: 'Registration submitted!',
      successDescription: 'Your account is awaiting approval from an administrator. You will be able to sign in once it is approved.',
      backToLogin: 'Back to sign in',
      validation: {
        nameRequired: 'Name is required',
        emailRequired: 'Email is required',
        emailInvalid: 'Invalid email',
        passwordRequired: 'Password is required',
        passwordMin: 'Password must be at least 8 characters',
        privacyRequired: 'You must accept the privacy notice',
      },
      notifications: {
        error: 'Could not complete registration. Please try again.',
      },
    },
  },

  admin: {
    users: {
      page: {
        title: 'Users',
        subtitle: 'Accounts with access to the system and requests awaiting approval',
      },
      tabs: {
        users: 'Users',
        pending: 'Pending requests',
      },
      table: {
        empty: 'No users found.',
        pendingEmpty: 'No pending requests.',
        columns: {
          name: 'Name',
          email: 'Email',
          role: 'Role',
          createdAt: 'Joined',
          requestedAt: 'Requested on',
        },
      },
      roles: {
        admin: 'Administrator',
        user: 'User',
      },
      you: 'you',
      actions: {
        approve: 'Approve',
        reject: 'Reject',
        delete: 'Delete',
      },
      reject: {
        title: 'Reject request',
        confirm: 'Reject the access request from "{{name}}"? The request is deleted — if needed, the person can sign up again.',
      },
      delete: {
        title: 'Delete user',
        confirm: 'Permanently delete the account of "{{name}}"? Sessions end immediately and the account\'s personal data is erased. Records this person created stay in the list, without an author.',
      },
      notifications: {
        approveError: 'Could not approve the user.',
        rejectError: 'Could not reject the request.',
        deleteError: 'Could not delete the user.',
      },
    },

    settings: {
      page: {
        title: 'Settings',
        subtitle: 'Configure the fields, columns and lists of the main table',
      },
      tabs: {
        fields: 'Fields',
        columns: 'Columns',
        lists: 'Lists',
        objects: 'Objects',
      },

      fields: {
        description: 'Define the pieces of information that make up each record in the list.',
        actions: { new: 'New field' },
        table: {
          empty: 'No fields registered.',
          columns: {
            label: 'Label',
            key: 'Key',
            type: 'Type',
            required: 'Required',
            order: 'Order',
          },
        },
        types: {
          text: 'Short text',
          long_text: 'Long text',
          date: 'Date',
          select: 'Selection (list)',
          object: 'Object',
          number: 'Number',
        },
        modals: {
          create: 'New field',
          update: 'Edit field',
          delete: 'Delete field',
        },
        label: { label: 'Label', placeholder: 'Enter a label' },
        key: { label: 'Key', placeholder: 'Enter a key', description: 'Internal, unique identifier, lowercase (a-z, 0-9, _). Cannot be changed later.' },
        type: { label: 'Type' },
        required: { label: 'Required field' },
        mask: { label: 'Mask', placeholder: 'E.g.: 999.999.999-99', description: 'Optional. Use 9 for a digit, a for a letter and * for a letter or digit; other characters are fixed and are not saved.' },
        internalList: { label: 'List', placeholder: 'Choose a list' },
        object: { label: 'Object', placeholder: 'Choose an object' },
        default: {
          label: 'Default value',
          description: 'Optional. Pre-filled when a record is created and can be changed.',
          placeholder: 'Enter a default value',
          selectPlaceholder: 'Choose a default value',
          date: {
            description: 'A fixed date or a date counted from the day the record is created.',
            modes: { none: 'No default value', absolute: 'Fixed date', relative: 'Relative to the creation day' },
            date: 'Default date',
            amount: 'Amount',
            amountDescription: 'Use 0 for the creation day itself.',
            unit: 'Unit',
            units: { day: 'Days later', week: 'Weeks later', month: 'Months later' },
          },
          validation: {
            mask: 'The default value must fill the whole mask',
            date: 'Choose the default date',
            amount: 'Use a whole number from 0 to {{max}}',
          },
        },
        validation: {
          keyRequired: 'Key is required',
          keyFormat: 'Use only lowercase letters, numbers and "_"',
          labelRequired: 'Label is required',
          maskInvalid: 'The mask needs at least one editable character (9, a, A, * or #) and at most 100 characters',
        },
        delete: {
          confirm: 'Are you sure you want to delete the field "{{label}}"? Data already filled in for this field will be kept on existing records, but it will no longer appear on forms.',
        },
        notifications: {
          createError: 'Could not create the field.',
          updateError: 'Could not update the field.',
          deleteError: 'Could not delete the field.',
        },
      },

      columns: {
        description: 'Define which pieces of information appear as columns in the table, and in which order.',
        actions: { new: 'New column' },
        table: {
          empty: 'No columns registered.',
          columns: {
            label: 'Label',
            field: 'Field',
            order: 'Order',
          },
        },
        modals: {
          create: 'New column',
          update: 'Edit column',
          delete: 'Delete column',
        },
        field: { label: 'Field', placeholder: 'Choose a field' },
        subPath: { label: 'Sub-field', placeholder: 'Choose a sub-field' },
        kind: { field: 'One field', template: 'Composite (several fields)' },
        template: {
          label: 'Format',
          placeholder: 'Enter a format',
          description: 'Write the column text and use {field} or {field.subfield} where each value should appear. In the list, each referenced field can be filtered separately.',
          insert: { label: 'Insert field', placeholder: 'Choose a field to insert into the format' },
        },
        label: { label: 'Column label', placeholder: 'Enter a label' },
        validation: {
          fieldRequired: 'Field is required',
          templateRequired: 'Format is required',
          templateMax: 'Format can have at most {{max}} characters',
          templateNoFields: 'Use at least one field, such as {field} or {field.subfield}',
          labelRequired: 'Label is required',
        },
        delete: {
          confirm: 'Are you sure you want to delete the column "{{label}}"? It will no longer appear in the table.',
        },
        notifications: {
          createError: 'Could not create the column.',
          updateError: 'Could not update the column.',
          deleteError: 'Could not delete the column.',
        },
      },

      lists: {
        description: 'Manage option lists, such as the names available for "Requester".',
        actions: { new: 'New list', edit: 'Edit', delete: 'Delete list' },
        table: { empty: 'No lists registered.' },
        item: {
          label: 'New item',
          placeholder: 'Enter a name',
          empty: 'No items in this list.',
          count_one: '{{count}} item',
          count_other: '{{count}} items',
          color: {
            label: 'Color',
            placeholder: 'Choose a color',
            options: {
              gray: 'Gray',
              red: 'Red',
              pink: 'Pink',
              grape: 'Grape',
              violet: 'Violet',
              indigo: 'Indigo',
              blue: 'Blue',
              cyan: 'Cyan',
              teal: 'Teal',
              green: 'Green',
              lime: 'Lime',
              yellow: 'Yellow',
              orange: 'Orange',
            },
          },
        },
        displayStyle: {
          label: 'Display style',
          description: 'Defines how this list\'s items appear when shown.',
          options: {
            text: 'Text',
            badge: 'Badge',
          },
        },
        modals: {
          create: 'New list',
          update: 'Edit list',
          updateItem: 'Edit item',
          delete: 'Delete list',
        },
        name: { label: 'List name', placeholder: 'Enter a name' },
        key: { label: 'Key', placeholder: 'Enter a key', description: 'Internal, unique identifier, lowercase (a-z, 0-9, _).' },
        validation: {
          keyRequired: 'Key is required',
          keyFormat: 'Use only lowercase letters, numbers and "_"',
          nameRequired: 'Name is required',
          itemLabelRequired: 'Label is required',
        },
        delete: {
          confirm: 'Are you sure you want to delete the list "{{name}}"? This action cannot be undone.',
        },
        notifications: {
          createError: 'Could not create the list.',
          updateListError: 'Could not update the list.',
          deleteError: 'Could not delete the list.',
          updateError: 'Could not update the item.',
          updateItemError: 'Could not update the item.',
          createItemError: 'Could not add the item.',
          deleteItemError: 'Could not remove the item.',
        },
      },

      objects: {
        description: 'Manage reusable composite objects, such as "Person", with fully custom fields.',
        actions: { new: 'New object', delete: 'Delete object' },
        table: { empty: 'No objects registered.' },
        modals: {
          create: 'New object',
          editParts: 'Edit parts — {{name}}',
          delete: 'Delete object',
        },
        name: { label: 'Object name', placeholder: 'Enter a name' },
        key: { label: 'Key', placeholder: 'Enter a key', description: 'Internal, unique identifier, lowercase (a-z, 0-9, _).' },
        validation: {
          keyRequired: 'Key is required',
          keyFormat: 'Use only lowercase letters, numbers and "_"',
          nameRequired: 'Name is required',
        },
        delete: {
          confirm: 'Are you sure you want to delete the object "{{name}}"? This action cannot be undone.',
        },
        notifications: {
          createError: 'Could not create the object.',
          deleteError: 'Could not delete the object.',
        },
        fields: {
          table: { empty: 'No fields registered.' },
          label: { placeholder: 'Enter a label' },
          key: { placeholder: 'Enter a key' },
          required: { label: 'Required field' },
          mask: { placeholder: 'Mask (optional), e.g.: 999.999.999-99' },
        },
        parts: {
          label: 'Parts',
          width: { auto: 'Automatic width', full: 'Take the full row' },
          actions: { add: 'Part', edit: 'Edit parts', save: 'Save object', reorder: 'Drag to reorder' },
          empty: 'Add the first part — e.g. "Name".',
          count_one: '{{count}} part',
          count_other: '{{count}} parts',
          validation: {
            labelRequired: 'Label is required',
            keyRequired: 'Key is required',
            keyFormat: 'Use only lowercase letters, numbers and "_"',
            labelMax: 'Use at most 150 characters',
            keyMax: 'Use at most 100 characters',
            keyDuplicated: 'A part with this key already exists',
            internalListRequired: 'Select a list',
          },
          notifications: {
            saveSuccess: 'Object parts updated successfully.',
            saveError: 'Could not save the object parts.',
          },
        },
      },
    },
  },

  dashboard: {
    page: {
      title: 'Dashboard',
      subtitle: 'Cross the select fields and see how many records fall in each combination',
    },
    builder: {
      groupBy: 'Group by',
      groupByDescription: 'Up to 3 fields, in list order. The last one sets the chart colors; with 3 fields, the first one splits a chart per value.',
      addField: 'Add field',
      moveUp: 'Move up',
      remove: 'Remove',
      roles: {
        groups: 'groups',
        rows: 'rows',
        colors: 'colors',
      },
      filters: 'Filters',
      filterPlaceholder: 'Choose the values',
      clearFilters: 'Clear',
      granularity: { label: 'Group the date by', month: 'Month', year: 'Year' },
      filterField: 'Choose a field',
      addFilter: 'Add filter',
      removeFilter: 'Remove filter',
    },
    total: 'Records',
    chartTypes: {
      bar: 'Bars',
      column: 'Columns',
      donut: 'Donut',
      heatmap: 'Heatmap',
    },
    chart: {
      title: 'Chart',
      titleBy: 'Records by {{fields}}',
      empty: 'Add a field in "Group by" to see the chart.',
      noData: 'No records found with these filters.',
      emptyValue: 'No value',
      others: 'Others',
      modes: {
        count: 'Qty.',
        percent: '%',
      },
      records_one: '{{count}} record',
      records_other: '{{count}} records',
      recordsWord_one: 'record',
      recordsWord_other: 'records',
      shareOfTotal: '{{share}} of total',
      ofTotal: 'of total',
    },
    highlights: {
      title: 'Largest concentrations',
    },
    table: {
      title: 'Cross table',
      titlePercent: 'Cross table · % by row',
      total: 'Total',
    },
    report: {
      open: 'Generate report',
      modalTitle: 'Generate report',
      formats: {
        pdf: 'PDF',
        xlsx: 'Excel',
      },
      formatDescriptions: {
        pdf: 'Opens the print dialog with the chart, highlights and cross table. Choose "Save as PDF" to keep the file.',
        xlsx: 'Downloads a spreadsheet with the overview, the cross table and every combination.',
      },
      title: 'Title',
      titlePlaceholder: 'Enter a title',
      defaultTitle: 'Records report',
      notes: 'Notes',
      notesPlaceholder: 'Enter the notes',
      generate: 'Generate',
      generatedBy: 'Generated by {{author}} on {{date}}',
      groupedBy: 'Grouped by',
      filters: 'Filters',
      noFilters: 'No filters',
      count: 'Count',
      share: '% of total',
      sheets: {
        overview: 'Overview',
        crossTable: 'Cross table',
        crossTablePercent: 'Cross table (%)',
        combinations: 'Combinations',
      },
      validation: {
        titleRequired: 'Enter the report title.',
      },
      notifications: {
        downloaded: 'Report {{filename}} downloaded.',
        error: 'The report could not be generated.',
      },
    },
  },

  list: {
    page: {
      eyebrow: 'Records',
      title: 'List',
      subtitle: 'Manage the records of the main table',
    },
    actions: { new: 'New record', export: 'Export' },
    filters: { column: 'Choose a column', anyPart: 'Any part', value: 'Choose a value', search: 'Search...', add: 'Add filter', remove: 'Remove filter' },
    table: { empty: 'No records found.', copy: { masked: 'With mask', raw: 'Without mask', copied: 'Copied' } },
    modals: {
      create: 'New record',
      update: 'Edit record',
      delete: 'Delete record',
      export: 'Export records',
    },
    delete: {
      confirm: 'Are you sure you want to delete this record? This action cannot be undone.',
    },
    export: {
      filterApplied: 'The current filter below will be considered in the export.',
      filterIgnored: 'The current filter below will be ignored — all records will be exported.',
      noFilter: 'No valid filter is set — all records will be exported.',
      applyFilter: 'Apply current filter to the export',
      estimatedSize: '{{rows}} record(s) — estimated size: {{size}}',
      tooLarge: 'That is more than {{max}} records, the per-export limit. Apply filters to reduce it.',
      actions: {
        calculate: 'Check estimated size',
        confirm: 'Confirm and download',
      },
      notifications: {
        title: 'Export',
        preparing: 'Generating the spreadsheet file...',
        success: 'Download of "{{filename}}" completed.',
        error: 'Could not generate the export file.',
      },
    },
    form: {
      validation: {
        required: 'The field "{{label}}" is required',
        mask: 'Fill in the field "{{label}}" completely',
      },
      objectBadge: 'Object',
    },
    notifications: {
      createError: 'Could not create the record.',
      updateError: 'Could not update the record.',
      deleteError: 'Could not delete the record.',
    },
  },
}

export default enUS