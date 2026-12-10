import { useState, type ReactNode } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, waitFor, within } from 'storybook/test';
import { catAvatars, getCatAvatarSrc } from '@pongpakbn/cat-avatars';
import { Button } from '@pongpakbn/ui';
import {
  AccountMenu as AuthAccountMenu,
  AccountPage,
  AuthI18nProvider,
  AuthLayout,
  ForgotPasswordForm,
  LoginForm,
  ProfileDialog as AuthProfileDialog,
  RegisterForm,
  ResetPasswordForm,
  SignedOutNotice,
  translate,
  type AuthActionResult,
} from '@pongpakbn/auth';
import { useT } from './_shared.js';

// The shared sign-in screens, in the toolbar language. Server work is a stub; nothing here talks to a network.
function Stage({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  const lang = useT()('th', 'en') as 'th' | 'en';
  return (
    <AuthI18nProvider key={lang} lang={lang} persist={false}>
      <div className={wide ? 'mx-auto w-full max-w-prose' : 'mx-auto w-full max-w-(--wds-size-dialog-sm)'}>{children}</div>
    </AuthI18nProvider>
  );
}

const ok = async (): Promise<AuthActionResult> => ({ ok: true });
const project = { id: 'vaultessed', name: 'Vaultessed', host: 'vaultessed.example.test' };
const label = (globals: Record<string, unknown>, key: string) => translate(globals.locale === 'en' ? 'en' : 'th', key);

const meta = {
  title: 'Patterns/Workspace sign-in',
  parameters: {
    controls: { disable: true },
    actions: { disable: true },
    layout: 'fullscreen',
    docs: {
      description: {
        component: `**Use for** the one Workspace sign-in shared by every project (\`@pongpakbn/auth\`). Mono brand, th and en, light and dark.

- One account for every project; the project name and registered host are shown while signing in.
- Errors never reveal whether a username or email exists. Reset always shows the same neutral result.
- Every form validates locally first, moves focus to the first error (or an error summary for two or more), and keeps paste working.`,
      },
    },
  },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const SignIn: Story = {
  render: () => <Stage><LoginForm action={ok} /></Stage>,
  play: async ({ canvas, userEvent, globals }) => {
    await userEvent.click(canvas.getByRole('button', { name: label(globals, 'auth.signIn.submit') }));
    await expect(await canvas.findByText(label(globals, 'auth.error.required.identifier'))).toBeInTheDocument();
    await expect(canvas.getByLabelText(new RegExp(label(globals, 'auth.signIn.password.label')), { selector: 'input' })).toHaveAttribute('autocomplete', 'current-password');
  },
};

export const SignInForProject: Story = {
  render: () => <Stage><LoginForm project={project} action={ok} /></Stage>,
  play: async ({ canvas }) => {
    await expect(canvas.getByText('vaultessed.example.test')).toBeInTheDocument();
  },
};

export const SignInWrongPassword: Story = {
  render: () => <Stage><LoginForm action={async () => ({ ok: false, error: 'auth.error.signIn.invalid' })} /></Stage>,
  play: async ({ canvas, userEvent, globals }) => {
    await userEvent.type(canvas.getByLabelText(new RegExp(label(globals, 'auth.signIn.identifier.label')), { selector: 'input' }), 'max.b');
    await userEvent.type(canvas.getByLabelText(new RegExp(label(globals, 'auth.signIn.password.label')), { selector: 'input' }), 'wrong-password');
    await userEvent.click(canvas.getByRole('button', { name: label(globals, 'auth.signIn.submit') }));
    await expect(await canvas.findByRole('alert')).toBeInTheDocument();
  },
};

export const SignInUnavailable: Story = {
  render: () => <Stage><LoginForm unavailable action={ok} /></Stage>,
};

export const Register: Story = {
  render: () => <Stage><RegisterForm action={ok} /></Stage>,
};

export const ForgotPassword: Story = {
  render: () => <Stage><ForgotPasswordForm action={fn(ok)} /></Stage>,
};

export const ResetPassword: Story = {
  render: () => <Stage><ResetPasswordForm action={ok} /></Stage>,
};

export const SignedOut: Story = {
  render: () => <Stage><SignedOutNotice returnProject={{ name: 'Vaultessed', origin: 'https://vaultessed.example.test' }} accessTokenMinutes={10} /></Stage>,
};

export const Account: Story = {
  render: () => (
    <Stage wide>
      <AccountPage
        user={{ id: 'u1', username: 'max.b', displayName: 'Max', email: 'max@example.test' }}
        projects={[
          { id: 'vaultessed', name: 'Vaultessed', host: 'vaultessed.example.test', href: 'https://vaultessed.example.test', access: 'open' },
          { id: 'riphsa', name: 'RiPhSa', host: 'riphsa.example.test', href: 'https://riphsa.example.test', access: 'member' },
        ]}
        avatars={catAvatars.slice(0, 4).map((cat) => ({ id: cat.id, name: cat.name, src: getCatAvatarSrc(cat.id) }))}
        saveProfile={ok}
        changePassword={ok}
        deleteAccount={ok}
        onDeleted={() => undefined}
      />
    </Stage>
  ),
  play: async ({ canvas, userEvent, globals }) => {
    await expect(canvas.getByRole('heading', { level: 1, name: label(globals, 'auth.account.title') })).toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: label(globals, 'auth.account.save') }));
    await expect(await canvas.findByText(label(globals, 'auth.account.saved'))).toBeInTheDocument();
    const cat = canvas.getAllByRole('radio')[1];
    await userEvent.click(cat);
    await expect(cat).toBeChecked();
  },
};

