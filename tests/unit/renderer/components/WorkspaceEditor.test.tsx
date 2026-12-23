import { render, screen, within } from '@testing-library/react';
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
    tags: ['dev'],
    createdAt: '2000-01-01T00:00:00.000Z',
    updatedAt: '2000-01-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('WorkspaceEditor', () => {
  it('renders correctly in create mode', () => {
    const onSave = vi.fn();
    const onCancel = vi.fn();

    render(<WorkspaceEditor onSave={onSave} onCancel={onCancel} />);

    expect(
      screen.getByRole('heading', {
        name: 'Create New Workspace',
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
      tags: ['dev', 'frontend'],
      items: [{ type: 'app', name: 'VS Code', path: '/Applications/VSCode.app' }],
    });

    render(<WorkspaceEditor workspace={workspace} onSave={onSave} onCancel={onCancel} />);

    expect(screen.getByRole('heading', { name: 'Edit Workspace' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save Changes' })).toBeInTheDocument();
    expect(screen.getByLabelText(/workspace name/i)).toHaveValue('My Workspace');
    expect(screen.getByLabelText(/description/i)).toHaveValue('My description');
    expect(screen.getByLabelText(/tags/i)).toHaveValue('dev, frontend');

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

  it('allows editing name/description/tags and calls onSave with trimmed fields, filtered tags, and updated updatedAt', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    const onCancel = vi.fn();
    const workspace = makeWorkspace({
      name: '  Needs Trim  ',
      description: '  Needs Trim Too  ',
      tags: ['dev', '', 'ops'],
      updatedAt: '2000-01-01T00:00:00.000Z',
    });

    render(<WorkspaceEditor workspace={workspace} onSave={onSave} onCancel={onCancel} />);

    await user.clear(screen.getByLabelText(/workspace name/i));
    await user.type(screen.getByLabelText(/workspace name/i), '  New Name  ');

    await user.clear(screen.getByLabelText(/description/i));
    await user.type(screen.getByLabelText(/description/i), '  New Description  ');

    // Tags input normalizes on each change; paste once to avoid intermediate normalization.
    const tagsInput = screen.getByLabelText(/tags/i);
    await user.clear(tagsInput);
    await user.click(tagsInput);
    await user.paste('dev, frontend, , ops');

    await user.click(screen.getByRole('button', { name: 'Save Changes' }));

    expect(onSave).toHaveBeenCalledTimes(1);
    const savedWorkspace = onSave.mock.calls[0][0] as Workspace;

    expect(savedWorkspace.name).toBe('New Name');
    expect(savedWorkspace.description).toBe('New Description');
    expect(savedWorkspace.tags).toEqual(['dev', 'frontend', 'ops']);

    expect(Date.parse(savedWorkspace.updatedAt)).toBeGreaterThan(Date.parse(workspace.updatedAt));
  });

  it('omits description and tags when they are empty/whitespace on save', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    const onCancel = vi.fn();
    const workspace = makeWorkspace({
      name: '  Name  ',
      description: '   ',
      tags: [],
      updatedAt: '2000-01-01T00:00:00.000Z',
    });

    render(<WorkspaceEditor workspace={workspace} onSave={onSave} onCancel={onCancel} />);

    await user.click(screen.getByRole('button', { name: 'Save Changes' }));

    const savedWorkspace = onSave.mock.calls[0][0] as Workspace;
    expect(savedWorkspace.name).toBe('Name');
    expect(savedWorkspace.description).toBeUndefined();
    expect(savedWorkspace.tags).toBeUndefined();
  });

  it('opens and closes AddItemModal without adding an item', async () => {
    const user = userEvent.setup();
    render(<WorkspaceEditor onSave={vi.fn()} onCancel={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: 'Add Item' }));
    const dialog = screen.getByRole('dialog', { name: 'Add Item' });
    expect(within(dialog).getByLabelText('Name')).toHaveFocus();
    expect(screen.getByTestId('workspace-editor-content')).toHaveAttribute('inert');
    await user.click(within(dialog).getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog', { name: 'Add Item' })).not.toBeInTheDocument();
    expect(screen.getByText('No items yet')).toBeInTheDocument();
    expect(screen.getByTestId('workspace-editor-content')).not.toHaveAttribute('inert');
  });

  it('adds an item with Enter and saves it as part of the workspace', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    const onCancel = vi.fn();
    render(<WorkspaceEditor workspace={makeWorkspace()} onSave={onSave} onCancel={onCancel} />);

    await user.click(screen.getByRole('button', { name: 'Add Item' }));
    const dialog = screen.getByRole('dialog', { name: 'Add Item' });
    await user.type(within(dialog).getByLabelText('Name'), 'New App');
    await user.type(
      within(dialog).getByLabelText('Application Path'),
      '/Applications/New.app{Enter}'
    );

    expect(screen.queryByRole('dialog', { name: 'Add Item' })).not.toBeInTheDocument();
    expect(screen.getByText('New App')).toBeInTheDocument();
    expect(screen.queryByText('No items yet')).not.toBeInTheDocument();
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
    await user.type(screen.getByLabelText('Category'), 'docs{Enter}');
    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Category')).toHaveValue('docs');
    await user.click(screen.getByRole('button', { name: 'Done' }));
    expect(onSave).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Edit' }));
    await user.click(screen.getByLabelText('Name'));
    await user.keyboard('{Control>}a{/Control}');
    await user.paste('Updated Item');
    await user.click(screen.getByRole('button', { name: 'Save Changes' }));
    expect((onSave.mock.calls[0][0] as Workspace).items).toEqual([
      { type: 'app', name: 'Updated Item', path: '/Applications/A.app', category: 'docs' },
    ]);

    await user.click(screen.getByRole('button', { name: 'Delete' }));
    expect(screen.getByText('No items yet')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Save Changes' }));
    expect((onSave.mock.calls[1][0] as Workspace).items).toEqual([]);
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
