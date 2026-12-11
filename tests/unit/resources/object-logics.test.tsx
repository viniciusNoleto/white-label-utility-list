import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useEffect } from 'react';
import { act, renderHook, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { I18nextProvider } from 'react-i18next';
import i18n from '@/libs/i18n';
import userEvent from '@testing-library/user-event';
import { notifications } from '@mantine/notifications';
import { renderWithProviders } from '../test-utils';
import { apiError, apiOk } from './logic-helpers';
import { useCreateObjectLogicData, CreateObjectLogicComponent } from '@/src/resources/object/logics/CreateObject';
import { useDeleteObjectLogicData, DeleteObjectLogicComponent } from '@/src/resources/object/logics/DeleteObject';
import { useUpdateObjectPartsLogicData, UpdateObjectPartsLogicComponent } from '@/src/resources/object/logics/UpdateObjectParts';
import { createEmptyObjectPart, objectFieldsToPartDrafts, useObjectPartsValidatedFormState } from '@/src/resources/object/logics/ObjectPartsEditor';
import { createObjectService } from '@/src/resources/object/services/createObject';
import { syncObjectFieldsService } from '@/src/resources/object/services/syncObjectFields';
import { deleteObjectService } from '@/src/resources/object/services/deleteObject';

vi.mock('@mantine/notifications', () => ({ notifications: { show: vi.fn() } }));
vi.mock('@/src/resources/object/services/createObject', () => ({ createObjectService: vi.fn() }));
vi.mock('@/src/resources/object/services/syncObjectFields', () => ({ syncObjectFieldsService: vi.fn() }));
vi.mock('@/src/resources/object/services/deleteObject', () => ({ deleteObjectService: vi.fn() }));

const internalLists = [{ id: 10, key: 'setores', name: 'Setores', display_style: 'text', items: [] }] as any[];

const object = {
  id: 20,
  key: 'pessoa',
  name: 'Pessoa',
  fields: [
    { id: 2, key: 'email', label: 'E-mail', type: 'text', required: false, full_width: false, mask: null, position: 1, internal_list_id: null },
    { id: 1, key: 'nome', label: 'Nome', type: 'text', required: true, full_width: false, mask: null, position: 0, internal_list_id: null },
    { id: 3, key: 'cargo', label: 'Cargo', type: 'text', required: false, full_width: false, mask: null, position: 2, internal_list_id: null },
  ],
} as any;


function CreateHarness({ onSuccess }: { onSuccess: () => void }) {
  const logicData = useCreateObjectLogicData({ onSuccess });

  useEffect(() => {
    logicData.createObjectReset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <CreateObjectLogicComponent
      logicData={logicData}
      internalLists={internalLists}
      onCancel={() => {}}
    />
  );
}

function UpdatePartsHarness({ onSuccess }: { onSuccess: () => void }) {
  const logicData = useUpdateObjectPartsLogicData({ object, onSuccess });

  useEffect(() => {
    logicData.updateObjectPartsReset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <UpdateObjectPartsLogicComponent
      logicData={logicData}
      internalLists={internalLists}
      onCancel={() => {}}
    />
  );
}

function DeleteHarness({ onSuccess, onCancel }: { onSuccess: () => void; onCancel: () => void }) {
  const logicData = useDeleteObjectLogicData({ objectId: 20, onSuccess });

  return (
    <DeleteObjectLogicComponent
      logicData={logicData}
      objectName="Pessoa"
      onCancel={onCancel}
    />
  );
}

function partInputs() {
  return {
    labels: screen.queryAllByPlaceholderText('Escreva um rótulo'),
    keys: screen.queryAllByPlaceholderText('Escreva uma chave').filter(input => !(input as HTMLInputElement).labels?.length),
  };
}

describe('ObjectPartsEditor helpers', () => {
  it('createEmptyObjectPart returns unique drafts', () => {
    const a = createEmptyObjectPart();
    const b = createEmptyObjectPart();

    expect(a.localId).not.toBe(b.localId);
    expect(a).toMatchObject({ id: null, key: '', label: '', type: 'text', required: false, full_width: false, internal_list_id: null });
  });

  it('objectFieldsToPartDrafts sorts by position', () => {
    expect(objectFieldsToPartDrafts(object.fields).map(part => part.key)).toEqual(['nome', 'email', 'cargo']);
  });

  it('useObjectPartsValidatedFormState validates each part with the same rules as the API', async () => {
    const wrapper = ({ children }: { children: ReactNode }) => <I18nextProvider i18n={i18n}>{children}</I18nextProvider>;
    const { result } = renderHook(() => useObjectPartsValidatedFormState(), { wrapper });
    const base = { ...createEmptyObjectPart(), label: 'Nome', key: 'nome' };

    async function errorsFor(parts: typeof base[]) {
      act(() => result.current.setState({ parts }));
      let valid = false;
      await act(async () => {
        valid = await result.current.validate();
      });

      return valid ? null : result.current.errors.parts;
    }

    expect(await errorsFor([base])).toBeNull();
    expect((await errorsFor([{ ...base, label: ' ' }]))[0].label).toBe('Rótulo é obrigatório');
    expect((await errorsFor([{ ...base, label: 'x'.repeat(151) }]))[0].label).toBe('Use no máximo 150 caracteres');
    expect((await errorsFor([{ ...base, key: '' }]))[0].key).toBe('Chave é obrigatória');
    expect((await errorsFor([{ ...base, key: 'Nome X' }]))[0].key).toBe('Use apenas letras minúsculas, números e "_"');
    expect((await errorsFor([{ ...base, key: 'x'.repeat(101) }]))[0].key).toBe('Use no máximo 100 caracteres');
    expect((await errorsFor([{ ...base, type: 'select' }]))[0].internal_list_id).toBe('Selecione uma lista');

    const duplicated = await errorsFor([base, { ...base, localId: 'b', label: 'Outro' }]);
    expect(duplicated[0]).toBeUndefined();
    expect(duplicated[1].key).toBe('Já existe uma parte com essa chave');
  });
});

describe('object logics', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('CreateObject validates the form and the parts before saving', async () => {
    const user = userEvent.setup();
    renderWithProviders(<CreateHarness onSuccess={vi.fn()} />);

    expect(screen.getByText(/Adicione a primeira parte/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(await screen.findByText('Nome é obrigatório')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Nome do objeto', { exact: false }), 'Pessoa');
    await user.type(screen.getByLabelText('Chave', { exact: false }), 'pessoa');
    await user.click(screen.getByRole('button', { name: 'Parte' }));
    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(await screen.findByText('Rótulo é obrigatório')).toBeInTheDocument();
    expect(createObjectService).not.toHaveBeenCalled();
  });

  it('CreateObject sends the object and its parts in a single request (one transaction on the server)', async () => {
    vi.mocked(createObjectService).mockResolvedValue(apiOk({ id: 20 }, 'Objeto criado'));
    const onSuccess = vi.fn();
    const user = userEvent.setup();
    renderWithProviders(<CreateHarness onSuccess={onSuccess} />);

    await user.type(screen.getByLabelText('Nome do objeto', { exact: false }), 'Pessoa');
    await user.type(screen.getByLabelText('Chave', { exact: false }), 'pessoa');

    await user.click(screen.getByRole('button', { name: 'Parte' }));
    await user.type(partInputs().labels[0], 'Nome');
    await user.type(partInputs().keys[0], 'nome');
    await user.click(screen.getAllByRole('button', { name: 'Campo obrigatório' })[0]);

    await user.click(screen.getByRole('button', { name: 'Parte' }));
    await user.type(partInputs().labels[1], 'Setor');
    await user.type(partInputs().keys[1], 'setor');
    await user.click(screen.getAllByRole('combobox')[1]);
    await user.click((await screen.findAllByRole('option', { name: 'Seleção (lista)', hidden: true })).at(-1)!);
    await user.click(screen.getByPlaceholderText('Escolha uma lista'));
    await user.click(await screen.findByRole('option', { name: 'Setores', hidden: true }));

    await user.click(screen.getByRole('button', { name: 'Parte' }));
    await user.type(partInputs().labels[2], 'Temp');
    await user.click(screen.getAllByRole('button', { name: 'Excluir' })[2]);
    expect(partInputs().labels).toHaveLength(2);

    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
    expect(createObjectService).toHaveBeenCalledTimes(1);
    expect(createObjectService).toHaveBeenCalledWith({
      body: {
        name: 'Pessoa',
        key: 'pessoa',
        fields: [
          { key: 'nome', label: 'Nome', type: 'text', required: true, full_width: false, mask: null, internal_list_id: null },
          { key: 'setor', label: 'Setor', type: 'select', required: false, full_width: false, mask: null, internal_list_id: 10 },
        ],
      },
    });
    expect(notifications.show).toHaveBeenCalledWith({ message: 'Objeto criado', color: 'green' });
  });

  it('CreateObject notifies API errors', async () => {
    vi.mocked(createObjectService).mockRejectedValue(apiError('Chave já existe'));
    const user = userEvent.setup();
    renderWithProviders(<CreateHarness onSuccess={vi.fn()} />);

    await user.type(screen.getByLabelText('Nome do objeto', { exact: false }), 'Pessoa');
    await user.type(screen.getByLabelText('Chave', { exact: false }), 'pessoa');
    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    await waitFor(() => expect(notifications.show).toHaveBeenCalledWith(expect.objectContaining({ message: 'Chave já existe', color: 'red' })));
  });

  it('UpdateObjectParts sends the full ordered list of parts in one request (removed parts are simply absent)', async () => {
    vi.mocked(syncObjectFieldsService).mockResolvedValue(apiOk([]));
    const onSuccess = vi.fn();
    const user = userEvent.setup();
    renderWithProviders(<UpdatePartsHarness onSuccess={onSuccess} />);

    const { labels, keys } = partInputs();
    expect(labels.map(input => (input as HTMLInputElement).value)).toEqual(['Nome', 'E-mail', 'Cargo']);
    expect(keys[0]).toBeDisabled();

    await user.click(screen.getAllByRole('button', { name: 'Excluir' })[1]);

    await user.clear(partInputs().labels[1]);
    await user.type(partInputs().labels[1], 'Função');

    await user.click(screen.getByRole('button', { name: 'Parte' }));
    await user.type(partInputs().labels[2], 'Nascimento');
    await user.type(partInputs().keys[2], 'nascimento');

    await user.click(screen.getByRole('button', { name: 'Salvar objeto' }));

    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
    expect(syncObjectFieldsService).toHaveBeenCalledTimes(1);
    expect(syncObjectFieldsService).toHaveBeenCalledWith({
      objectId: 20,
      body: {
        fields: [
          { id: 1, key: 'nome', label: 'Nome', type: 'text', required: true, full_width: false, mask: null, internal_list_id: null },
          { id: 3, key: 'cargo', label: 'Função', type: 'text', required: false, full_width: false, mask: null, internal_list_id: null },
          { id: null, key: 'nascimento', label: 'Nascimento', type: 'text', required: false, full_width: false, mask: null, internal_list_id: null },
        ],
      },
    });
    expect(notifications.show).toHaveBeenCalledWith({ message: 'Partes do objeto atualizadas com sucesso.', color: 'green' });
  });

  it('UpdateObjectParts validates drafts and notifies errors', async () => {
    vi.mocked(syncObjectFieldsService).mockRejectedValue({});
    const user = userEvent.setup();
    renderWithProviders(<UpdatePartsHarness onSuccess={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: 'Parte' }));
    await user.click(screen.getByRole('button', { name: 'Salvar objeto' }));
    expect(await screen.findByText('Rótulo é obrigatório')).toBeInTheDocument();

    await user.click(screen.getAllByRole('button', { name: 'Excluir' })[3]);
    await user.click(screen.getAllByRole('button', { name: 'Campo obrigatório' })[0]);
    await user.click(screen.getByRole('button', { name: 'Salvar objeto' }));

    await waitFor(() => expect(syncObjectFieldsService).toHaveBeenCalledWith(expect.objectContaining({
      body: { fields: expect.arrayContaining([expect.objectContaining({ id: 1, required: false })]) },
    })));
    await waitFor(() => expect(notifications.show).toHaveBeenCalledWith(expect.objectContaining({ message: 'Não foi possível salvar as partes do objeto.' })));
  });

  it('UpdateObjectParts shows key errors on the part input and does not save', async () => {
    const user = userEvent.setup();
    renderWithProviders(<UpdatePartsHarness onSuccess={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: 'Parte' }));
    await user.type(partInputs().labels[3], 'Outro nome');
    await user.type(partInputs().keys[3], 'Nome');
    expect(await screen.findByText('Use apenas letras minúsculas, números e "_"')).toBeInTheDocument();

    await user.clear(partInputs().keys[3]);
    await user.type(partInputs().keys[3], 'nome');
    await user.click(screen.getByRole('button', { name: 'Salvar objeto' }));

    expect(await screen.findByText('Já existe uma parte com essa chave')).toBeInTheDocument();
    expect(syncObjectFieldsService).not.toHaveBeenCalled();
  });

  it('DeleteObject confirms, deletes, cancels and notifies errors', async () => {
    vi.mocked(deleteObjectService).mockResolvedValueOnce(apiOk(null)).mockRejectedValueOnce({});
    const onSuccess = vi.fn();
    const onCancel = vi.fn();
    const user = userEvent.setup();
    renderWithProviders(
      <DeleteHarness
        onSuccess={onSuccess}
        onCancel={onCancel}
      />,
    );

    expect(screen.getByText(/excluir o objeto "Pessoa"/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(onCancel).toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Excluir' }));
    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
    expect(deleteObjectService).toHaveBeenCalledWith({ objectId: 20 });

    await user.click(screen.getByRole('button', { name: 'Excluir' }));
    await waitFor(() => expect(notifications.show).toHaveBeenCalledWith(expect.objectContaining({ message: 'Não foi possível excluir o objeto.' })));
  });
});
