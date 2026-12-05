'use client';
// A dialog for choosing the profile picture from inside a project. The project passes the cat list and an
// `onSave` (saveAvatar from @pongpakbn/auth/browser); the picture is stored in the Workspace account.
// It reads its strings with `lang` directly instead of a provider, so it never touches the project's <html lang>.
import { useState } from 'react';
import { Alert, Button, Modal, ModalBody, ModalClose, ModalContent, ModalDescription, ModalFooter, ModalHeader, ModalTitle, Radio, RadioGroup } from '@pongpakbn/ui';
import type { AuthLang } from '../core/types.js';
import { translate } from '../i18n/messages.js';
import type { AccountAvatar } from './account-page.js';

export interface AvatarPickerDialogProps {
  open: boolean;
  onOpenChange(open: boolean): void;
  avatars: readonly AccountAvatar[];
  /** The id chosen now; undefined means initials. */
  current?: string;
  lang?: AuthLang;
  /** `null` = go back to initials. Resolve true when saved. */
  onSave(avatar: string | null): Promise<boolean>;
  /** Label of the "no cat" choice. Defaults to "Initials" / the Thai equivalent. */
  initialsLabel?: string;
}

const INITIALS = 'initials';

export function AvatarPickerDialog({ open, onOpenChange, avatars, current, lang = 'en', onSave, initialsLabel }: AvatarPickerDialogProps) {
  const t = (key: string) => translate(lang, key);
  const [choice, setChoice] = useState(current && avatars.some((item) => item.id === current) ? current : INITIALS);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  const changeOpen = (next: boolean) => {
    if (saving) return;
    if (next) {
      setChoice(current && avatars.some((item) => item.id === current) ? current : INITIALS);
      setFailed(false);
    }
    onOpenChange(next);
  };

  const submit = async () => {
    if (saving) return;
    setSaving(true);
    setFailed(false);
    const ok = await onSave(choice === INITIALS ? null : choice);
    setSaving(false);
    if (ok) onOpenChange(false);
    else setFailed(true);
  };

  return (
    <Modal open={open} onOpenChange={changeOpen}>
      <ModalContent size="md" dismissible={!saving}>
        <ModalHeader>
          <ModalTitle>{t('auth.avatarPicker.title')}</ModalTitle>
          <ModalDescription>{t('auth.avatarPicker.description')}</ModalDescription>
        </ModalHeader>
        <ModalBody className="flex flex-col gap-stack-md">
          {failed && <Alert tone="danger" title={t('auth.error.generic.title')} role="alert">{t('auth.avatarPicker.failed')}</Alert>}
          <RadioGroup legend={t('auth.account.avatar.legend')} variant="card" orientation="horizontal" value={choice} onValueChange={(value) => { setChoice(value); setFailed(false); }}>
            {avatars.map((item) => (
              <Radio
                key={item.id}
                value={item.id}
                label={
                  <span className="inline-flex items-center gap-inline-sm">
                    <img src={item.src} alt="" width={40} height={40} className="size-control-lg rounded-pill" />
                    <span>{item.name}</span>
                  </span>
                }
              />
            ))}
            <Radio value={INITIALS} label={initialsLabel ?? t('auth.account.avatar.initials')} />
          </RadioGroup>
        </ModalBody>
        <ModalFooter>
          <ModalClose asChild>
            <Button type="button" variant="secondary" disabled={saving}>{t('auth.avatarPicker.cancel')}</Button>
          </ModalClose>
          <Button type="button" variant="primary" loading={saving} loadingLabel={t('auth.avatarPicker.saving')} onClick={() => void submit()}>{t('auth.avatarPicker.save')}</Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
