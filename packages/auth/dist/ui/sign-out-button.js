'use client';
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { Alert, Button } from '@pongpakbn/ui';
import { LogOutIcon } from '@pongpakbn/icons';
import { useAuthI18n } from '../i18n/provider.js';
import { signOut } from '../browser/token.js';
export function SignOutButton({ logoutUrl = '/auth/logout', variant = 'secondary', fullWidth = false }) {
    const { t } = useAuthI18n();
    const [loading, setLoading] = useState(false);
    const [failed, setFailed] = useState(false);
    const run = async () => {
        setLoading(true);
        setFailed(false);
        const ok = await signOut({ logoutUrl });
        if (!ok) {
            setLoading(false);
            setFailed(true);
        }
    };
    return (_jsxs("div", { className: "flex flex-col gap-stack-sm", children: [_jsx(Button, { variant: variant, iconStart: _jsx(LogOutIcon, { size: "sm" }), loading: loading, loadingLabel: t('auth.logout.submitting'), fullWidth: fullWidth, onClick: run, children: t('auth.accountMenu.signOut') }), failed && _jsx(Alert, { tone: "danger", title: t('auth.error.network.title'), role: "alert", children: t('auth.error.network.body') })] }));
}
//# sourceMappingURL=sign-out-button.js.map