// Opens the confirmation modal: Delete stays disabled until the email matches and a password is typed.
export const DeleteAccount: Story = {
  ...Account,
  play: async ({ canvas, userEvent, globals }) => {
    await userEvent.click(canvas.getByRole('button', { name: label(globals, 'auth.account.delete.open') }));
    const dialog = within(await within(document.body).findByRole('dialog'));
    const confirm = dialog.getByRole('button', { name: label(globals, 'auth.account.delete.confirm') });
    await expect(confirm).toBeDisabled();
    await userEvent.type(dialog.getByLabelText(label(globals, 'auth.account.delete.emailLabel')), 'MAX@example.test');
    await userEvent.type(dialog.getByLabelText(label(globals, 'auth.account.delete.passwordLabel'), { selector: 'input' }), 'a-password-1');
    await waitFor(() => expect(confirm).toBeEnabled());
  },
};

// Keeps AuthLayout covered so the full-page frame and backdrop are checked with axe too.
function LayoutDemo() {
  const lang = useT()('th', 'en') as 'th' | 'en';
  return (
    <AuthLayout key={lang} lang={lang}>
      <LoginForm action={ok} />
    </AuthLayout>
  );
}

export const WithLayout: Story = {
  render: () => <LayoutDemo />,
};

export const AccountMenu: Story = {
  render: () => (
    <Stage>
      <div className="flex justify-end">
        <AuthAccountMenu
          user={{ displayName: 'Max', username: 'max.b', email: 'max@example.test' }}
          avatarSrc={getCatAvatarSrc('ginger')}
          accountHref="#account"
        />
      </div>
    </Stage>
  ),
  play: async ({ canvas, userEvent, globals }) => {
    await userEvent.click(canvas.getByRole('button', { name: /Max/ }));
    const menu = within(await within(document.body).findByRole('menu'));
    await expect(menu.getByText('max@example.test')).toBeInTheDocument();
    await expect(menu.getByRole('menuitem', { name: new RegExp(label(globals, 'auth.accountMenu.account')) })).toBeInTheDocument();
    await expect(menu.getByRole('menuitem', { name: new RegExp(label(globals, 'auth.accountMenu.signOut')) })).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(within(document.body).queryByRole('menu')).toBeNull());
  },
};

function ProfileDialogDemo() {
  const t = useT();
  const lang = t('th', 'en') as 'th' | 'en';
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState({ displayName: 'Max', username: 'max.b', avatar: 'ginger' });
  const avatars = catAvatars.slice(0, 4).map((cat) => ({
    id: cat.id,
    name: cat.name,
    description: lang === 'en' ? cat.description : cat.descriptionTh,
    src: getCatAvatarSrc(cat.id),
  }));

  return (
    <Stage>
      <div className="flex items-center justify-between gap-inline-md rounded-container-md border border-border-subtle bg-surface-card p-inset-md">
        <span className="text-body-md text-text-primary">{user.displayName}</span>
        <Button variant="secondary" onClick={() => setOpen(true)}>
          {label({ locale: lang }, 'auth.profileDialog.title')}
        </Button>
      </div>
      <AuthProfileDialog
        open={open}
        onOpenChange={setOpen}
        user={user}
        avatars={avatars}
        lang={lang}
        accountHref="#account"
        onSave={async (changes) => {
          setUser((cur) => ({ ...cur, ...changes }));
          return true;
        }}
      />
    </Stage>
  );
}

export const ProfileDialog: Story = {
  render: () => <ProfileDialogDemo />,
  play: async ({ canvas, userEvent, globals }) => {
    await userEvent.click(canvas.getByRole('button', { name: label(globals, 'auth.profileDialog.title') }));
    const dialog = within(await within(document.body).findByRole('dialog'));
    await expect(dialog.getByRole('heading', { name: label(globals, 'auth.profileDialog.title') })).toBeInTheDocument();
    const radios = dialog.getAllByRole('radio');
    await userEvent.click(radios[1]!);
    await expect(radios[1]).toBeChecked();
  },
};
