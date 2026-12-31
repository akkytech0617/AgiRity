import { act, render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vite-plus/test';
import { WorkspaceEditor } from '@/renderer/components/WorkspaceEditor';
import type { Workspace } from '@/shared/types';

function makeWorkspace(overrides: Partial<Workspace> = {}): Workspace {
  return {
    id: 'workspace-1',
    name: 'Existing Workspace',
    description: 'Existing description',
    items: [],
    presets: [],
    createdAt: '2000-01-01T00:00:00.000Z',
    updatedAt: '2000-01-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('WorkspaceEditor', () => {
  it('confirms the saved name and tool count and restores the draft on cancellation', async () => {
    const user = userEvent.setup();
    const onDelete = vi.fn();
    const onSave = vi.fn();
    const workspace = makeWorkspace({
      items: [{ type: 'folder', name: 'Docs', path: '/tmp/docs' }],
    });
    render(
      <WorkspaceEditor
        workspace={workspace}
        onSave={onSave}
        onDelete={onDelete}
        onCancel={vi.fn()}
      />
    );
    expect(screen.getByRole('heading', { name: 'DANGER ZONE' })).toBeVisible();
    const name = screen.getByLabelText('Workspace Name');
    await user.clear(name);
    await user.type(name, 'Draft');
    await user.click(screen.getByRole('button', { name: 'Delete' }));
    const trigger = screen.getByRole('button', { name: 'Delete Workspace' });
    await user.click(trigger);

    const dialog = screen.getByRole('dialog', { name: 'Delete "Existing Workspace"?' });
    expect(dialog).toHaveAccessibleDescription(
      "This removes the workspace and its 1 tool from AgiRity. Your apps and files are not affected. This can't be undone."
    );
    const cancel = within(dialog).getByRole('button', { name: 'Cancel' });
    expect(cancel).toHaveFocus();
    await user.tab({ shift: true });
    expect(within(dialog).getByRole('button', { name: 'Delete Workspace' })).toHaveFocus();
    await user.tab();
    expect(cancel).toHaveFocus();
    await user.keyboard('{Escape}');
    await waitFor(() => expect(trigger).toHaveFocus());
    expect(name).toHaveValue('Draft');
    expect(screen.getByText('No tools in this workspace yet.')).toBeVisible();

    await user.click(trigger);
    await user.click(screen.getByRole('dialog'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(onDelete).not.toHaveBeenCalled();
    expect(onSave).not.toHaveBeenCalled();
  });

  it('locks the dialog during deletion and restores keyboard controls after failure', async () => {
    const user = userEvent.setup();
    const request = Promise.withResolvers<void>();
    const onDelete = vi.fn().mockReturnValue(request.promise);
    render(
      <WorkspaceEditor
        workspace={makeWorkspace()}
        onSave={vi.fn()}
        onDelete={onDelete}
        onCancel={vi.fn()}
      />
    );
    await user.click(screen.getByRole('button', { name: 'Delete Workspace' }));
    const dialog = screen.getByRole('dialog');
    const cancel = within(dialog).getByRole('button', { name: 'Cancel' });
    await user.dblClick(within(dialog).getByRole('button', { name: 'Delete Workspace' }));
    expect(within(dialog).getByRole('button', { name: 'Deleting…' })).toBeDisabled();
    expect(cancel).toBeDisabled();
    await user.click(dialog);
    await user.keyboard('{Escape}');
    await user.tab();
    expect(dialog).toBeVisible();
    expect(document.activeElement?.closest('dialog')).toBe(dialog);
    expect(onDelete).toHaveBeenCalledTimes(1);

    await act(async () => {
      request.reject(new Error('Permission denied'));
      await Promise.resolve();
    });
    expect(within(dialog).getByRole('alert')).toHaveTextContent('Permission denied');
    expect(cancel).toHaveFocus();
    await user.tab();
    expect(within(dialog).getByRole('button', { name: 'Delete Workspace' })).toHaveFocus();
    await user.tab();
    expect(cancel).toHaveFocus();
    await user.click(cancel);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Workspace Name')).toHaveValue('Existing Workspace');
  });

  it('keeps legacy dependencies hidden and intact when changing wait time', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    const workspace = makeWorkspace({
      items: [
        { type: 'folder', name: 'Docs', path: '/tmp/docs', dependsOn: 'Terminal', waitTime: 5 },
      ],
    });
    render(<WorkspaceEditor workspace={workspace} onSave={onSave} onCancel={vi.fn()} />);
    expect(screen.queryByText(/after Terminal/i)).not.toBeInTheDocument();
    expect(screen.getByText('5s wait')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Edit' }));
    expect(screen.queryByLabelText(/depends on/i)).not.toBeInTheDocument();
    const wait = screen.getByRole('spinbutton', { name: 'Wait After Launch (s)' });
    await user.clear(wait);
    await user.type(wait, '2{Enter}');
    expect(screen.getByText('2s wait')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Save Changes' }));
    expect(onSave.mock.calls[0][0].items[0]).toMatchObject({ dependsOn: 'Terminal', waitTime: 2 });
  });

  it('focuses Add Tool after saving via Add First Tool', async () => {
    const user = userEvent.setup();
    render(<WorkspaceEditor onSave={vi.fn()} onCancel={vi.fn()} />);
    await user.click(screen.getByRole('button', { name: 'Add First Tool' }));
    await user.type(within(screen.getByRole('dialog')).getByLabelText('Name'), 'A');
    await user.type(screen.getByLabelText('Application Path'), '/Applications/A.app{Enter}');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Add Tool' })).toHaveFocus());
  });
  it('restores both tools in order after two quick deletions', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    const workspace = makeWorkspace({
      items: [
        { type: 'folder', name: 'A', path: '/tmp/a' },
        { type: 'folder', name: 'B', path: '/tmp/b' },
      ],
    });
    render(<WorkspaceEditor workspace={workspace} onSave={onSave} onCancel={vi.fn()} />);
    await user.click(screen.getAllByRole('button', { name: 'Delete' })[0]);
    await user.click(screen.getByRole('button', { name: 'Delete' }));
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    await user.click(screen.getByRole('button', { name: 'Save Changes' }));
    expect(onSave.mock.calls[0][0].items).toEqual(workspace.items);
  });
  it('retains the exact preset member name when changing a category', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    const workspace = makeWorkspace({
      items: [{ type: 'folder', name: 'Docs ', path: '/tmp/docs', category: 'a' }],
      presets: [{ name: 'Work', itemNames: ['Docs '] }],
    });
    render(<WorkspaceEditor workspace={workspace} onSave={onSave} onCancel={vi.fn()} />);
    await user.click(screen.getByRole('button', { name: 'Edit' }));
    await user.type(screen.getByLabelText('Category'), 'b{Enter}');
    await user.click(screen.getByRole('button', { name: 'Save Changes' }));
    expect(onSave.mock.calls[0][0].items[0]).toMatchObject({ name: 'Docs ', category: 'ab' });
  });
  it('keeps existing line breaks when extending a description', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    render(
      <WorkspaceEditor
        workspace={makeWorkspace({ description: 'One\nTwo' })}
        onSave={onSave}
        onCancel={vi.fn()}
      />
    );
    await user.type(screen.getByLabelText('Description'), ' more');
    await user.click(screen.getByRole('button', { name: 'Save Changes' }));
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ description: 'One\nTwo more' }));
  });
  it('renders correctly in create mode', () => {
    const onSave = vi.fn();
    const onCancel = vi.fn();

    render(<WorkspaceEditor onSave={onSave} onCancel={onCancel} onDelete={vi.fn()} />);
    expect(screen.queryByText('DANGER ZONE')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Delete Workspace' })).not.toBeInTheDocument();

    expect(
      screen.getByRole('heading', {
        name: 'New Workspace',
      })
    ).toBeInTheDocument();

    const nameInput = screen.getByLabelText(/workspace name/i);
    expect(nameInput).toHaveValue('');

    const saveButton = screen.getByRole('button', { name: 'Create Workspace' });
    expect(saveButton).toBeDisabled();
  });

  it('renders correctly in edit mode with existing data', () => {
    const onSave = vi.fn();
    const onCancel = vi.fn();
    const workspace = makeWorkspace({
      name: 'My Workspace',
      description: 'My description',
      items: [{ type: 'app', name: 'VS Code', path: '/Applications/VSCode.app' }],
    });

    render(<WorkspaceEditor workspace={workspace} onSave={onSave} onCancel={onCancel} />);

    expect(screen.getByRole('heading', { name: 'Edit Workspace' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save Changes' })).toBeInTheDocument();
    expect(screen.getByLabelText(/workspace name/i)).toHaveValue('My Workspace');
    expect(screen.getByLabelText(/description/i)).toHaveValue('My description');
    expect(screen.queryByLabelText(/tags/i)).not.toBeInTheDocument();

    expect(screen.getByText('VS Code')).toBeInTheDocument();
  });

  it('disables save when name is empty/whitespace, enables when name is provided', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    const onCancel = vi.fn();
    render(<WorkspaceEditor onSave={onSave} onCancel={onCancel} />);

    const saveButton = screen.getByRole('button', { name: 'Create Workspace' });
    expect(saveButton).toBeDisabled();

    const nameInput = screen.getByLabelText(/workspace name/i);
    await user.type(nameInput, '   ');
    expect(saveButton).toBeDisabled();

    await user.clear(nameInput);
    await user.type(nameInput, 'My Workspace');
    expect(saveButton).toBeEnabled();
  });

  it('allows editing name/description and calls onSave with trimmed fields, and updated updatedAt', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    const onCancel = vi.fn();
    const workspace = makeWorkspace({
      name: '  Needs Trim  ',
      description: '  Needs Trim Too  ',
      updatedAt: '2000-01-01T00:00:00.000Z',
    });

    render(<WorkspaceEditor workspace={workspace} onSave={onSave} onCancel={onCancel} />);

    await user.clear(screen.getByLabelText(/workspace name/i));
    await user.type(screen.getByLabelText(/workspace name/i), '  New Name  ');

    await user.clear(screen.getByLabelText(/description/i));
    await user.type(screen.getByLabelText(/description/i), '  New Description  ');

    await user.click(screen.getByRole('button', { name: 'Save Changes' }));

    expect(onSave).toHaveBeenCalledTimes(1);
    const savedWorkspace = onSave.mock.calls[0][0] as Workspace;

    expect(savedWorkspace.name).toBe('New Name');
    expect(savedWorkspace.description).toBe('New Description');

    expect(Date.parse(savedWorkspace.updatedAt)).toBeGreaterThan(Date.parse(workspace.updatedAt));
  });

  it('omits description when it is empty/whitespace on save', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    const onCancel = vi.fn();
    const workspace = makeWorkspace({
      name: '  Name  ',
      description: '   ',
      updatedAt: '2000-01-01T00:00:00.000Z',
    });

    render(<WorkspaceEditor workspace={workspace} onSave={onSave} onCancel={onCancel} />);

    await user.click(screen.getByRole('button', { name: 'Save Changes' }));

    const savedWorkspace = onSave.mock.calls[0][0] as Workspace;
    expect(savedWorkspace.name).toBe('Name');
    expect(savedWorkspace.description).toBeUndefined();
  });

  it('opens and closes AddItemModal without adding an item', async () => {
    const user = userEvent.setup();
    render(<WorkspaceEditor onSave={vi.fn()} onCancel={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: 'Add Tool' }));
    const dialog = screen.getByRole('dialog', { name: 'Add Tool' });
    expect(within(dialog).getByLabelText('Name')).toHaveFocus();
    expect(screen.getByTestId('workspace-editor-content')).toHaveAttribute('inert');
    await user.click(within(dialog).getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog', { name: 'Add Tool' })).not.toBeInTheDocument();
    expect(screen.getByText('No tools in this workspace yet.')).toBeInTheDocument();
    expect(screen.getByTestId('workspace-editor-content')).not.toHaveAttribute('inert');
  });

  it('adds an item with Enter and saves it as part of the workspace', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    const onCancel = vi.fn();
    render(<WorkspaceEditor workspace={makeWorkspace()} onSave={onSave} onCancel={onCancel} />);

    await user.click(screen.getByRole('button', { name: 'Add Tool' }));
    const dialog = screen.getByRole('dialog', { name: 'Add Tool' });
    await user.type(within(dialog).getByLabelText('Name'), 'New App');
    await user.type(
      within(dialog).getByLabelText('Application Path'),
      '/Applications/New.app{Enter}'
    );

    expect(screen.queryByRole('dialog', { name: 'Add Tool' })).not.toBeInTheDocument();
    expect(screen.getByText('New App')).toBeInTheDocument();
    expect(screen.queryByText('No tools in this workspace yet.')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Edit Workspace' })).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();
    expect(onCancel).not.toHaveBeenCalled();
    expect(screen.getByTestId('workspace-editor-content')).not.toHaveAttribute('inert');
    await user.click(screen.getByRole('button', { name: 'Save Changes' }));
    expect(onSave).toHaveBeenCalledTimes(1);
    expect((onSave.mock.calls[0][0] as Workspace).items).toEqual([
      { type: 'app', name: 'New App', path: '/Applications/New.app' },
    ]);
  });

  it('edits and deletes items and saves the resulting workspace', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    const workspace = makeWorkspace({
      items: [{ type: 'app', name: 'Item A', path: '/Applications/A.app' }],
    });
    render(<WorkspaceEditor workspace={workspace} onSave={onSave} onCancel={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: 'Edit' }));
    await user.click(screen.getByText('Category (optional)'));
    await user.type(screen.getByLabelText('Category'), 'docs{Enter}');
    expect(onSave).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Edit' }));
    await user.clear(within(screen.getByRole('dialog')).getByLabelText('Name'));
    await user.type(within(screen.getByRole('dialog')).getByLabelText('Name'), 'Updated Item');
    await user.click(screen.getByRole('button', { name: 'Save Tool' }));
    await user.click(screen.getByRole('button', { name: 'Save Changes' }));
    expect((onSave.mock.calls[0][0] as Workspace).items).toEqual([
      { type: 'app', name: 'Updated Item', path: '/Applications/A.app', category: 'docs' },
    ]);

    await user.click(screen.getByRole('button', { name: 'Delete' }));
    expect(screen.getByText('No tools in this workspace yet.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Save Changes' }));
    expect((onSave.mock.calls[1][0] as Workspace).items).toEqual([]);
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(screen.getByText('Updated Item')).toBeInTheDocument();
  });

  it('moves items up and down and disables moves at the boundaries', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    const workspace = makeWorkspace({
      items: [
        { type: 'app', name: 'First', path: '/Applications/First.app' },
        { type: 'app', name: 'Second', path: '/Applications/Second.app' },
      ],
    });
    render(<WorkspaceEditor workspace={workspace} onSave={onSave} onCancel={vi.fn()} />);

    expect(screen.getByRole('button', { name: 'Move First up' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Move Second down' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Move Second up' }));
    await user.click(screen.getByRole('button', { name: 'Save Changes' }));
    expect((onSave.mock.calls[0][0] as Workspace).items.map((item) => item.name)).toEqual([
      'Second',
      'First',
    ]);
    await user.click(screen.getByRole('button', { name: 'Move Second down' }));
    await user.click(screen.getByRole('button', { name: 'Save Changes' }));
    expect((onSave.mock.calls[1][0] as Workspace).items.map((item) => item.name)).toEqual([
      'First',
      'Second',
    ]);
  });

  it('saves with Enter in the workspace name field', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    render(<WorkspaceEditor workspace={makeWorkspace()} onSave={onSave} onCancel={vi.fn()} />);
    await user.type(screen.getByLabelText(/workspace name/i), ' Renamed{Enter}');
    expect(onSave).toHaveBeenCalledTimes(1);
    expect((onSave.mock.calls[0][0] as Workspace).name).toBe('Existing Workspace Renamed');
  });

  it('does not save with Enter while the workspace name is blank', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    render(<WorkspaceEditor onSave={onSave} onCancel={vi.fn()} />);
    await user.type(screen.getByLabelText(/workspace name/i), '   {Enter}');
    expect(onSave).not.toHaveBeenCalled();
  });

  it('calls onCancel when cancel button is clicked', async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    render(<WorkspaceEditor onSave={vi.fn()} onCancel={onCancel} />);

    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});
