# Padrões de JSX/TSX

Arquivos de componente são sempre `.tsx`.

## Formatação

1. **Mais de um atributo → um por linha**, com `>`/`/>` em linha própria. Um único atributo pode ficar na mesma linha.
2. **Texto em linha própria**, nunca colado na tag de abertura/fechamento.
3. **Linha em branco entre irmãos**; nunca logo após abrir ou antes de fechar o pai.

```tsx
<div className="flex flex-col gap-4">
  <h2>
    {t('admin.users.title')}
  </h2>

  <FormButton
    type="submit"
    loading={isPending}
  >
    {t('common.actions.save')}
  </FormButton>
</div>
```

## Textos (i18n)

- Nenhum texto de interface fixo no JSX/logic: use `t('chave')` (`useTranslation` de `react-i18next`).
- Chave nova vai nos três arquivos de `locales/` (`pt-br.ts`, `es-mx.ts`, `en-us.ts`), na mesma estrutura.
- Mensagens vindas da API: `resolveApiMessage(message, i18n.language)`.

### Placeholders

Placeholder é uma instrução genérica de ação + nome do campo, nunca um exemplo:

| Tipo de campo | pt-br | es-mx | en-us |
|---|---|---|---|
| Texto (input, textarea) | `Escreva um rótulo` | `Escribe una etiqueta` | `Enter a label` |
| Seleção (select, multiselect) | `Escolha um campo` | `Elige un campo` | `Choose a field` |

- Nunca cite dados, chaves, campos ou entidades do sistema (`paciente`, `cidade`, `{paciente.rua}`...). O sistema é white-label: o placeholder vale para qualquer cliente.
- Sintaxe ou formato a explicar vai no `description`, com nomes genéricos (`{campo}`, `{campo.subcampo}`), não no placeholder.
- Exceção: o campo de máscara mantém um exemplo no placeholder (`Ex.: 999.999.999-99` / `Ej.:` / `E.g.:`), porque é um padrão de tokens e não um dado do sistema.

```ts
// ❌
template: { placeholder: 'Ex.: {paciente.cidade}: {paciente.bairro}' }

// ✅
template: {
  placeholder: 'Escreva um formato',
  description: 'Use {campo} ou {campo.subcampo} onde cada valor deve aparecer.',
}
```

## Renderização condicional e listas

Use `UtilsIf` / `UtilsFor` em vez de `&&`, ternário de JSX e `.map()` (`components-utils.md`).
