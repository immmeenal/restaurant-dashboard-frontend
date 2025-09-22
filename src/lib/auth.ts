'use client';

import { tokenStorage } from '@/lib/api';

export function isAuthenticated(): boolean {
	return !!tokenStorage.get();
}

export function loginWithToken(token: string) {
	tokenStorage.set(token);
}

export function logoutClient() {
	tokenStorage.clear();
}
