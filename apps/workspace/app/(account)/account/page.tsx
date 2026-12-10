import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AccountPage, type AccountProject } from '@pongpakbn/auth';
import { authClients } from '@/lib/auth';
import { currentHubSession } from '@/lib/hub';
import { readAuthLang } from '@/lib/lang';
import { catAvatars, getCatAvatarSrc } from '@pongpakbn/cat-avatars';
import { changePasswordAction, deleteAccountAction, saveProfileAction } from '../../(auth)/actions';

export const metadata: Metadata = { title: 'Account · Workspace' };

export default async function AccountRoute() {
  const session = await currentHubSession();
  if (!session) redirect('/login/?next=/account/');
  const lang = await readAuthLang();

  // Every registered project is open to any Workspace account today; per-project membership is not modelled yet.
  const projects: AccountProject[] = authClients
    .filter((client) => client.returnOrigins.length > 0)
    .map((client) => ({
      id: client.projectId,
      name: client.name,
      host: new URL(client.returnOrigins[0]).host,
      href: client.returnOrigins[0],
      access: 'open',
    }));

  const avatars = catAvatars.map((cat) => ({
    id: cat.id,
    name: cat.name,
    src: getCatAvatarSrc(cat.id),
    description: `${lang === 'th' ? cat.descriptionTh : cat.description} · ${cat.id}`,
  }));

  return (
    <AccountPage
      user={session.user}
      projects={projects}
      avatars={avatars}
      saveProfile={saveProfileAction}
      changePassword={changePasswordAction}
      deleteAccount={deleteAccountAction}
      logoutUrl="/auth/logout/"
    />
  );
}
